const T = THREE, canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.localClippingEnabled = true
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.01,20)
camera.position.z = 5
const assembly = new T.Group()
scene.add(assembly,new T.HemisphereLight(0xffffff,0x8297ab,1.4))
const light = new T.DirectionalLight(0xfff4dc,1.45)
light.position.set(3,5,4)
scene.add(light)
const plane = new T.Plane(), parts = [], streams = []
let opened=true, separated=false, running=false, elapsed=0, zoom=1
const steel=0x8097a4, brass=0xc78c50
function part(geometry,color,x,y,shift=0,clip=true){
  const material=new T.MeshStandardMaterial({color,roughness:.46,metalness:.23,side:T.DoubleSide})
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,0)
  mesh.userData={x,shift,clip}
  assembly.add(mesh)
  parts.push(mesh)
  return mesh
}
function ring(x,y,outer,inner,length,color,shift=0,vertical=false,clip=true){
  const shape=new T.Shape()
  shape.absarc(0,0,outer,0,Math.PI*2,false)
  const hole=new T.Path()
  hole.absarc(0,0,inner,0,Math.PI*2,true)
  shape.holes.push(hole)
  const geometry=new T.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:48})
  geometry.translate(0,0,-length/2)
  if(vertical) geometry.rotateX(-Math.PI/2)
  else geometry.rotateY(Math.PI/2)
  return part(geometry,color,x,y,shift,clip)
}
const centers=[]
for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){
  if(Math.abs(q+r)>3)continue
  const y=D.tubePitch*(q+r/2),z=D.tubePitch*Math.sqrt(3)*r/2
  centers.push([y,z])
  ring(0,y,D.tubeOuterRadius,D.tubeInnerRadius,1.894,brass,0,false,false).position.z=z
}
function plate(x,limit,sign,shift){
  const radius=limit?.188:.246
  const shape=new T.Shape()
  const angle=limit?Math.acos(-D.baffleCut/radius):Math.PI
  for(let i=0;i<=160;i++){
    const a=-angle+2*angle*i/160
    const u=radius*Math.sin(a),v=sign*radius*Math.cos(a)
    if(i)shape.lineTo(u,v)
    else shape.moveTo(u,v)
  }
  shape.closePath()
  for(const [y,z] of centers){
    if(limit && sign*y< -D.baffleCut)continue
    const hole=new T.Path()
    hole.absarc(-z,y,.0165,0,Math.PI*2,true)
    shape.holes.push(hole)
  }
  const depth=limit?.008:.027
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:16})
  geometry.translate(0,0,-depth/2).rotateY(Math.PI/2)
  part(geometry,limit?0x5c9294:steel,x,0,shift,false)
}
D.baffleX.forEach((x,i)=>plate(x,true,i===1?1:-1,0))
ring(0,0,.205,.191,1.84,steel)
for(const s of [-1,1]){
  plate(s*.9335,false,1,s*.12)
  ring(s*.902,0,.246,.191,.036,steel)
  ring(s*.9495,0,.212,.191,.005,0x25323b,s*.23)
  ring(s*.97,0,.246,.191,.036,steel,s*.38)
  ring(s*1.04,0,.205,.191,.176,steel,s*.38)
  ring(s*1.126,0,.205,.048,.02,steel,s*.38)
  ring(s*1.185,0,.061,.048,.11,steel,s*.38)
  ring(s*1.23,0,.091,.048,.02,steel,s*.38)
  ring(s*.69,.25,.061,.048,.11,steel,0,true)
  ring(s*.69,.303,.091,.048,.025,steel,0,true)
  part(new T.BoxGeometry(.12,.14,.26),steel,s*.55,-.25,0,false)
  part(new T.BoxGeometry(.23,.025,.48),steel,s*.55,-.33,0,false)
}
for(const [id,link] of Object.entries(routes.links)){
  const path=new T.CurvePath()
  const points=link.spans[0].points.map(([x,y,z])=>new T.Vector3(x,y-D.axisHeight,z))
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
  const oil=id==='shell_demo'
  const start=new T.Color(oil?0xff4825:0x209aff),end=new T.Color(oil?0xffc650:0x68eadb)
  for(let i=0;i<42;i++){
    const material=new T.MeshBasicMaterial({depthTest:false,depthWrite:false})
    const dot=new T.Mesh(new T.SphereGeometry(.009,10,8),material)
    dot.renderOrder=5
    assembly.add(dot)
    streams.push({dot,path,start,end,offset:i/42})
  }
}
function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setSize(w,h,false)
  const half=(separated?1.82:1.4)/zoom
  camera.left=-half
  camera.right=half
  camera.top=half*h/w
  camera.bottom=-camera.top
  camera.updateProjectionMatrix()
}
function update(){
  for(const mesh of parts){
    mesh.position.x=mesh.userData.x+(separated?mesh.userData.shift:0)
    mesh.material.clippingPlanes=opened&&mesh.userData.clip?[plane]:[]
    mesh.material.needsUpdate=true
  }
  run.textContent=running?'Jeda':elapsed?'Lanjut':'Start'
  cut.textContent=opened?'Tutup shell':'Potong shell'
  explode.textContent=separated?'Rakit':'Urai'
  fit()
}
run.onclick=()=>{separated=false;running=!running;update()}
cut.onclick=()=>{opened=!opened;update()}
explode.onclick=()=>{separated=!separated;running=false;update()}
plus.onclick=()=>{zoom=Math.min(5,zoom*1.25);fit()}
minus.onclick=()=>{zoom=Math.max(.45,zoom/1.25);fit()}
reset.onclick=()=>{
  assembly.rotation.set(.23,-.24,0)
  zoom=1;elapsed=0;running=false;opened=true;separated=false;update()
}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  assembly.rotation.y+=e.movementX*.009
  assembly.rotation.x+=e.movementY*.009
}
window.addEventListener('resize',fit)
reset.onclick()
let previous=performance.now()
function frame(now){
  if(running)elapsed+=Math.min(.1,(now-previous)/1000)
  previous=now
  plane.normal.set(0,0,-1).applyQuaternion(assembly.quaternion)
  for(const stream of streams){
    const t=(elapsed/9+stream.offset)%1
    stream.dot.visible=!separated&&elapsed>0
    stream.dot.position.copy(stream.path.getPoint(t))
    stream.dot.material.color.copy(stream.start).lerp(stream.end,t)
  }
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
