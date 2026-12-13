"""The radio's screen as a picture, and a picture with notes: the look of the pictures of KChat, KLink, KRelay and Thermo."""

import textwrap
from PIL import Image, ImageDraw, ImageFont

S, PAD, FRAME = 5, 10, 14
BG, FG, BEZ = (229, 224, 236), (42, 33, 63), (28, 31, 34)
INK, LINE, BOX = (30, 30, 30), (200, 60, 40), (255, 248, 240)
DEJAVU = "/usr/share/fonts/truetype/dejavu/"


def font(size, bold=False):
    try:
        return ImageFont.truetype(DEJAVU + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), size)
    except OSError:
        return ImageFont.load_default()


def screen(lcd):
    """1024 bytes (8 pages of 128 columns, bit 0 on top) -> the screen in its frame, 688 x 368."""
    gw, gh = 128 * S + 2 * PAD, 64 * S + 2 * PAD
    img = Image.new("RGB", (gw + 2 * FRAME, gh + 2 * FRAME), BEZ)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([FRAME, FRAME, FRAME + gw - 1, FRAME + gh - 1], radius=8, fill=BG)
    for p in range(8):
        for x in range(128):
            b = lcd[p * 128 + x]
            for bit in range(8):
                if b >> bit & 1:
                    x0, y0 = FRAME + PAD + x * S, FRAME + PAD + (p * 8 + bit) * S
                    d.rectangle([x0, y0, x0 + S - 1, y0 + S - 1], fill=FG)
    return img


def annotate(lcd, notes, out, title=""):
    """notes: (x, y, text, 'L' or 'R'), x and y in the screen's own pixels."""
    scr = screen(lcd)
    sw, sh = scr.size
    side_w, f = 380, font(17)
    top = 60 if title else 20

    def boxes(ns):
        res = []
        for x, y, text, _ in sorted(ns, key=lambda n: n[1]):
            lines = []
            for para in text.split("\n"):
                lines += textwrap.wrap(para, 36) or [""]
            res.append((x, y, lines, 10 + 22 * len(lines)))
        return res

    left, right = boxes([n for n in notes if n[3] == "L"]), boxes([n for n in notes if n[3] == "R"])
    need = max([sum(b[3] for b in bs) + 12 * (len(bs) - 1) for bs in (left, right) if bs] + [0])
    h = top + max(sh, need) + 30
    img = Image.new("RGB", (2 * side_w + sw + 130, h), "white")
    d = ImageDraw.Draw(img)
    sx, sy = side_w + 40, top + (max(sh, need) - sh) // 2
    img.paste(scr, (sx, sy))
    if title:
        d.text((20, 16), title, font=font(21, True), fill=INK)

    def place(bs, x0, anchor_right):
        total = sum(b[3] for b in bs) + 12 * (len(bs) - 1)
        y = max(top, sy + (sh - total) // 2)
        for x, ly, lines, bh in bs:
            d.rounded_rectangle([x0, y, x0 + side_w - 20, y + bh], radius=6, fill=BOX, outline=LINE, width=2)
            for k, ln in enumerate(lines):
                d.text((x0 + 10, y + 6 + 22 * k), ln, font=f, fill=INK)
            tx, ty = sx + FRAME + PAD + x * S + S // 2, sy + FRAME + PAD + ly * S + S // 2
            d.line([(x0 + side_w - 20 if anchor_right else x0, y + bh // 2), (tx, ty)], fill=LINE, width=2)
            d.ellipse([tx - 5, ty - 5, tx + 5, ty + 5], outline=LINE, width=3)
            y += bh + 12

    place(left, 20, True)
    place(right, sx + sw + 40, False)
    img.save(out)
    return img


def grid(items, out, cols=3):
    """Plain screens side by side, each with its name over it (the suite's picture)."""
    gap, band, f = 24, 46, font(22, True)
    w, h = 688, 368
    rows = (len(items) + cols - 1) // cols
    img = Image.new("RGB", (cols * w + (cols + 1) * gap, rows * (h + band) + gap), "white")
    d = ImageDraw.Draw(img)
    for i, (name, lcd) in enumerate(items):
        x, y = gap + (i % cols) * (w + gap), (i // cols) * (h + band)
        tw = d.textlength(name, font=f)
        d.text((x + (w - tw) // 2, y + 12), name, font=f, fill=(20, 20, 20))
        img.paste(screen(lcd), (x, y + band))
    img.save(out)
    return img
