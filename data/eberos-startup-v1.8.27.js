'use strict';

/* Eberos v1.8.27: ein einziger sichtbarer Abschluss nach allen Fachmodulen. */
(()=>{
  const VERSION='1.8.53',REVISION='themenfiguren-1';
  const badge=document.querySelector('.brand small');if(badge)badge.textContent='v'+VERSION;
  Object.assign(window.Eberos,{version:VERSION,revision:REVISION});
  const drawCards=renderCards,drawAll=renderAll;
  renderCards=function(){return duringRender(drawCards,this,arguments)};
  let dismissedRuleLabel='',pointerX=null,pointerY=null;
  document.addEventListener('pointermove',event=>{
    if(event.clientX!==pointerX||event.clientY!==pointerY)dismissedRuleLabel='';
    pointerX=event.clientX;pointerY=event.clientY;
  },{capture:true,passive:true});
  for(const name of ['keydown','pointerdown'])document.addEventListener(name,()=>{dismissedRuleLabel=''},true);
  const ruleLabel=button=>(button?.getAttribute('aria-label')||'').replace(/ Beschreibung (öffnen|schließen)$/,'');
  const showInfo=showRuleInfoR5;
  showRuleInfoR5=function(button,...args){
    if(dismissedRuleLabel&&ruleLabel(button)===dismissedRuleLabel)return;
    return showInfo.call(this,button,...args);
  };
  renderAll=function(){
    const previousInfo=infoAnchorR5;
    try {return duringRender(drawAll,this,arguments)}
    finally {
      if(previousInfo&&!previousInfo.isConnected){
        dismissedRuleLabel=ruleLabel(previousInfo);
        hideRuleInfoR5(true);
      }
    }
  };
  Object.assign(window.Eberos,{attributeDefinitionRevision:ATTRIBUTE_DEFINITION_REVISION_R1});
  renderAll();save();
  const startupMetrics=Object.freeze({version:VERSION,revision:REVISION,renderCount:Number(globalThis.__EBEROS_STARTUP_RENDER_COUNT__||0),readyMs:Math.round(performance.now())});
  document.documentElement.dataset.eberosReady=VERSION;
  Object.assign(window.Eberos,{startupMetrics});
  window.dispatchEvent(new CustomEvent('eberos:ready',{detail:startupMetrics}));
})();
