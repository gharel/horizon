"""Convertit les références SVG d'un dossier en PNG 1024 x 768 (PyMuPDF), pour la génération d'image locale.

    python outils/schemas/png.py <dossier>
"""

import sys
from pathlib import Path

import fitz  # PyMuPDF

for svg in sorted(Path(sys.argv[1]).glob("*.svg")):
    doc = fitz.open(stream=svg.read_bytes(), filetype="svg")
    page = doc[0]
    zoom = 1024 / page.rect.width
    page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False).save(svg.with_suffix(".png"))
    print(svg.with_suffix(".png").name)
