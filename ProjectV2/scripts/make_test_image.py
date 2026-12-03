"""Generate a synthetic meal drawing containing no user files or personal data."""
from pathlib import Path
from PIL import Image, ImageDraw

destination = Path(__file__).resolve().parents[1] / 'tests' / 'fixtures' / 'synthetic-meal.png'
destination.parent.mkdir(parents=True, exist_ok=True)
image = Image.new('RGB', (512, 512), '#eae7dd')
draw = ImageDraw.Draw(image)
draw.ellipse((24, 24, 488, 488), fill='white', outline='#d0d0c5', width=5)
draw.ellipse((65, 70, 290, 350), fill='#faf3db', outline='#d5c99f', width=3)
for x, y in [(110, 150), (150, 130), (200, 190), (130, 220), (200, 270), (100, 280), (240, 160), (170, 320)]:
    draw.ellipse((x, y, x + 8, y + 20), fill='#fffdf0', outline='#ddd5b7')
draw.ellipse((270, 110, 425, 275), fill='#fffdf2', outline='#e7c58d', width=5)
draw.ellipse((310, 155, 377, 222), fill='#f7c13c', outline='#d79e23', width=3)
for x, y in [(280, 330), (330, 310), (360, 350), (250, 365), (310, 385)]:
    draw.ellipse((x, y, x + 60, y + 55), fill='#5e9649', outline='#407936', width=3)
draw.text((145, 440), 'SYNTHETIC TEST IMAGE - NO USER DATA', fill='#4c5e43')
image.save(destination)
print(destination)
