/* KScope screen blob: stopped on a station - its frequency, its channel's name, its level */
#include "blob_lib.h"
__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    char t[24];
    A = api; G = state;
    status(g.stay ? T_STAY : T_LISTEN);
    mhz(t, g.listen_f); A->display_freq(t, 10, 1, false);
    name_of(g.listen_mem, t); ty(t, 2, 26);
    if (!(g.acfg & AUDIO_ON)) {                      /* the sound goes to the computer: the screen stands while it does, and a level that stands would say nothing */
        strT(num(str(t, "-"), (uint32_t)(160 - (int16_t)g.level)), T_DBM); ty(t, (uint8_t)(126u - len(t) * 4u), 26);
        bar(2, 34, 120, g.level);
    }
    keys(T_CONT, T_SKIP);
}
