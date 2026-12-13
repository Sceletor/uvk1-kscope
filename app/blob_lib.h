/* KScope's screen blobs: the helpers every screen shares (blob_lib.c, first in each blob) */
#include "kscope.h"
extern const app_api_t *A;
extern st_t *G;
#define g (*G)
uint32_t udiv(uint32_t a, uint32_t b);
uint8_t len(const char *s);
char *num(char *o, uint32_t v);
char *mhz(char *o, uint32_t f);
char *str(char *o, const char *s);
char *strT(char *o, uint16_t t);
void ty(const char *s, uint8_t x, uint8_t y);
void tyT(uint16_t t, uint8_t x, uint8_t y);
void status(uint16_t midT);
void keys(uint16_t m, uint16_t star);
uint8_t capT(uint16_t t, uint8_t x, uint8_t line);
void dots(uint8_t y);
void bar(uint8_t x, uint8_t y, uint8_t w, uint8_t lv);
void name_of(uint16_t mem, char *o);
