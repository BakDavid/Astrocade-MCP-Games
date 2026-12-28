"""Build the standalone Play.html (library, art and audio embedded) for offline play. Not part of the Astrocade draft."""
from pathlib import Path
import re, runpy
here = Path(__file__).resolve().parent
runpy.run_path(str(here.parent / 'build-local.py'))['build'](here)
page = here / 'Play.html'
three = (here.parent / 'Master Thief 3D/local-assets/three.min.js').read_text(encoding='utf8')
html = page.read_text(encoding='utf8')
page.write_text(re.sub(r'<script src="https://cdn[^>]+></script>', lambda m: '<script>' + three + '</script>', html, count=1), encoding='utf8')
print('Play.html', page.stat().st_size // 1024, 'KB')
