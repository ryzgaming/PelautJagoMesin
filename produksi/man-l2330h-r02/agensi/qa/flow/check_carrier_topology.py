import bpy,json,bmesh,pathlib,hashlib,argparse,sys
parser=argparse.ArgumentParser();parser.add_argument('--workdir',type=pathlib.Path,required=True);parser.add_argument('--output',type=pathlib.Path,required=True);args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]if'--'in sys.argv else[]);R=args.workdir;O=args.output;O.mkdir(parents=True,exist_ok=True);p=R/'model/patches/flow/flow-patch.glb';bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p));out=[]
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=list(b.verts),dist=1e-6);bad=sum(not e.is_manifold for e in b.edges);out.append({'id':o.name,'nonmanifold_edges_after_1um_weld':bad});b.free()
q={'flow_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'scope':'Topology after1um weld only, not mesh intersection or mechanical-fit proof','parts':out,'status':'PASS' if not any(v['nonmanifold_edges_after_1um_weld'] for v in out) else 'FAIL'};(O/'carrier-topology.json').write_text(json.dumps(q,indent=2));print(q['status'],len(out))
