'use strict';
/* Shared controls for the owner sheet, Spiel-Charakter and Reisegruppe. */
window.EberosRast=(()=>{
  const names={supplied:'Versorgte Lange Rast',normal:'Normale Lange Rast',short:'Kurze Rast'};
  const help={
    supplied:'Die Versorgung wird gestellt. Du verbrauchst keine eigene Ration. Deine Counter erholen sich nach den Regeln für die lange Rast. Glück behält seinen Stand. Danach ist wieder eine kurze Rast möglich.',
    normal:'Du verbrauchst eine Ration für diese lange Rast. Bei einer gemeinsamen Rast stammt je eine Ration pro teilnehmender Figur aus dem Gruppenvorrat. Deine Counter erholen sich nach den Regeln für die lange Rast. Glück behält seinen Stand. Danach ist wieder eine kurze Rast möglich.',
    short:'Nach mindestens 30 Minuten erhältst du je 2 Punkte Leben, Ausdauer, Fokus, Mana, Glaube, Finsternis und Herrschaft bis zur wirksamen Obergrenze. Glück behält seinen Stand. Du verbrauchst keine Ration. Eine kurze Rast ist einmal zwischen zwei langen Rasten möglich.'
  };
  const eligible=o=>!!o&&o.type!=='possession'&&o.lastShortRestV1847!==(o.completedRestCountV1||0);
  function ceiling(o,id){
    const base=effectiveCounters(o)[id],bound=boundResourceTotalsV1721R2(o).get(id)||0;
    // Rune reservations are part of current mana. manaStateV1717 subtracts
    // them when calculating the spendable balance.
    return Math.max(0,base-bound-(id==='L'?blockedLifeV177(o).points:0));
  }
  function shortRest(o){
    if(!eligible(o))return false;
    for(const [id] of COUNTERS){
      if(id==='GL')continue;
      const c=o.counters[id];c.current=Math.max(c.current,Math.min(ceiling(o,id),c.current+2));
    }
    o.lastShortRestV1847=o.completedRestCountV1||0;
    return true;
  }
  function luckButton(owner){
    const b=el('button',{type:'button',class:'rest-luck',title:'Beim Glücksereignis den eigenen Glücksvorrat auffüllen','aria-label':'Eigenes Glück auffüllen'},[
      el('img',{src:'./assets/symbole/counter-luck-eberos-v2.png',alt:'',width:32,height:32}),'Glück auffüllen'
    ]);
    b.onclick=()=>{const max=ceiling(owner,'GL');if(owner.counters.GL.current!==max){owner.counters.GL.current=max;saveOwnerV173(owner,true)}showToastV179('Glück: '+max+' / '+effectiveCounters(owner).GL)};
    return b;
  }
  function controls({perform,available=()=>true}){
    const root=el('div',{class:'rast-auswahl'});
    for(const [id,name] of Object.entries(names)){
      const b=el('button',{type:'button',text:name,'data-rest-kind':id});b.disabled=!available(id);b.onclick=()=>perform(id);
      const info=el('details',{},[el('summary',{text:'Info','aria-label':'Info zur Rast: '+name}),el('p',{text:help[id]})]);
      root.append(el('div',{},[b,info]));
    }
    return root;
  }
  function forOwner(owner){
    return controls({available:id=>id==='short'?eligible(owner):id!=='normal'||owner.rationTracker?.current>=1,perform:id=>{
      if(id==='short'){if(shortRest(owner)){saveOwnerV173(owner,true);showToastV179('Kurze Rast abgeschlossen.')}return}
      refillOwnerV179(owner,id==='normal');
    }});
  }
  document.head.append(el('style',{text:'.rast-auswahl{display:flex;align-items:flex-start;gap:.55rem;flex-wrap:wrap}.rast-auswahl>div{flex:1 1 11rem;min-width:0}.rast-auswahl details{margin:.25rem 0}.rast-auswahl summary{cursor:pointer}.rast-auswahl p{margin:.35rem 0;white-space:normal}.rest-luck{display:inline-flex;align-items:center;gap:.45rem}.rest-luck img{object-fit:contain;flex:none}@media print{.rast-auswahl,.rest-luck{display:none!important}}'}));
  return {names,help,eligible,shortRest,forOwner,controls,luckButton};
})();

