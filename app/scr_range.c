/* KScope screen blob: a range, its two ends in the big digits */
#include "blob_lib.h"
__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    char t[24];                                      /* 0.2.1: "FM 105.400 ON FM CHIP", 21 letters and its end; 0.2.0's " ON THE FM CHIP"
                                                        ran 2 bytes past it. The longest a u16 station can write: "FM 6553.500 ON FM CHIP", 23 */
    A = api; G = state;
    status(g.paused ? T_PAUSED : T_USB);
    mhz(t, g.first); A->display_freq(t, 10, 0, false); tyT(T_MHZ, 106, 9);
    tyT(T_TO, 2, 18);
    if (g.fmf) { strT(mhz(str(t, "FM "), (uint32_t)g.fmf * 10000u), T_FMB); ty(t, 22, 18); }   /* the FM chip plays it: on the TO line, between the two numbers */
    mhz(t, g.first + (uint32_t)(g.count - 1u) * g.step); A->display_freq(t, 10, 3, false); tyT(T_MHZ, 106, 33);
    keys(g.fmf ? T_FMOFF : g.paused ? T_RESUME : T_PAUSE, 0);   /* 0.2.0: while the FM chip plays, M turns it off first - the row says so */
}
