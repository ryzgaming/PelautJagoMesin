"""Check export containment and preserved motion/flow data, not browser behavior."""
import argparse,json,math
from pathlib import Path
from splice_interface import load, IDS, PIN, sha
p=argparse.ArgumentParser()
for k in ('original','revised','sections','motion','combustion','routes','output'):
    p.add_argument('--'+k, type=Path, required=True)
a=p.parse_args()
assert sha(a.original.read_bytes())==PIN
j,b=load(a.original); k,c=load(a.revised)
assert j.keys()==k.keys() and c[:len(b)]==b
assert all(j[x]==k[x] for x in j.keys()-{'accessors','bufferViews','buffers','meshes'})
assert all(k[x][:len(j[x])]==j[x] for x in ['bufferViews','accessors'])
assert len(j['meshes'])==len(k['meshes'])
changed={i for i,(x,y) in enumerate(zip(j['meshes'],k['meshes'])) if x!=y}
assert changed=={n['mesh'] for n in j['nodes'] if n['name'] in IDS}
sections=json.loads(a.sections.read_text())
newsha=sha(a.revised.read_bytes())
assert sections['r03_sha256']==newsha and [r['cylinder'] for r in sections['after']]==list(range(1,7))
rows=[{k:v for k,v in x.items() if k!='sections'} for x in sections['after']]
motion=json.loads(a.motion.read_text())
assert [f['degree'] for f in motion['frames']]==list(range(0,721,5))
assert len(motion['frames'][0]['matrices'])==len(motion['nodes'])==265
order=json.loads(a.combustion.read_text())['firingOrder']
assert order==['c1','c4','c2','c6','c3','c5']
nodes={n['id']:i for i,n in enumerate(motion['nodes'])}
for index,cylinder in enumerate(order):
    for q in (0,1): # crown and skirt
        idx=nodes[f'piston_M35_{(int(cylinder[1:])-1)*7+q}']
        travel=[f['matrices'][idx][13] for f in motion['frames']]
        assert abs(max(travel)-min(travel)-.300)<1e-8
        assert abs(travel[index*24]-max(travel))<1e-8
routes=json.loads(a.routes.read_text())
errors=[]
for link in routes['links'].values():
    spans=link['spans']; ports=routes['ports']
    errors.extend([math.dist(spans[0]['points'][0],ports[link['from']]['position_m']),
                   math.dist(spans[-1]['points'][-1],ports[link['to']]['position_m'])])
    errors.extend(math.dist(x['points'][-1],y['points'][0]) for x,y in zip(spans,spans[1:]))
assert max(errors)<=routes['registration_tolerance_m']
report={'scope':'source-bound GLB and recorded data; no Alur or physical device certification',
 'r02_sha256':PIN,'r03_sha256':newsha,'changed_meshes':sorted(IDS),
 'unchanged_meshes':len(j['meshes'])-len(changed),'all_node_records_preserved':True,
 'liner_sections':rows,'face_contact':('PASS_SAMPLED_EDUCATIONAL_CONTACT' if all(r['missing_head_hits']==0 and r['gaps_above_0p1mm']==0 for r in rows) else 'FAIL_SAMPLED_CONTACT'),
 'recorded_motion':{'frames':145,'step_deg':5,'firing_order':order,'tested':'six crown/skirt pairs at expected firing TDC; 300 mm stroke each'},
 'recorded_flow':{'routes':len(routes['links']),'ports':len(routes['ports']),'max_coordinate_gap_m':max(errors),
                   'not_tested':'carrier volume/interference, start/pause/stop in signed-in Alur'},
 'exploded_view':'UNVERIFIED; inherited removal ordering needs a swept-mesh test',
 'alur_review':'NOT_TESTED_SIGNED_IN'}
with a.output.open('x') as f:json.dump(report,f,indent=2);f.write('\n')
