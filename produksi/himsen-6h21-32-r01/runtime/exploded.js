// Original educational spread; not a service order or actual extraction clearance.
(function(root){
 'use strict';
 const offsets=[
  [/^sealing-ring$/, [0,.76,0]],
  [/^flame-ring$/, [0,.59,0]],
  [/^o-ring-192$/, [0,.50,0]],
  [/^o-ring-193$/, [0,.20,.12]],
  [/^cooling-water-jacket$/, [0,.26,-.25]],
  [/^cylinder-liner$/, [0,.03,-.22]],
  [/^rocker-cover$/, [0,.91,0]],
  [/^head-section$/, [0,.60,0]],
  [/^valve-disc-/, [0,.35,-.30]],
  [/^valve-/, [0,.35,-.30]],
  [/^(liner|upper-flange|lower-flange)-/, [0,.16,-.21]],
  [/^(piston|compression-ring|wrist-pin)(?:-|$)/, [0,0,.28]],
  [/^connecting-rod$/, [0,-.05,.49]],
  [/^crank-(?:pin|web)$/, [0,-.025,.06]],
 ];
 function offset(name,position){
  // LT exploded-study groups: remove covers, show stack, withdraw charge-air core.
  // The fixed feed block and cooler seats stay in place. Offsets are not service clearances.
  if(/^LT-(?:CAC-water-tube|CAC-finned-strip)/.test(name))return [-.48,.12,0];
  if(/^LT-(?:A84000-110|CAC-mist-guide)/.test(name))return [-.10,.09,.26];
  if(/^LT-(?:A71000-|A74000-|feed-block-(?:inlet|outlet)-flange|(?:inlet|outlet)-flange-bolt)/.test(name))return [-.27,0,0];
  if(/^LT-LOC-end-pressure-plate/.test(name))return [position?.x<.45?-.27:.27,0,.43];
  const plate=/^LT-LOC-(?:plate|gasket)-(\d\d)(?:-|$)/.exec(name);
  if(plate)return [(Number(plate[1])-6.5)*.017,-.045,.46];
  if(/^LT-LOC-(?:nut|tiebar|cut-guard)/.test(name))return [0,-.18,.31];
  const id=/^C0[1-6]-(.+)$/.exec(name);
  return id?offsets.find(([re])=>re.test(id[1]))?.[1]||[0,0,0]:[0,0,0];
 }
 function amount(value){return typeof value==='number'&&Number.isFinite(value)?Math.min(1,Math.max(0,value)):0;}
 root.HimsenExploded={offset,amount};
})(globalThis);
