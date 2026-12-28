"""アプリのアイコン(assets/app/)と、リンクを送ったときに出る絵(assets/app/card.jpg)を、ゲームの素材から作る。
使い方: pip install pillow のあと、 python tools/make_app_icon.py"""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

root = Path(__file__).resolve().parent.parent
out = root / 'assets' / 'app'; out.mkdir(exist_ok=True)
pic = lambda n: Image.open(root / 'assets' / f'{n}.webp').convert('RGBA')
meta = json.loads((root / 'assets/manifest.json').read_text(encoding='utf-8'))['sprites']['jump']

# 剣を大きく振った瞬間の剣士
F = 1
x, y = F % meta['cols'] * meta['fw'], F // meta['cols'] * meta['fh']
hero = pic('sprites/jump').crop((x, y, x + meta['fw'], y + meta['fh'])); hero = hero.crop(hero.getchannel('A').getbbox())

def world(w, h, box):
    """空と大地。主役が目立つように、少しぼかして明るくする"""
    b = pic('images/bg1_sky'); b.alpha_composite(pic('images/bg1_land').resize(b.size))
    b = b.crop(box).resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(w / 420)).convert('RGB')
    return ImageEnhance.Color(ImageEnhance.Brightness(b).enhance(1.06)).enhance(1.25).convert('RGBA')

def light(b, cx, cy, r, color, a):
    """やわらかい光"""
    g = Image.radial_gradient('L').resize((r * 2, r * 2)); g = ImageChops.invert(g).point(lambda v: int(max(0, v - 75) / 180 * a))
    m = Image.new('L', b.size, 0); m.paste(g, (cx - r, cy - r)); b.paste(Image.new('RGBA', b.size, color), (0, 0), m)

def put(b, im, w, cx, cy, edge=0):
    """edge=白いふちの太さ。小さくしても形がわかるようにする"""
    im = im.resize((w, int(im.height * w / im.width)), Image.LANCZOS); p = (int(cx - im.width / 2), int(cy - im.height / 2))
    if edge:
        big = Image.new('L', b.size, 0); big.paste(im.getchannel('A').point(lambda v: 255 if v > 120 else 0), p)
        big = big.filter(ImageFilter.GaussianBlur(edge)).point(lambda v: min(255, v * 5)).filter(ImageFilter.GaussianBlur(1.2))
        sh = big.transform(big.size, Image.AFFINE, (1, 0, 0, 0, 1, -edge)).filter(ImageFilter.GaussianBlur(edge * 1.5)).point(lambda v: int(v * .45))
        b.paste(Image.new('RGBA', b.size, '#0a1a50'), (0, 0), sh); b.paste(Image.new('RGBA', b.size, 'white'), (0, 0), big)
    full = Image.new('RGBA', b.size); full.paste(im, p); b.alpha_composite(full)

def icon(size, scale):
    """scale は剣士の幅。まるく切られる端末のために、控えめな大きさも作る"""
    b = world(1024, 1024, (60, 0, 960, 900)); light(b, 512, 470, 620, 'white', 190); light(b, 512, 470, 420, '#7fe6ff', 120)
    put(b, hero, int(1024 * scale), 512, 520, 9)
    return b.convert('RGB').resize((size, size), Image.LANCZOS)

if __name__ == '__main__':
    for name, size, scale in (('192', 192, .95), ('512', 512, .95), ('round', 512, .76), ('apple', 180, .95)): icon(size, scale).save(out / f'{name}.png', optimize=True)
    c = world(1200, 630, (0, 130, 1620, 980)); light(c, 600, 200, 620, 'white', 150)
    put(c, hero, 470, 600, 420, 6); put(c, pic('images/logo'), 1060, 600, 165)
    c.convert('RGB').save(out / 'card.jpg', quality=88)
