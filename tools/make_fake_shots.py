"""Synthetic ZZZ-like equipment screenshots to exercise the OCR pipeline.
Not real game art: dark panels, light text, a distractor stats column on the left,
a disc-detail panel on the right with right-aligned values."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, random, sys

F = '/usr/share/fonts/truetype/google-fonts/ofl/firasans/FiraSans-SemiBold.ttf'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'shots'
os.makedirs(OUT, exist_ok=True)
random.seed(4)


def shot(name, W, H, agent, title, level, main, subs, left_stats):
    k = W / 1920
    img = Image.new('RGB', (W, H), (18, 18, 22))
    d = ImageDraw.Draw(img)
    # background noise / gradient to mimic 3D scene
    for i in range(120):
        x, y, r = random.randint(0, W), random.randint(0, H), random.randint(int(20 * k), int(160 * k))
        c = random.randint(25, 60)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(c, c - 5, c + 10))
    img = img.filter(ImageFilter.GaussianBlur(8 * k))
    d = ImageDraw.Draw(img)
    f = lambda s: ImageFont.truetype(F, int(s * k))
    # agent name + left stat column (distractor)
    d.text((70 * k, 60 * k), agent, font=f(44), fill=(240, 240, 240))
    y = 200 * k
    for lab, val in left_stats:
        d.text((70 * k, y), lab, font=f(24), fill=(200, 200, 200))
        d.text((420 * k, y), val, font=f(24), fill=(235, 235, 235), anchor='ra')
        y += 46 * k
    # disc detail panel
    px, py, pw = 1380 * k, 180 * k, 470 * k
    d.rectangle([px - 20 * k, py - 30 * k, px + pw + 20 * k, py + 560 * k], fill=(10, 10, 12))
    d.text((px, py), title, font=f(30), fill=(255, 190, 60))
    d.text((px, py + 50 * k), level, font=f(22), fill=(170, 170, 170))
    d.text((px, py + 110 * k), main[0], font=f(28), fill=(250, 250, 250))
    d.text((px + pw, py + 110 * k), main[1], font=f(28), fill=(250, 250, 250), anchor='ra')
    d.line([px, py + 175 * k, px + pw, py + 175 * k], fill=(70, 70, 70), width=max(1, int(2 * k)))
    y = py + 200 * k
    for lab, plus, val in subs:
        d.text((px, y), lab, font=f(25), fill=(215, 215, 215))
        if plus:
            lw = d.textlength(lab, font=f(25))
            d.text((px + lw + 14 * k, y), plus, font=f(25), fill=(255, 170, 40))
        d.text((px + pw, y), val, font=f(25), fill=(240, 240, 240), anchor='ra')
        y += 58 * k
    img.save(os.path.join(OUT, name))
    print('wrote', name, W, H)


LEFT_EN = [('HP', '11,130'), ('ATK', '3,730'), ('DEF', '951'), ('Impact', '86'), ('CRIT Rate', '85%'), ('CRIT DMG', '261.2%'), ('Anomaly Proficiency', '256')]
LEFT_ES = [('PV', '11130'), ('Ataque', '3730'), ('Defensa', '951'), ('Impacto', '86'), ('Probabilidad de Crítico', '85%'), ('Daño Crítico', '261,2%')]

shot('en_4k_slot4.png', 3840, 2160, 'Miyabi', 'Woodpecker Electro [4]', 'Lv. 15/15', ('CRIT DMG', '48%'),
     [('CRIT Rate', '+2', '7.2%'), ('ATK', '', '6%'), ('ATK', '+1', '38'), ('PEN', '', '9')], LEFT_EN)
shot('es_1080_slot1.png', 1920, 1080, 'Miyabi', 'Balada de la rama y la espada [1]', 'Nv. 15/15', ('PV', '2200'),
     [('Probabilidad de Crítico', '+3', '9,6%'), ('Daño Crítico', '+1', '9,6%'), ('Porcentaje de Ataque', '', '3%'), ('Maestría de Anomalía', '', '9')], LEFT_ES)
shot('en_1440_slot5.png', 2560, 1440, 'Ellen', 'Puffer Electro [5]', 'Lv. 15/15', ('Ice DMG Bonus', '30%'),
     [('CRIT DMG', '+3', '19.2%'), ('HP', '+1', '6%'), ('DEF', '', '15'), ('CRIT Rate', '+1', '4.8%')], LEFT_EN)
shot('es_1440_slot6.png', 2560, 1440, 'César', 'Metal colmilludo [6]', 'Nv. 12/15', ('Porcentaje de Ataque', '30%'),
     [('Perforación', '+2', '27'), ('Ataque', '+1', '38'), ('Daño Crítico', '', '4,8%'), ('Defensa', '+2', '14,4%')], LEFT_ES)

# A full set of 6 for Miyabi at 4K, same discs as test/fixtures-enka.cjs (to compare scores)
M = [
 ('Branch & Blade Song [1]', ('HP', '2,200'), [('CRIT Rate', '+2', '7.2%'), ('CRIT DMG', '+1', '9.6%'), ('ATK', '+1', '6%'), ('PEN', '+1', '18')]),
 ('Branch & Blade Song [2]', ('ATK', '316'), [('CRIT Rate', '+1', '4.8%'), ('CRIT DMG', '+3', '19.2%'), ('HP', '', '112'), ('DEF', '+1', '9.6%')]),
 ('Branch & Blade Song [3]', ('DEF', '184'), [('CRIT Rate', '', '2.4%'), ('CRIT DMG', '+2', '14.4%'), ('ATK', '+2', '9%'), ('Anomaly Proficiency', '+1', '18')]),
 ('Branch & Blade Song [4]', ('CRIT DMG', '48%'), [('CRIT Rate', '+3', '9.6%'), ('ATK', '', '3%'), ('ATK', '+1', '38'), ('HP', '+1', '6%')]),
 ('Woodpecker Electro [5]', ('Ice DMG Bonus', '30%'), [('CRIT Rate', '+1', '4.8%'), ('CRIT DMG', '+1', '9.6%'), ('ATK', '+1', '6%'), ('DEF', '+2', '45')]),
 ('Woodpecker Electro [6]', ('ATK', '30%'), [('CRIT Rate', '+2', '7.2%'), ('CRIT DMG', '+2', '14.4%'), ('PEN', '', '9'), ('HP', '+1', '224')]),
]
os.makedirs(os.path.join(OUT, 'miyabi'), exist_ok=True)
for i, (t, main, subs) in enumerate(M, 1):
    shot(os.path.join('miyabi', f'miyabi_{i}.png'), 3840, 2160, 'Miyabi', t, 'Lv. 15/15', main, subs, LEFT_EN)
