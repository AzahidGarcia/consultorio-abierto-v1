"""Reduce el peso de las capturas de docs/img/ (paleta de 256 colores, sin perder nitidez del texto).
Uso: python3 scripts/manuales/optimizar-imagenes.py docs/img
Necesita Pillow (pip install pillow)."""
import sys
from pathlib import Path
from PIL import Image

carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else 'docs/img')
antes = despues = 0
for png in sorted(carpeta.rglob('*.png')):
    antes += png.stat().st_size
    img = Image.open(png).convert('RGB')
    # Las pantallas son casi de colores planos: 256 colores (con difuminado suave) bastan y pesan mucho menos
    img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(png, optimize=True)
    despues += png.stat().st_size
print(f'{antes / 1e6:.1f} MB -> {despues / 1e6:.1f} MB')
