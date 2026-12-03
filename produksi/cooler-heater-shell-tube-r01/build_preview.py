from pathlib import Path
import json
import subprocess

root = Path(__file__).resolve().parent
three = subprocess.check_output(['git','show','HEAD:dist/assets/three.min.js'],cwd=root).decode()
assets = root / 'model/assets'
dimensions = json.loads((assets/'design.json').read_text())['dimensions']
routes = json.loads((assets/'routes.json').read_text())
data = f'const D={json.dumps(dimensions)}, routes={json.dumps(routes)}'
html = (root/'ui-workspace/preview.html').read_text()
html = html.replace('/*THREE*/',three).replace('/*DATA*/',data).replace('/*ENGINE*/',(root/'runtime/preview.js').read_text())
Path('ShellTube.html').write_text(html,encoding='utf-8')
