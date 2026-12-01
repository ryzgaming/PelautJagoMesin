"""Build/verify the small R10 context adapter from canonical runtime files."""
from pathlib import Path
import argparse,json
parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
suite=Path(__file__).resolve().parents[1];root=suite.parents[2];runtime=suite/'runtime/r10';target=root/'apps/alur-workflow/functions/_shared/review-r10-data.ts'
out=''.join('export const '+name+'='+json.dumps((runtime/file).read_text(encoding='utf-8'),ensure_ascii=False,separators=(',',':'))+';\n' for name,file in [('r10Context','context.js'),('r10LiveMarkup','live.html'),('r10Css','tour.css')])
if args.check:
 if target.read_bytes()!=out.encode():raise SystemExit('R10 generated data differs')
else:target.write_bytes(out.encode())
