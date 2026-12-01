from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[4]
SUITE=ROOT/'agensi/subagents/om-guided-tour-suite'
engine=SUITE/'runtime/om-tour-engine.js'
vals={'engineSource':engine.read_text(encoding='utf-8'),'bridgeSource':(SUITE/'runtime/r07/tour-bridge.js').read_text(encoding='utf-8'),'tourCss':(SUITE/'runtime/r07/tour.css').read_text(encoding='utf-8'),'tourMarkup':(SUITE/'runtime/r07/tour-controls.html').read_text(encoding='utf-8'),'tours':{p.stem:json.loads(p.read_text(encoding='utf-8')) for p in sorted((SUITE/'tours/r07').glob('*.json'))},'tourDecl':"  let tourActive=false,tourSaved=null,tourHighlights=new Set(),tourFault=null,tourStep=null,tourFinished=false;\n"}
output='// Generated from the inspected Gemini tour engine, three validated tour JSONs and the R07 bridge.\n// Engine SHA256: '+hashlib.sha256(engine.read_bytes()).hexdigest()+'\n'+''.join('export const '+k+' = '+json.dumps(v,ensure_ascii=False,separators=(',',':'))+';\n' for k,v in vals.items())
target=ROOT/'apps/alur-workflow/functions/_shared/review-r07-data.ts'
if __name__=='__main__':
    import sys
    if '--check' in sys.argv:
        if target.read_text(encoding='utf-8')!=output: raise SystemExit('Generated R07 data differs')
        print('R07 generated data matches canonical sources')
    else: target.write_text(output,encoding='utf-8')
