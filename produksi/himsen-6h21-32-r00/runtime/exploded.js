// Original educational spread; not a service order or actual extraction clearance.
(function(root){
 'use strict';
 const offsets=[
  [/^rocker-cover$/, [0,.91,0]],
  [/^head-section$/, [0,.60,0]],
  [/^valve-disc-/, [0,.35,-.30]],
  [/^valve-/, [0,.35,-.30]],
  [/^(liner|upper-flange|lower-flange)-/, [0,.16,-.21]],
  [/^(piston|compression-ring|wrist-pin)(?:-|$)/, [0,0,.28]],
  [/^connecting-rod$/, [0,-.05,.49]],
  [/^crank-(?:pin|web)$/, [0,-.025,.06]],
 ];
 function offset(name){const id=/^C0[1-6]-(.+)$/.exec(name);return id?offsets.find(([re])=>re.test(id[1]))?.[1]||[0,0,0]:[0,0,0];}
 function amount(value){return typeof value==='number'&&Number.isFinite(value)?Math.min(1,Math.max(0,value)):0;}
 root.HimsenExploded={offset,amount};
})(globalThis);
