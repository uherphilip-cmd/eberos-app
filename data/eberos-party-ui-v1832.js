/* Additive local Reisegruppe/Lager workspace. Existing figures are never overwritten. */
(function(){
 'use strict';
 const api=globalThis.EberosTravelParty;
 if(!api)throw Error('Gruppenregeln fehlen.');
 state.travelV1=api.ensure(state.travelV1);
 const beforeMigrate=migrateState;
 migrateState=function(data){const travel=structuredClone(data.travelV1||api.create()),out=beforeMigrate(data);out.travelV1=api.ensure(travel);for(const c of out.characters||[])for(const o of [c,...(c.auxiliaryTabs||[])])api.normalizeGatherer(o);return out};
 const beforeAttributes=effectiveAttributes,beforeCounters=effectiveCounters;
 effectiveAttributes=function(o){const out=beforeAttributes(o);for(const [k,v]of Object.entries(o.campBonusV1?.attributes||{}))out[k]=Math.min(25,(+out[k]||0)+v);return out};
 effectiveCounters=function(o){const out=beforeCounters(o);for(const k of Object.keys(o.campBonusV1?.counterMax||{}))out[k]=Math.min(25,(+out[k]||0)+1);return out};
 const priorSet=setCounterCurrentR8;
 setCounterCurrentR8=function(o,id,value){if(!o.campBonusV1?.counterMax?.[id])return priorSet(o,id,value);ensureOwnerV175(o);const limit=Math.max(0,effectiveCounters(o)[id]-reserved(o,id)-(id==='L'?blockedLifeV177(o).points:0));o.counters[id].current=Math.max(0,Math.min(limit,Number.isFinite(+value)?+value:0));return o.counters[id].current};
 const allOwners=()=>state.characters.flatMap(c=>[c,...(c.auxiliaryTabs||[])]);
 for(const o of allOwners())api.normalizeGatherer(o);
 const reserved=(o,k)=>typeof boundResourceTotalsV1721R2==='function'?(boundResourceTotalsV1721R2(o).get(k)||0):0;
 const personalLimit=(o,k)=>Math.max(0,beforeCounters(o)[k]-reserved(o,k)-(k==='L'?blockedLifeV177(o).points:0));
 function regenerate(o,camp){
  ensureOwnerV1710(o);const initial={};for(const [id]of COUNTERS)initial[id]=counterRegenResultV1710(o,id,Math.max(0,+o.counters[id].current||0));
  const plan=planEffectAdvanceV1710(o,camp?'camp-rest':'rest',{initialValues:initial});for(const [id]of COUNTERS)o.counters[id].current=initial[id];applyEffectPlanV1710(o,plan);for(const [id]of COUNTERS)o.counters[id].current=Math.min(o.counters[id].current,personalLimit(o,id));advanceCombatClockV178(o,'rest');
 }
 function saveTravel(){save();if(dialog.open)render()}
 const previousRest=refillOwnerV179;
 refillOwnerV179=function(o,camp=false,options={}){
  const bonus=structuredClone(o.campBonusV1),currents=Object.fromEntries(COUNTERS.map(([id])=>[id,o.counters[id]?.current]));
  api.expire(o,personalLimit);const done=previousRest(o,camp,{...options,persist:false,render:false,notify:false});
  if(!done){if(bonus)o.campBonusV1=bonus;for(const [id,value]of Object.entries(currents))if(o.counters[id])o.counters[id].current=value;return false}
  o.counters.GL.current=currents.GL;o.completedRestCountV1=(o.completedRestCountV1||0)+1;api.awardGathering(state.travelV1,o);if(options.persist!==false)saveOwnerV173(o,options.render!==false);if(options.notify!==false)showToastV179((camp?EberosRast.names.normal:EberosRast.names.supplied)+' abgeschlossen.');return true;
 };
 Object.defineProperty(refillOwnerV179,'busy',{configurable:true,get:()=>previousRest.busy,set:v=>{previousRest.busy=v}});
 globalThis.Eberos.refillOwner=refillOwnerV179;
 function camp(){const travel=state.travelV1,p=api.party(travel),result=api.camp(travel,p,allOwners(),{regenerate:o=>regenerate(o,true),limit:personalLimit});saveTravel();renderAll();message.textContent=`Lagerrast abgeschlossen · ${result.recipients} Personen. ${result.consumption.rations} Rationen und ${result.consumption.fodder} Futtereinheiten gebucht.`;return result}
 function stash(p){let owner=allOwners().find(o=>o.id===p.stashOwnerId);if(!owner){owner=newAuxEntry('possession',p.name+' · Vorrat');owner.accounting={mode:'free',active:false};owner.equipment=[];ch().auxiliaryTabs.push(owner);p.stashOwnerId=owner.id}return owner}
 const dialog=document.createElement('dialog');dialog.id='travel-party-v1832';dialog.setAttribute('aria-label','Reisegruppe und Lager');
 const style=document.createElement('style');style.textContent='#travel-party-v1832{width:min(1100px,96vw);max-height:92vh;overflow:auto;background:var(--panel-bg);color:var(--text);border:2px solid var(--border);border-radius:12px;padding:1.1rem}#travel-party-v1832::backdrop{background:#000a}.travel-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:.8rem}.travel-section{padding:.8rem;border:1px solid var(--border);border-radius:8px;margin:.8rem 0}.travel-member{display:flex;gap:.5rem;align-items:center;padding:.35rem}.travel-member input{width:auto}.travel-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:end}.travel-row label{display:flex;flex-direction:column;gap:.2rem}.travel-row input,.travel-row select{max-width:100%}.travel-status{white-space:pre-line}';document.head.append(style);document.body.append(dialog);
 const message=document.createElement('p');message.setAttribute('role','status');message.className='travel-status';
 function node(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
 function action(text,fn){const b=node('button',text);b.type='button';b.onclick=()=>{try{fn()}catch(e){message.textContent=e.message}};return b}
 function input(label,value,fn,type='text'){const wrap=node('label',label),e=node('input');e.type=type;e.value=value??'';e.setAttribute('aria-label',label);if(type==='number'){e.min='0';e.step='1'}e.onchange=()=>{try{fn(e.value);fn.length?saveTravel():save()}catch(err){message.textContent=err.message}};wrap.append(e);return wrap}
 function check(label){const wrap=node('label'),e=node('input');e.type='checkbox';wrap.append(e,document.createTextNode(label));return{wrap,e}}
 function select(label,values,fn){const wrap=node('label',label),e=node('select');for(const [id,text]of values){const o=node('option',text);o.value=id;e.append(o)}e.setAttribute('aria-label',label);e.onchange=()=>{try{fn(e.value)}catch(err){message.textContent=err.message}};wrap.append(e);return{wrap,e}}
 function section(title){const e=node('section');e.className='travel-section';e.append(node('h3',title));dialog.append(e);return e}
// Included in the Reisegruppe dialog with its existing DOM and persistence helpers.
function renderMercenaryCatalog(section, catalog, travel, party) {
  const records = catalog.records;
  const label = row => {
    const sold = row.builder.monthlySold;
    return row.cardNumber + ' · ' + row.name + ' · ' +
      (sold.display || (sold.totalCopper / 100).toLocaleString('de') + ' S / Monat');
  };
  const filter = node('input');
  filter.type = 'search';
  filter.setAttribute('aria-label', 'Söldner nach Name oder Kartencode suchen');
  filter.placeholder = 'Name oder Kartencode';
  const chosen = select('Figur auswählen', [], showProfile);
  const profile = node('div');
  const hire = action('Als neue Begleitfigur aufnehmen', () => {
    const r = records.find(row => row.id === chosen.e.value);
    if (!r) return;
    const blank = newAuxEntry('npc', r.name);
    const owner = Object.assign(blank, structuredClone(r.builder.npcSheet), {
      id: blank.id, layout: blank.layout,
      accounting: {mode:'free', costSource:'manual', manualCost:0, active:false, reason:'Söldner: Monatssold statt Spieler-CBP'}
    });
    for (const ref of r.builder.catalogLoadout?.items || []) {
      const item = (globalThis.EBEROS_ITEM_DB?.items || []).find(row => row.id === ref.catalogId);
      if (item) owner.equipment.push({...structuredClone(item), id:uid(), instanceId:uid(), quantity:ref.quantity || 1, active:true});
    }
    ch().auxiliaryTabs.push(owner);
    api.assign(travel, owner.id, party.id);
    for (const service of owner.travelServicesV1 || []) {
      party.transport.push({...structuredClone(service), id:uid(), providerId:owner.id});
    }
    saveTravel();
    renderAll();
    message.textContent = owner.name + ' als neue Begleitfigur aufgenommen.';
  });
  function showProfile() {
    const r = records.find(row => row.id === chosen.e.value);
    profile.replaceChildren();
    hire.disabled = !r;
    if (!r) { profile.textContent = 'Keine passende Figur gefunden.'; return; }
    const portrait = node('img');
    portrait.src = r.art.portrait;
    portrait.alt = r.name;
    portrait.width = 96;
    const card = node('a', 'Söldnerkarte öffnen');
    card.href = r.art.cardFront;
    card.target = '_blank';
    card.rel = 'noopener';
    const badge=mercenaryProfessionBadge(r);
    profile.append(portrait, node('p', r.legacyType + ' · ' + label(r)));
    if(badge)profile.append(badge, document.createTextNode(' · '));
    profile.append(card);
  }
  function findRecords() {
    const normalize = value => value.toLocaleLowerCase('de').replace(/[-\s]/g, '');
    const query = normalize(filter.value);
    const matches = records.filter(r => [r.name, r.cardNumber, ...r.previousCodes].some(v => normalize(v).includes(query)));
    const previous = chosen.e.value;
    chosen.e.replaceChildren(...matches.map(r => new Option(label(r), r.id)));
    if (matches.some(r => r.id === previous)) chosen.e.value = previous;
    showProfile();
  }
  filter.addEventListener('input', findRecords);
  section.append(filter, chosen.wrap, profile, hire);
  findRecords();
}
 function render(){
  dialog.replaceChildren();const travel=state.travelV1,p=api.party(travel),owners=allOwners(),n=api.needs(travel,p,owners);
  dialog.append(action('Schließen',()=>dialog.close()),node('h2','Reisegruppe & Lager'),message);
  const top=section('Spielkalender und Versorgung');const row=node('div');row.className='travel-row';row.append(input('Spieltag',travel.day,v=>travel.day=Math.max(1,Math.floor(+v)||1),'number'),input('Gruppenname',p.name,v=>p.name=v),input('Rationen im Gruppenvorrat',p.stock.rations,v=>p.stock.rations=Math.max(0,Math.floor(+v)||0),'number'),input('Futtereinheiten im Vorrat',p.stock.fodder,v=>p.stock.fodder=Math.max(0,Math.floor(+v)||0),'number'));top.append(row);
  const groupMembers=api.members(p,owners),loads=groupMembers.map(o=>loadSummaryV174(o)),stashOwner=owners.find(o=>o.id===p.stashOwnerId),stashLoad=stashOwner?loadSummaryV174(stashOwner):null;
  const totalWeight=loads.reduce((a,l)=>a+l.total,0)+(stashLoad?.total||0)+p.stock.rations*RATION_WEIGHT_KG;
  const unknownLoads=loads.reduce((a,l)=>a+l.unknownWeight,0)+(stashLoad?.unknownWeight||0);
  const transportCapacity=(p.transport||[]).reduce((a,t)=>a+(t.capacityKg==null?0:+t.capacityKg),0);
  top.append(node('p',`${n.people} Personen · ${n.animals} Tiere · Bedarf/Tag: ${n.rations} Rationen, ${n.unknownFodder?'Futter offen':n.fodder+' Futtereinheiten'}.\nVorrat: ${n.rations?Math.floor(p.stock.rations/n.rations):'–'} Tage Nahrung; ${n.fodder?Math.floor(p.stock.fodder/n.fodder):'–'} Tage Futter. Heute noch offen: ${n.rationsDue} Rationen / ${n.fodderDue} Futtereinheiten.`));
  top.append(node('p',`Bekannte Last: ${Math.round(totalWeight*100)/100} kg · persönliche Tragkraft gesamt ${loads.reduce((a,l)=>a+(l.capacity||0),0)} kg · Transport ${transportCapacity} kg bestätigt. ${unknownLoads} ungewogene Gegenstände; Futtergewicht und offene Fahrzeuglasten kommen hinzu. Sold enthält keine Verpflegung.`));
  top.append(action('Heutige Tagesversorgung buchen',()=>{const r=api.settle(travel,p,owners);saveTravel();message.textContent=`Heute gebucht: ${r.rations} Rationen, ${r.fodder} Futtereinheiten.`})); 
  top.append(EberosRast.controls({available:id=>groupMembers.length>0&&(id!=='short'||groupMembers.some(EberosRast.eligible)),perform:id=>{
    try{
      if(id==='normal'){camp();return}
      if(id==='short'){const participants=groupMembers.filter(EberosRast.eligible);for(const member of participants)EberosRast.shortRest(member);message.textContent='Kurze Rast für '+participants.length+' Figuren abgeschlossen.'}
      else {for(const member of groupMembers)api.normalRest(member,{travel,regenerate:o=>regenerate(o,false),limit:personalLimit});message.textContent='Versorgte Lange Rast abgeschlossen. Die Versorgung wurde gestellt.'}
      saveTravel();renderAll();
    }catch(error){message.textContent=error.message}
  }}));
  const sold=groupMembers.reduce((sum,o)=>sum+(o.extensions?.zwischenfurtNpcV1?.monthlySold?.totalCopper||0),0)+(p.animals||[]).filter(a=>a.hiredHorse).length*600;top.append(node('p',`Monatssold der eingetragenen Söldner einschließlich Mietpferden: ${Math.floor(sold/10000)} G, ${Math.floor(sold/100)%100} S. Verpflegung kommt hinzu.`));
  top.append(node('p','Lagerboni: Arbeitsregel. Nur gekaufte Hauptfertigkeit ab Stufe 10; alle anwesenden Gruppenmitglieder nehmen teil. Gleiche Quelle/Zielart gibt höchstens +1. Der nächste normale Rastabschluss und die nächste Lagerrast beenden alte Boni vor der Regeneration.'));
  const classes=node('div');classes.className='travel-row';for(const [cl,choices]of Object.entries(api.TRAINING)){const names={warrior:'Krieger',ranger:'Waldläufer',thief:'Dieb',mage:'Magier'},s=select(names[cl]+' · gemeinsame Wahl',choices.map(x=>[x,x+' +1']),v=>{p.trainingChoices[cl]=v;saveTravel()});s.e.value=p.trainingChoices[cl]||choices[0];classes.append(s.wrap)}top.append(classes);
  const roster=section('Wer reist tatsächlich mit?');const grid=node('div');grid.className='travel-grid';
  for(const o of owners.filter(o=>o.type!=='possession')){const c=check(o.name||'Unbenannt');c.wrap.className='travel-member';c.e.checked=p.memberIds.includes(o.id);c.e.setAttribute('aria-label',(o.name||'Figur')+' reist mit');c.e.onchange=()=>{api.assign(travel,o.id,c.e.checked?p.id:null);saveTravel()};grid.append(c.wrap)}roster.append(grid);
  const personal=select('Persönliche Rationen in Gruppenvorrat',groupMembers.map(o=>[o.id,`${o.name} (${o.rationTracker?.current||0})`]),()=>{});roster.append(personal.wrap,action('Eine Ration übertragen',()=>{const o=owners.find(o=>o.id===personal.e.value);if(!o)throw Error('Figur wählen.');api.transferRations(p,o,1);saveTravel()}));
  const add=section('Söldner aus dem aktualisierten Katalog');const catalog=globalThis.EBEROS_ZWISCHENFURT_NPC_SET_V1;
  if(catalog)renderMercenaryCatalog(add,catalog,travel,p);else add.append(node('p','Katalog nicht geladen.'));
  const transport=section('Tiere, Tross und Fahrzeuge');transport.append(node('p','Tiere mit eigenem Namen/Kennzeichen und täglichem Futterbedarf eintragen. Unbekannte Lasten und Zugtierzahl bleiben offen, bis sie am Spieltisch festgelegt sind.'));
  transport.append(action('Tier hinzufügen',()=>{p.animals.push({id:uid(),name:'Tier',fodderPerDay:null});saveTravel()}));
  for(const a of p.animals){const r=node('div');r.className='travel-row';const link=select('Tierfigur '+a.id.slice(-4),[['','Eigenes Tross-Tier'],...owners.filter(o=>o.type!=='possession').map(o=>[o.id,o.name])],v=>{a.ownerId=v||null;saveTravel()});link.e.value=a.ownerId||'';r.append(link.wrap);const draft=select('Zugtier für '+a.id.slice(-4),[['','Kein Zugtier'],...(p.transport||[]).filter(t=>t.kind==='ox-cart').map(t=>[t.id,t.name])],v=>{a.draftForId=v||null;saveTravel()});draft.e.value=a.draftForId||'';r.append(draft.wrap);const hired=check('Mietpferd (+6 S/Monat)');hired.e.checked=!!a.hiredHorse;hired.e.onchange=()=>{a.hiredHorse=hired.e.checked;saveTravel()};r.append(hired.wrap);r.append(input('Tiername '+a.id.slice(-4),a.name,v=>a.name=v),input('Futter/Tag '+a.id.slice(-4),a.fodderPerDay,v=>a.fodderPerDay=v===''?null:Math.max(0,Math.floor(+v)||0),'number'),action('Tier entfernen',()=>{p.animals=p.animals.filter(x=>x!==a);saveTravel()}));transport.append(r)}
  for(const t of p.transport){const r=node('div');r.className='travel-row';if(t.kind==='ox-cart')r.append(input('Benötigte Zugtiere '+t.id.slice(-4),t.animalCount,v=>t.animalCount=v===''?null:Math.max(1,Math.floor(+v)||1),'number'));r.append(input('Fahrzeug '+t.id.slice(-4),t.name,v=>t.name=v),input('Bestätigte Traglast kg '+t.id.slice(-4),t.capacityKg,v=>t.capacityKg=v===''?null:Math.max(0,+v||0),'number'),node('span',t.kind==='ferry'?'10–15 Personen; passende Bootsdaten bestätigen.':t.animalCountStatus||''),action('Fahrzeug aus Gruppe entfernen',()=>{p.transport=p.transport.filter(x=>x!==t);saveTravel()}));transport.append(r)}
  const work=section('Arbeit und Gruppenleistungen');work.append(node('p','Jede abgeschlossene Rast gibt den Sammlern ein Rohstofflos, Dahr zwei – auch bei mehreren Rasten am selben Tag. Kein zusätzlicher Arbeitstag erforderlich. Karte vom gewöhnlichen regionalen Stapel ziehen und Code einlösen. Seltene und besondere Lose sind ausgeschlossen.'));
  const workers=groupMembers.filter(o=>o.campSupportV1?.kind==='gather'),worker=select('Sammler',workers.map(o=>[o.id,`${o.name} · ${api.gatherBalance(travel,o)} offene Lose`]),()=>{}),region=input('Region des physischen Stapels','',()=>{}),code=input('Gezogener Rohstoffcode','',()=>{}),ordinary=check('Gewöhnlicher regional passender Stapel');work.append(worker.wrap,region,code,ordinary.wrap);
  work.append(action('Gezogenes Los einmal in Gruppenvorrat einlösen',()=>{const o=owners.find(o=>o.id===worker.e.value);if(!o)throw Error('Sammler wählen.');const raw=globalThis.EberosRawMaterials,m=raw.lookup(code.querySelector('input').value);if(!m)throw Error('Unbekannter Code.');if(!['häufig','gewöhnlich'].includes(m.rarity)||['Kreaturenstoffe','Sonderstoffe'].includes(m.category))throw Error('Dieser Rohstoff gehört nicht in den gewöhnlichen Sammelstapel.');const reg=region.querySelector('input').value;const result=api.gather(travel,p,o,{region:reg,code:raw.normalizeCode(code.querySelector('input').value),ordinary:ordinary.e.checked,claim:c=>{const out=raw.claim(stash(p),c,{data:state,persist:false});if(!out.ok)throw Error(out.message);return{ordinary:true,region:reg,item:{instanceId:out.item.instanceId,code:c}}}});saveTravel();message.textContent='Das Rohstofflos aus der Rast liegt einmal im Gruppeninventar.'}));
  const gerlund=groupMembers.find(o=>o.campSupportV1?.service==='barricades');if(gerlund){const location=input('Barrikaden · Standort','',()=>{}),count=input('Barrikaden · Anzahl',1,()=>{},'number'),paid=check('Baumaterial verbraucht, Werkzeug vorhanden, Bauzeit geleistet');work.append(location,count,paid.wrap,action('Barrikaden festhalten',()=>{const made=api.barricades(travel,p,gerlund,{count:+count.querySelector('input').value,location:location.querySelector('input').value,worked:paid.e.checked,materialsConfirmed:paid.e.checked});p.barricades||=[];p.barricades.push(...made);saveTravel();message.textContent=`${made.length} Barrikaden erfasst.`}));for(const b of p.barricades||[])work.append(node('p',`${b.location}: 2 × 2 m · ${b.structure} Struktur`))}
  const cook=groupMembers.find(o=>o.campSupportV1?.additionalService?.kind==='cooking');if(cook){const stock=stashOwner?.equipment?.filter(i=>globalThis.EberosRawMaterials.isLot(i))||[],ingredient=select('Kochzutat aus Gruppenvorrat',stock.map(i=>[i.instanceId,i.name]),()=>{}),yieldInput=input('Bestätigter Kochertrag (Rationen)',1,()=>{},'number'),edible=check('Zutat essbar; Menge reicht für den Ertrag; Kochzeit geleistet');work.append(ingredient.wrap,yieldInput,edible.wrap,action('Los verkochen und Rationen buchen',()=>{const item=stock.find(i=>i.instanceId===ingredient.e.value);if(!item)throw Error('Ein vorhandenes Zutatenlos wählen.');const result=api.cook(travel,p,cook,{ingredients:[{instanceId:item.instanceId,quantity:1,edible:edible.e.checked}],rations:+yieldInput.querySelector('input').value,worked:edible.e.checked,consume:()=>globalThis.EberosRawMaterials.consume(stash(p),item.instanceId,'alchemy',{data:state,persist:false,project:'Versorgung: Kochen'}).ok});saveTravel();message.textContent=`${result.rations} Rationen gekocht, ${result.bonus} zusätzliche Ration.`}))}
  for(const o of groupMembers.filter(o=>o.campSupportV1?.kind==='service'))work.append(node('p',`${o.name}: ${o.campSupportV1.cardText.replaceAll('\n',' · ')}`));
 }
 function open(){render();if(!dialog.open)dialog.showModal()}
 const button=action('Reisegruppe & Lager',open);button.id='open-travel-party-v1832';(document.querySelector('.topbar')||document.body).append(button);
 globalThis.Eberos.party={open,camp,allOwners,personalLimit,regenerate,save:saveTravel,api};
})();
