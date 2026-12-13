/* a code blob with no helper library before it (the commands, the USB audio) */
ENTRY(blob_main)
SECTIONS
{
    . = BASE;
    .blob : {
        KEEP(*(.text.entry)) *(.text*) *(.rodata*) *(.data*) *(.bss*) *(COMMON)
    }
    /DISCARD/ : { *(.ARM.*) *(.comment) *(.note*) }
}
