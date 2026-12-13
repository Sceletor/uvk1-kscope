/* KScope's USB audio blob (0.19): what the radio hears, to the computer.
 *
 * TIM3 starts each ADC conversion and DMA channel 1 stores it in a ring, whatever
 * the program does; pump() only empties the ring into audio frames,
 *   A5 5A | cfg | n | index (16 bits LE) | fill | payload (12 bits a sample, 3 bytes for 2) | sum
 * 0.2.1: cfg's bit 3 marks the first frame after the stream started (again): the sound before it is not the sound after it
 * (another source, or a moment away), and the page fades the one out and the other in there.
 * which go out between KScope's own frames. The sound is the radio's audio line (PA4): the main receiver while it
 * listens, or the FM chip while it plays.
 *
 * The app copies this blob into the arena and calls blob_main once: the stream starts and g.pump points at pump().
 * From then every wait of the app is pump(ms). pump(AUDIO_STOP) ends the stream and clears g.pump; the app does that
 * before the receiver moves and before any other blob needs the arena, and starts the stream again by itself.
 *
 * The ring is the display's frame buffer (7 lines of 128 bytes: 446 samples from an even address). The screen was drawn
 * and sent to the LCD before; the LCD keeps its picture, and the app draws no screen while the stream runs. If the
 * firmware writes into the frame buffer meanwhile, the worst is noise in the sound.
 *
 * It drives ADC1 CR2, TIM3, DMA1 channel 1 and the DMA request map directly: none is used by the firmware while an
 * app runs, and all are put back. The ADC's capture (PA4's bias, its channel) is opened and left open: the loader
 * closes it when the app ends. */
#include "kscope.h"
static const app_api_t *A;
static st_t *G;

/* The PY32F071's registers the sampling drives, by their blocks (py32f071xB.h: addresses, offsets and bits). */
#define RCC_APBENR1     (*(volatile uint32_t *)0x4002103Cu)    /* bit 1: TIM3 clock */
#define SYSCFG_CFGR3    (*(volatile uint32_t *)0x40010008u)    /* bits 5:0: DMA channel 1's request, 0 = ADC1 */
#define ADC             ((volatile uint32_t *)0x40012400u)
#define ADC_SR          ADC[0]
#define ADC_CR2         ADC[2]
#define ADC_DR          ADC[20]                                /* 0x40012450 */
#define DMA             ((volatile uint32_t *)0x40020000u)
#define DMA_IFCR        DMA[1]
#define DMA_CCR1        DMA[2]
#define DMA_CNDTR1      DMA[3]
#define DMA_CPAR1       DMA[4]
#define DMA_CMAR1       DMA[5]
#define TIM3            ((volatile uint32_t *)0x40000400u)
#define TIM3_CR1        TIM3[0]
#define TIM3_CR2        TIM3[1]
#define TIM3_EGR        TIM3[5]
#define TIM3_PSC        TIM3[10]
#define TIM3_ARR        TIM3[11]
#define CR2_CONT        0x00000002u
#define CR2_DMA         0x00000100u
#define CR2_EXTSEL      0x000E0000u            /* 111 software (the firmware's), 100 TIM3 TRGO */
#define CR2_TIM3_TRGO   0x00080000u
#define CR2_EXTTRIG     0x00100000u
#define CR2_SWSTART     0x00400000u
#define CCR_RING        0x000025A1u            /* enabled, circular, memory counts up, 16 bits both sides, from the peripheral, priority high */

#define RING   446u                            /* samples: the frame buffer's 896 bytes, less what an odd address costs */
#define GUARD  16u
#define N      36u                             /* samples a frame: 62 bytes, one USB packet */
#define CYC_9K6 5000u                          /* 48 MHz / 9.6 kHz, halved per rate step */

static struct {
    uint16_t *ring;
    uint32_t cyc, seen, cr2, cfgr3, apb1;
    uint16_t rpos, backlog, r2B, r73;
    uint8_t  fill, raw, start;
} s;

static void adc_clean(void)                    /* a conversion under way ends; no result waiting, no flag up (as the firmware's battery reading expects) */
{
    for (volatile unsigned i = 0; i < 100u; i++) {}
    (void)ADC_DR;
    ADC_SR = 0;
    DMA_IFCR = 0x0Fu;
}

/* Frames out of the ring while it holds one. The ring cannot say that it ran over, so the clock does: more time since
 * the last look than the room that was left means samples were written over. Then all of it is dropped, counted in
 * the index by the clock, and the next frame says 255. */
static void frames(void)
{
    st_t *const S = G;
    const app_api_t *const a = A;
    uint8_t pk[7u + N / 2u * 3u + 1u];
    for (;;) {
        unsigned w = RING - DMA_CNDTR1;        /* the ring's place first, the time after: a delay between the two counts as time */
        if (w >= RING) w = 0;
        const uint32_t now = a->cycles_48mhz();
        uint32_t gone = now - s.seen;
        unsigned r = s.rpos, have = w >= r ? w - r : w + RING - r, idx = S->aidx;
        s.seen = now;
        if (s.backlog >= RING - GUARD || gone >= (RING - GUARD - s.backlog) * s.cyc) {
            idx += s.backlog;
            while (gone >= s.cyc) { gone -= s.cyc; idx++; }
            S->aidx = (uint16_t)idx;
            s.rpos = (uint16_t)w; s.backlog = 0; s.fill = 255u;
            return;
        }
        s.backlog = (uint16_t)have;
        if (s.fill != 255u && (have >> 3) > s.fill) s.fill = (uint8_t)(have >> 3);
        if (have < N) return;
        pk[0] = 0xA5u; pk[1] = 0x5Au;
        pk[2] = (uint8_t)(0x04u | s.start | (S->acfg & 0x73u)); pk[3] = N; pk[4] = (uint8_t)idx; pk[5] = (uint8_t)(idx >> 8); pk[6] = s.fill;
        uint8_t *o = pk + 7;
        const uint16_t *const ring = s.ring;
        for (unsigned i = 0; i < N / 2u; i++) {
            const unsigned a = ring[r] & 0x0FFFu; if (++r == RING) r = 0;
            const unsigned b = ring[r] & 0x0FFFu; if (++r == RING) r = 0;
            *o++ = (uint8_t)a; *o++ = (uint8_t)((a >> 8) | (b << 4)); *o++ = (uint8_t)(b >> 4);
        }
        unsigned sum = 0; for (const uint8_t *q = pk + 2; q < o; q++) sum += *q;
        *o = (uint8_t)sum;
        s.rpos = (uint16_t)r; s.backlog = (uint16_t)(have - N);
        S->aidx = (uint16_t)(idx + N);
        s.fill = 0; s.start = 0;
        a->serial_write(PORT, pk, sizeof pk);
    }
}

static uint32_t pump(uint32_t ms)
{
    const app_api_t *const a = A;
    if (ms == AUDIO_STOP) {
        st_t *const S = G;
        TIM3_CR1 = 0;
        adc_clean();
        DMA_CCR1 = 0;
        ADC_CR2 = s.cr2 & ~CR2_SWSTART;        /* software start again, no DMA */
        adc_clean();
        SYSCFG_CFGR3 = s.cfgr3;
        RCC_APBENR1 = s.apb1;
        if (s.raw) {                           /* the receiver's sound as it was */
            a->bk_write(0x2Bu, s.r2B); a->bk_write(0x73u, s.r73);
            if (S->mode == M_LISTEN) a->set_af(APP_AF_FM);
        }
        S->pump = 0;
        return 0;
    }
    const uint32_t t0 = a->cycles_48mhz(), len = ms * 48000u;
    do frames(); while (a->cycles_48mhz() - t0 < len);
    return 0;
}

__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    const app_api_t *const a = api;
    st_t *const S = state;
    const unsigned cfg = S->acfg, fm = S->fmf;
    A = a; G = S;
    s.ring = (uint16_t *)(((uintptr_t)a->fb + 1u) & ~(uintptr_t)1u);
    a->af_capture_open();                      /* PA4's bias and the ADC's channel 4 */
    /* RAW (the main receiver in FM only): no RX audio filter, no AFC, the discriminator's output */
    s.raw = (cfg & AUDIO_RAW) && !fm && S->mode == M_LISTEN && !S->am && S->rxm != 3u;
    if (s.raw) {
        const unsigned r2B = a->bk_read(0x2Bu), r73 = a->bk_read(0x73u);
        s.r2B = (uint16_t)r2B; s.r73 = (uint16_t)r73;
        a->bk_write(0x2Bu, (uint16_t)(r2B | 0x0700u)); a->bk_write(0x73u, (uint16_t)(r73 | 0x0010u));
        a->set_af(9u);
    }
    if (fm) a->audio_path((cfg & AUDIO_SPK) != 0);   /* the FM chip: its sound on the radio's speaker too, or not */
    adc_clean();
    const uint32_t cyc = CYC_9K6 >> (cfg & 3u), cr2 = ADC_CR2, cfgr3 = SYSCFG_CFGR3, apb1 = RCC_APBENR1;
    s.cyc = cyc; s.cr2 = cr2; s.cfgr3 = cfgr3; s.apb1 = apb1;
    RCC_APBENR1 = apb1 | 2u;
    SYSCFG_CFGR3 = cfgr3 & ~0x3Fu;
    DMA_CCR1 = 0;
    DMA_CPAR1 = 0x40012450u;
    DMA_CMAR1 = (uint32_t)s.ring;
    DMA_CNDTR1 = RING;
    DMA_CCR1 = CCR_RING;
    ADC_CR2 = (cr2 & ~(CR2_EXTSEL | CR2_SWSTART | CR2_CONT)) | CR2_TIM3_TRGO | CR2_EXTTRIG | CR2_DMA;
    TIM3_CR1 = 0;
    TIM3_PSC = 0;
    TIM3_ARR = cyc - 1u;
    TIM3_CR2 = 0x20u;                          /* TRGO at every update */
    TIM3_EGR = 1u;                             /* load them: the first conversion */
    TIM3_CR1 = 1u;
    s.rpos = 0; s.backlog = 0; s.fill = 0; s.start = 0x08u;
    s.seen = a->cycles_48mhz();
    S->pump = pump;
}
