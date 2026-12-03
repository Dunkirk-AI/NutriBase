"""Build small native tab-bar icons and copy the local reference product photo."""
from pathlib import Path
from shutil import copyfile

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'miniprogram' / 'images' / 'nav'
DEST.mkdir(parents=True, exist_ok=True)
for name in ('meal', 'records', 'example', 'settings'):
    for active in (False, True):
        image = Image.new('RGBA', (96, 96))
        draw = ImageDraw.Draw(image)
        color = '#32664f' if active else '#879488'
        if name == 'meal':
            draw.rounded_rectangle((14, 26, 82, 77), radius=12, outline=color, width=5)
            draw.rounded_rectangle((33, 17, 62, 31), radius=5, outline=color, width=5)
            draw.ellipse((33, 37, 63, 67), outline=color, width=5)
        elif name == 'records':
            draw.rounded_rectangle((24, 17, 74, 81), radius=7, outline=color, width=5)
            draw.line((37, 13, 37, 27), fill=color, width=5)
            draw.line((60, 13, 60, 27), fill=color, width=5)
            for y in (41, 55, 69):
                draw.line((37, y, 61, y), fill=color, width=4)
        elif name == 'example':
            draw.ellipse((15, 15, 81, 81), outline=color, width=5)
            draw.ellipse((27, 27, 69, 69), outline=color, width=3)
            draw.line((48, 28, 48, 68), fill=color, width=3)
            draw.line((48, 48, 68, 48), fill=color, width=3)
        else:
            for y, knob in ((28, 58), (48, 37), (68, 60)):
                draw.line((18, y, 78, y), fill=color, width=4)
                draw.ellipse((knob - 8, y - 8, knob + 8, y + 8), fill='#fffdf8', outline=color, width=4)
        suffix = '-active' if active else ''
        image.resize((72, 72), Image.Resampling.LANCZOS).save(DEST / f'{name}{suffix}.png')

reference = ROOT.parent / 'UIExample' / 'NutriBase 知食 · 每一餐，心中有数_files' / 'tray.jpg'
if reference.exists():
    copyfile(reference, ROOT / 'miniprogram' / 'images' / 'tray.jpg')

# Match the supplied UI reference's tokens and product name across the native pages.
for path in (ROOT / 'miniprogram').rglob('*'):
    if path.suffix not in ('.json', '.wxss', '.wxml'):
        continue
    content = path.read_text(encoding='utf-8')
    for old, new in (('#f7f5ee', '#f6f7f2'), ('#fffdf8', '#ffffff'), ('#2f6b4f', '#32664f'), ('轻食记', '知食')):
        content = content.replace(old, new)
    path.write_text(content, encoding='utf-8')
print('Prepared 8 tab icons; applied NutriBase reference tokens.')
