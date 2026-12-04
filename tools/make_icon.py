"""Genera el icono de Luquing (PNG + ICO) sin dependencias externas que no estén ya en Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

S = 1024
CREAM = (245, 243, 238, 255)
GREEN = (47, 71, 54, 255)
SAGE = (124, 154, 126, 255)

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle((20, 20, S - 20, S - 20), radius=210, fill=CREAM)

# Percha muy sencilla detrás de la L
d.arc((440, 135, 584, 279), start=200, end=505, fill=SAGE, width=26)
d.line((512, 245, 305, 405), fill=SAGE, width=28)
d.line((512, 245, 719, 405), fill=SAGE, width=28)
d.line((305, 405, 719, 405), fill=SAGE, width=28)

font_path = next((p for p in [
    "C:/Windows/Fonts/georgiab.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
    "C:/Windows/Fonts/arial.ttf",
] if Path(p).exists()), None)
font = ImageFont.truetype(font_path, 570) if font_path else ImageFont.load_default()
box = d.textbbox((0, 0), "L", font=font)
w, h = box[2] - box[0], box[3] - box[1]
x = (S - w) / 2 - box[0]
y = (S - h) / 2 - box[1] + 55
d.text((x, y), "L", font=font, fill=GREEN)
d.ellipse((762, 188, 824, 250), fill=SAGE)

out = Path(__file__).resolve().parent.parent / "build"
out.mkdir(exist_ok=True)
img.save(out / "icon.png")
img.save(out / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("Iconos generados en", out)
