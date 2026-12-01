from pathlib import Path
import json,sys
# Canonical repository layout. The private runtime data never goes here.
ROOT=Path(__file__).resolve().parents[4]
SUITE=ROOT/'agensi/subagents/om-guided-tour-suite'
RUNTIME=SUITE/'runtime/r09';TOURS=SUITE/'tours/r09'
vals={'academyBridge':(RUNTIME/'tour-bridge.js').read_text(encoding='utf-8'),'academyMarkup':(RUNTIME/'tour-controls.html').read_text(encoding='utf-8'),'academyCss':(RUNTIME/'tour.css').read_text(encoding='utf-8'),'academyTours':{p.stem:json.loads(p.read_text(encoding='utf-8')) for p in sorted(TOURS.glob('*.json'))},'academyRecipes':json.loads((RUNTIME/'focus-recipes.json').read_text(encoding='utf-8'))}
output='// Generated R09 Academy data from canonical tour files.\n'+''.join('export const '+k+' = '+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n' for k,v in vals.items())
target=ROOT/'apps/alur-workflow/functions/_shared/review-r09-data.ts'
if '--check' in sys.argv:
 if target.read_text(encoding='utf-8')!=output:raise SystemExit('Generated R09 data differs')
 print('R09 generated data matches canonical sources')
else:target.write_text(output,encoding='utf-8')
