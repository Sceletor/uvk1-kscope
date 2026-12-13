/* KScope screen blob: waiting for the computer, or connected with nothing chosen.
 * 0.19: drawn here; they were two pictures of 896 bytes each in the assets, and the room went to the USB audio. */
#include "blob_lib.h"
__attribute__((section(".text.entry"), used)) void blob_main(const app_api_t *api, st_t *state)
{
    A = api; G = state;
    status(g.host ? T_USB : 0);
    if (g.host) tyT(T_CONN, 2, 4);
    else { tyT(T_W1, 2, 4); tyT(T_W2, 2, 12); capT(T_W3, 2, 3); capT(T_W4, 2, 4); tyT(T_WAIT, 3, 49); }
    dots(45);
    tyT(T_CLOSE, capT(T_EXIT, 89, 6), 49);
}
