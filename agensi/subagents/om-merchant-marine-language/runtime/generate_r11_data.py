"""Generate or verify the server adapter constants; run from repository checkout."""
import argparse,json
from pathlib import Path
p=Path(__file__).resolve().parent
root=p.parents[3]
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
consts={'maritimeTerms':json.loads((p/'glossary.json').read_text(encoding='utf-8')),'labelScript':(p/'labels.js').read_text(encoding='utf-8'),'labelMarkup':(p/'labels.html').read_text(encoding='utf-8'),'leaderMarkup':(p/'leader.html').read_text(encoding='utf-8'),'labelCss':(p/'labels.css').read_text(encoding='utf-8')}
content='// Generated from maritime-terminology sources.\n'+''.join('export const '+k+' = '+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n' for k,v in consts.items())
out=root/'apps/alur-workflow/functions/_shared/review-r11-data.ts'
if args.check:
    if out.read_text(encoding='utf-8')!=content:raise SystemExit('R11 generated constants differ')
else:out.write_text(content,encoding='utf-8')
