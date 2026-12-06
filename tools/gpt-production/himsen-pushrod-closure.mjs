// Offline educational S3 linkage QA. No OEM dimensions or timing; not a viewer runtime.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const unwrap=(a,p)=>p+Math.atan2(Math.sin(a-p),Math.cos(a-p)),lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const rotate=(v,u,b)=>add(add(mul(v,Math.cos(b)),mul(cross(u,v),Math.sin(b))),mul(u,dot(u,v)*(1-Math.cos(b))));
function solvePose(A,P,u,r,L,previous){
 if(![A,P,u,r].every(vec)||!Number.isFinite(L)||L<=0||!Number.isFinite(previous)||Math.abs(norm(u)-1)>1e-10)throw Error("invalid input");
 const q=sub(A,P),rp=sub(r,mul(u,dot(u,r))),qp=sub(q,mul(u,dot(u,q))),w=cross(u,rp);
 const h=dot(u,sub(q,r)),C=dot(qp,rp),S=dot(qp,w),R=Math.hypot(C,S),K=(dot(qp,qp)+dot(rp,rp)+h*h-L*L)/2,eps=64*Number.EPSILON*Math.max(dot(q,q)+dot(r,r)+L*L,Number.MIN_VALUE);
 if(R<=eps)throw Error("singular");if(Math.abs(K)>R+eps)throw Error("unreachable");if(R-Math.abs(K)<=eps)throw Error("toggle");
 const a=Math.atan2(S,C),d=Math.acos(K/R),choices=[unwrap(a+d,previous),unwrap(a-d,previous)];
 if(Math.abs(Math.abs(choices[0]-previous)-Math.abs(choices[1]-previous))<1e-12)throw Error("ambiguous branch");
 const beta=choices.reduce((x,y)=>Math.abs(x-previous)<Math.abs(y-previous)?x:y),B=add(P,rotate(r,u,beta)),D=sub(B,A),length=norm(D);
 return {A,B,beta,center:mul(add(A,B),.5),direction:mul(D,1/length),residual:Math.abs(length-L)};
}
function bake({P,u,r,L,angles,seats,bindBeta=0,maxStepRad=.2,closureLimitM=1e-8}){
 if(!Array.isArray(angles)||!Array.isArray(seats)||angles.length<2||angles.length!==seats.length||angles[0]!==0||angles.at(-1)!==720||!angles.every((a,i)=>Number.isFinite(a)&&(i===0||a>angles[i-1]))||!Number.isFinite(maxStepRad)||maxStepRad<=0||!Number.isFinite(closureLimitM)||closureLimitM<=0||!Number.isFinite(bindBeta))throw Error("invalid clock");
 if(!seats.every(vec))throw Error("invalid seat");
 if(norm(sub(seats[0],seats.at(-1)))>closureLimitM)throw Error("nonperiodic lower seat");
 if(!vec(P)||!vec(u)||!vec(r)||!Number.isFinite(L)||L<=0||Math.abs(norm(u)-1)>1e-10)throw Error("invalid rig");
 if(Math.abs(norm(sub(add(P,rotate(r,u,bindBeta)),seats[0]))-L)>closureLimitM)throw Error("bind length mismatch");
 let previous=bindBeta;
 const poses=angles.map((angle,i)=>{const p=solvePose(seats[i],P,u,r,L,previous);if(Math.abs(p.beta-previous)>(i===0?1e-9:maxStepRad)||p.residual>closureLimitM)throw Error("closure or branch discontinuity");previous=p.beta;return {angle,...p};});
 if(Math.abs(poses.at(-1).beta-poses[0].beta)>1e-8)throw Error("nonperiodic rocker");return poses;
}
// Direction SLERP with zero extra twist; actual GLB quaternion and parent interpolation need separate checks.
function directionSlerp(a,b,t){let c=dot(a,b);if(c<-.999999)throw Error("opposite direction");c=Math.max(-1,Math.min(1,c));if(c>.999999999){const v=lerp(a,b,t);return mul(v,1/norm(v));}const th=Math.acos(c);return add(mul(a,Math.sin((1-t)*th)/Math.sin(th)),mul(b,Math.sin(t*th)/Math.sin(th)));}
function sampledExportResidual(poses,{P,u,r,L,lowerSeatAt,substeps=4}){
 if(!Number.isInteger(substeps)||substeps<2||typeof lowerSeatAt!=="function")throw Error("invalid sampling");
 let maxLower=0,maxUpper=0,maxLength=0,samples=0;
 for(let i=1;i<poses.length;i++){const a=poses[i-1],b=poses[i];for(let k=1;k<substeps;k++){
 const t=k/substeps,angle=a.angle+(b.angle-a.angle)*t,center=lerp(a.center,b.center,t),dir=directionSlerp(a.direction,b.direction,t),low=sub(center,mul(dir,L/2)),high=add(center,mul(dir,L/2));
 const actualLow=lowerSeatAt(angle),actualHigh=add(P,rotate(r,u,a.beta+(b.beta-a.beta)*t));if(!vec(actualLow))throw Error("invalid interpolated lower seat");
 maxLower=Math.max(maxLower,norm(sub(low,actualLow)));maxUpper=Math.max(maxUpper,norm(sub(high,actualHigh)));maxLength=Math.max(maxLength,Math.abs(norm(sub(high,low))-L));samples++;
 }}return {maxLower,maxUpper,maxLength,samples};
}
function selfTest(){
 const P=[0,.5,0],u=[1,0,0],r=[.015,0,.045],L=.4,phase=[0,240,480,120,600,360],metrics=[];
 for(const step of [10,5,2,1,.5]){let lower=0,upper=0,length=0,samples=0,keys=0;
 for(let c=0;c<6;c++)for(let v=0;v<2;v++){
 const phi=phase[c]+v*100,f=x=>.006*Math.max(0,Math.cos((x+phi)*Math.PI/360))**2,bindLift=f(0),lowerSeatAt=x=>[.015,.1+f(x)-bindLift,.045];
 const angles=Array.from({length:720/step+1},(_,i)=>i*step),poses=bake({P,u,r,L,angles,seats:angles.map(lowerSeatAt)}),q=sampledExportResidual(poses,{P,u,r,L,lowerSeatAt});
 lower=Math.max(lower,q.maxLower);upper=Math.max(upper,q.maxUpper);length=Math.max(length,q.maxLength);samples+=q.samples;keys+=poses.length;
 }metrics.push({step,keys,samples,maxLower_mm:lower*1000,maxUpper_mm:upper*1000,maxLength_mm:length*1000});}
 const negative=[],args={P,u,r,L,angles:[0,360,720],seats:[[.015,.1,.045],[.015,.103,.045],[.015,.1,.045]]};
 for(const [name,patch] of [["nonperiodic",{seats:[[.015,.1,.045],[.015,.103,.045],[.015,.101,.045]]}],["wrong bind length",{L:.401}],["wrong clock",{angles:[0,720,360]}],["unreachable",{seats:[[.015,.1,.045],[.015,-1,.045],[.015,.1,.045]]}],["invalid axis",{u:[2,0,0]}],["branch step",{maxStepRad:1e-6}],["missing seats",{seats:undefined}]]){
 try{bake({...args,...patch});negative.push({name,rejected:false});}catch(e){negative.push({name,rejected:true,reason:e.message});}}
 if(!negative.every(x=>x.rejected)||metrics.some((m,i)=>m.maxLength_mm>1e-9||(i>0&&m.maxLower_mm>=metrics[i-1].maxLower_mm)))throw Error("synthetic regression");
 return {metrics,negative};
}
export {solvePose,bake,sampledExportResidual,selfTest};
