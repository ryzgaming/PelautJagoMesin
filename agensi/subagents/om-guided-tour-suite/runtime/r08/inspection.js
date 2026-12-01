  // R08: keep section planes on exterior enclosures, not their internal descendants.
  const bowlEnvelopes=new Set(['bowl_body','bowl_hood']);
  const bowlOccluders=new Set(['bowl_body','bowl_hood','large_lockring','small_lockring']);
  function isInspectionShell(p){return !!p&&(p.cover===true||(data.id==='alfa-laval-mab206s'&&bowlEnvelopes.has(p.node)));}
  function isInspectionOccluder(p){return isInspectionShell(p)||(data.id==='alfa-laval-mab206s'&&bowlOccluders.has(p?.node));}
  function inspectionGhost(p){return data.id==='alfa-laval-mab206s'&&bowlOccluders.has(p?.node)?.055:cutState.enabled?.18:.105;}
  const r08Recipe=R08_FOCUS[data.id];
  let tourManualFocus=null;
  function activeView(){return tourActive&&tourStep?r08Recipe[engine.stepIndex]:null;}
  function focusRecipeIds(){return tourManualFocus?[tourManualFocus]:(activeView()?.focus||[]);}
  function tourShowsEntry(entry){if(!tourActive||!tourStep)return true;
    if(tourManualFocus)return entry.ancestry.some(p=>p.node===tourManualFocus);
    const v=activeView();return !v||entry.ancestry.some(p=>v.focus.includes(p.node)||v.context.includes(p.node));}
  function showTourFlows(){return !tourActive||(!tourManualFocus&&activeView()?.flow!==false);}
