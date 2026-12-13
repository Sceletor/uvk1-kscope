/* KScope screen blob: channels - how many, the group's name, how far the sweep is */
#include "blob_lib.h"
__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    char t[24];
    A = api; G = state;
    status(g.paused ? T_PAUSED : T_USB);
    strT(num(t, g.count), T_CH); A->print_normal(t, 0, 127, 1);
    A->print_normal(g.gname, 0, 127, 3);
    bar(2, 37, 120, (uint8_t)(30u + udiv((uint32_t)g.idx * 90u, g.count)));
    keys(g.paused ? T_RESUME : T_PAUSE, 0);
}
