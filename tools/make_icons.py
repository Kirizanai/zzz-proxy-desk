#!/usr/bin/env python3
"""Draws the ZZZ - Proxy Desk icon (a drive disc with "PD" on the label) in every size the apps use.

Writes app/build/icon.png (256), app/build/icon.ico (16-256), app/build/tray.png + tray@2x.png and the
Android launcher icons. Needs Pillow, fontTools and brotli (the label font is the app's own Barlow Condensed).
Run: python3 tools/make_icons.py (from the repository root)
"""
import io
import os
import struct
import sys

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, 'app/renderer/fonts/barlow-condensed-latin-900-italic.woff2')
RES = os.path.join(ROOT, 'mobile/repo/app/src/main/res')

NEON = (215, 255, 30, 255)    # --neon in the app
INK = (18, 18, 18, 255)       # --neon-ink
DISC = (22, 22, 28, 255)      # same as the Android icon background
GROOVE = (44, 46, 56, 255)
SHEEN = (255, 255, 255, 34)


def font(size):
    tt = TTFont(FONT)
    tt.flavor = None
    buf = io.BytesIO()
    tt.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def disc(px, small=False):
    """One icon at px x px. small=True: fewer, bolder details for 16-32 px."""
    s = 1024
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = s / 2

    def circle(r, fill):
        d.ellipse((c - r, c - r, c + r, c + r), fill=fill)

    ring = 0.065 if small else 0.045
    circle(0.49 * s, NEON)
    circle((0.49 - ring) * s, DISC)
    label = 0.27 if small else 0.215
    if not small:
        r = (0.49 - ring - 0.03) * s
        while r > (label + 0.035) * s:
            d.ellipse((c - r, c - r, c + r, c + r), outline=GROOVE, width=5)
            r -= 26
        # A soft light reflection across the grooves, like a record under a lamp.
        sheen = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        g = ImageDraw.Draw(sheen)
        box = (c - 0.42 * s, c - 0.42 * s, c + 0.42 * s, c + 0.42 * s)
        g.pieslice(box, 205, 240, fill=SHEEN)
        g.pieslice(box, 25, 60, fill=SHEEN)
        im.alpha_composite(sheen.filter(ImageFilter.GaussianBlur(28)))
        d = ImageDraw.Draw(im)
        circle((label + 0.03) * s, DISC)
    circle(label * s, NEON)

    # "PD" in the app's display font, fitted to the label.
    text = 'PD'
    size = 400
    while True:
        f = font(size)
        x0, y0, x1, y1 = d.textbbox((0, 0), text, font=f)
        if x1 - x0 <= label * s * 1.42 and y1 - y0 <= label * s * 1.12:
            break
        size -= 8
    d.text((c - (x0 + x1) / 2, c - (y0 + y1) / 2), text, font=f, fill=INK)
    return im.resize((px, px), Image.LANCZOS)


def _dib(im):
    """32-bit BMP (DIB) icon image: bottom-up BGRA rows plus the 1-bit transparency mask."""
    w, h = im.size
    px = im.tobytes('raw', 'BGRA')
    xor = b''.join(px[y * w * 4:(y + 1) * w * 4] for y in range(h - 1, -1, -1))
    alpha = im.getchannel('A').tobytes()
    stride = ((w + 31) // 32) * 4
    mask = bytearray()
    for y in range(h - 1, -1, -1):
        row = bytearray(stride)
        for x in range(w):
            if alpha[y * w + x] == 0:
                row[x // 8] |= 0x80 >> (x % 8)
        mask += row
    header = struct.pack('<IiiHHIIiiII', 40, w, h * 2, 1, 32, 0, len(xor) + len(mask), 0, 0, 0, 0)
    return header + xor + bytes(mask)


def write_ico(path, images):
    """Windows .ico the classic way: BMP images up to 128 px and PNG only for 256 px. Windows shows
    PNG-compressed small sizes as a blank icon in some places (the taskbar among them)."""
    blobs = []
    for im in images:
        im = im.convert('RGBA')
        if im.size[0] >= 256:
            buf = io.BytesIO()
            im.save(buf, 'PNG')
            blobs.append((im.size, buf.getvalue()))
        else:
            blobs.append((im.size, _dib(im)))
    out = struct.pack('<HHH', 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    body = b''
    for (w, h), data in blobs:
        out += struct.pack('<BBBBHHII', w % 256, h % 256, 0, 0, 1, 32, len(data), offset + len(body))
        body += data
    with open(path, 'wb') as f:
        f.write(out + body)


def android_foreground(px):
    """Adaptive icon foreground: 108 dp canvas, the disc kept inside the 66 dp safe circle."""
    im = Image.new('RGBA', (px, px), (0, 0, 0, 0))
    inner = round(px * 0.62)
    im.alpha_composite(disc(inner), ((px - inner) // 2, (px - inner) // 2))
    return im


def main():
    build = os.path.join(ROOT, 'app/build')
    disc(256).save(os.path.join(build, 'icon.png'))
    sizes = [16, 24, 32, 48, 64, 128, 256]
    imgs = [disc(n, small=n <= 32) for n in sizes]
    write_ico(os.path.join(build, 'icon.ico'), imgs)
    disc(16, small=True).save(os.path.join(build, 'tray.png'))
    disc(32, small=True).save(os.path.join(build, 'tray@2x.png'))
    for dpi, scale in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
        folder = os.path.join(RES, f'mipmap-{dpi}')
        disc(round(48 * scale)).save(os.path.join(folder, 'ic_launcher.png'))
        android_foreground(round(108 * scale)).save(os.path.join(folder, 'ic_launcher_foreground.png'))
    if len(sys.argv) > 1:  # optional: a large preview to check the result by eye
        disc(512).save(sys.argv[1])


if __name__ == '__main__':
    main()
