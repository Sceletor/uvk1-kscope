/* KScope's commands' blob (0.19): the commands that come seldom, out of the 4 KiB: the channels' list, the receiver's
 * filter and gain, the FM stations, a skip taken back, the USB audio's settings. The app copies it into the arena and
 * runs it once for such a frame; the frame is in g.rx (type, length, payload). Nothing of the app's code is reached
 * from here: what it needs is the firmware's services and the state. */
#include "kscope.h"
static const app_api_t *A;
static st_t *G;
#define g (*G)

/* A frame to the page, as the app's send(): built where it lies (4 bytes of head before the payload, the sum after it),
 * so that no second copy stands on the stack: this blob runs at the app's deepest point. */
static void tx(uint8_t *f, uint8_t type, uint8_t n)
{
    f[0] = 0xAB; f[1] = 0xCD; f[2] = type; f[3] = n;
    uint8_t s = 0;
    for (uint8_t i = 2; i < 4u + n; i++) s = (uint8_t)(s + f[i]);
    f[4 + n] = s;
    A->serial_write(PORT, f, (uint16_t)(5u + n));
}
static uint32_t rd32(const uint8_t *p) { return (uint32_t)p[0] | (uint32_t)p[1] << 8 | (uint32_t)p[2] << 16 | (uint32_t)p[3] << 24; }

__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    A = api; G = state;
    const uint8_t type = g.rx[2], n = g.rx[3], *const p = g.rx + 4;
    if (type == C_CHANNELS) {
        struct { uint8_t head[4]; uint16_t i; uint8_t list, pad; app_mr_channel_t c; uint8_t sum; } q;   /* the payload is 20 bytes: index, list, frequency, name */
        for (uint16_t i = 0; i < APP_MR_COUNT; i++) {
            const int l = A->mr(APP_MR_READ, i, &q.c);
            if (l < 0 || !q.c.rx_frequency) continue;
            q.i = i; q.list = (uint8_t)l; q.pad = 0;
            tx(q.head, R_CHANNEL, 20);
        }
        for (uint8_t l = 1; l <= APP_MR_LISTS; l++) { uint8_t *const b = q.head; b[4] = l; if (A->mr(APP_MR_LIST_NAME, l, b + 5) > 0) tx(b, R_LISTNAME, 5); }   /* list, 4 chars */
        tx(q.head, R_END, 0);
    } else if (type == C_RX) {                       /* the page's receiver: mode, filter (REG_43) and fixed gain (REG_13) */
        static const uint16_t F43[6] = { 0, 0x3028u, 0x4048u, 0x2058u, 0x345Cu, 0x3628u };   /* VFO's, 25, 12.5, 6.25 kHz, AM (the firmware's values, its BK4829 driver); F4HWN's spectrum's for steps of 15 kHz and more */
        static const uint16_t G13[5] = { 0, 0x03DFu, 0x03DBu, 0x033Au, 0x0318u };   /* auto, then the firmware's AGC steps, strongest first */
        if (n < 3) return;
        g.rxm = p[0] > 3u ? 0u : p[0]; g.rxf = p[1] > 5u ? 0u : p[1]; g.rxg = p[2] > 4u ? 0u : p[2];
        A->bk_write(0x43u, g.rxf ? F43[g.rxf] : g.r43);
        A->bk_write(0x13u, g.rxg ? G13[g.rxg] : g.r13);
    } else if (type == C_FMCH) {                     /* the radio's saved FM stations: none = read them; first, then u16 each = write and save */
        if (n >= 3) { for (uint8_t i = 1; i + 1u < n && p[0] + (i >> 1) < APP_FM_CH_MAX; i += 2u) A->fm_channels[p[0] + (i >> 1)] = (uint16_t)(p[i] | p[i + 1] << 8); A->fm_commit(); }
        else for (uint8_t o = 0; o < APP_FM_CH_MAX; o += 24u) { uint8_t q[4 + 49 + 1]; q[4] = o; for (uint8_t k = 0; k < 24u; k++) { const uint16_t v = A->fm_channels[o + k]; q[5 + 2 * k] = (uint8_t)v; q[6 + 2 * k] = (uint8_t)(v >> 8); } tx(q, R_FMCH, 49); }
    } else if (type == C_UNSKIP) {                   /* a frequency back in (0: all): the range's list, and a channel's 255 */
        if (n < 4) return;
        const uint32_t f = rd32(p); uint8_t k = 0;
        for (uint8_t i = 0; i < g.nskip; i++) if (f && g.skip[i] != f) g.skip[k++] = g.skip[i];
        g.nskip = k;
        if (!f) { for (uint16_t i = 0; i < APP_MR_COUNT; i++) if (g.cthr[i] == 255u) g.cthr[i] = 0; return; }
        app_mr_channel_t c; uint16_t i = 0;          /* a channel's place in the sweep: the ticked channels on the VHF input by number, then on the UHF input */
        for (uint8_t band = 0; band < 2u; band++)
            for (uint16_t m = 0; m < APP_MR_COUNT && i < g.count && i < APP_MR_COUNT; m++) {
                if (!((g.sel[m >> 3] >> (m & 7u)) & 1u)) continue;
                const uint32_t cf = A->mr(APP_MR_READ, m, &c) >= 0 ? c.rx_frequency : 0u;
                if ((uint8_t)(cf >= F_VHF) != band) continue;
                if (g.cthr[i] == 255u && cf == f) g.cthr[i] = 0;
                i++;
            }
    } else if (type == C_AUDIO) {                    /* the USB audio: the stream was stopped before this ran; the app starts it again as asked */
        if (!n) return;
        g.acfg = (uint8_t)(p[0] | AUDIO_TOLD); g.dirty = 1;   /* the listening screen has no level while it streams */
        if (g.fmf) A->audio_path((p[0] & AUDIO_SPK) != 0);   /* the FM chip's sound on the radio's speaker, or not (the main receiver's is the squelch's) */
    }
}
