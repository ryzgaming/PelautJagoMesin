"""Generate the private R08 viewer's text adapter from canonical package files."""
from pathlib import Path
import json
import sys
ROOT=Path(__file__).resolve().parents[4]
RUNTIME=ROOT/'agensi/subagents/om-guided-tour-suite/runtime/r08'
vals={
 'inspectionSource':(RUNTIME/'inspection.js').read_text(encoding='utf-8'),
 'bridgeSource08':(RUNTIME/'tour-bridge.js').read_text(encoding='utf-8'),
 'tourMarkup08':(RUNTIME/'tour-controls.html').read_text(encoding='utf-8'),
 'tourCss08':(RUNTIME/'tour.css').read_text(encoding='utf-8'),
 'focusRecipes':json.loads((RUNTIME/'focus-recipes.json').read_text(encoding='utf-8')),
}
output='// Generated R08 inspection adapters from runtime/r08 canonical files.\n'+''.join('export const '+k+' = '+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n' for k,v in vals.items())
target=ROOT/'apps/alur-workflow/functions/_shared/review-r08-data.ts'
if '--check' in sys.argv:
    if target.read_text(encoding='utf-8')!=output:raise SystemExit('Generated R08 data differs')
    print('R08 generated data matches canonical sources')
else:target.write_text(output,encoding='utf-8')
