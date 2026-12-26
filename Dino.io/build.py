from pathlib import Path
import runpy,re
p=Path(__file__).resolve().parent
runpy.run_path(str(p.parent/'build-local.py'))['build'](p)
file=p/'Play.html'
three=(p.parent/'Master Thief 3D/local-assets/three.min.js').read_text(encoding="utf8")
file.write_text(re.sub('<script src="https://cdn[^>]+></script>',lambda m:'<script>'+three+'</script>',file.read_text(encoding="utf8")),encoding="utf8")
