'use strict';
/* Character and play views share the same owner. No play copy is persisted. */
(()=>{
  const button=(label,fn,attrs={})=>el('button',{type:'button',text:label,onclick:fn,...attrs});
  const heading=(name,level=2)=>el('h'+level,{text:name});
  const line=(name,value)=>el('p',{},[el('strong',{text:name+' · '}),String(value??'')]);
  const isPlaying=()=>app.classList.contains('play');
  const currentOwner=()=>ch().auxiliaryTabs?.find(o=>o.id===playOwnerId)||ch();
  const kind=o=>({npc:'NPC',familiar:'Vertrauter',possession:'Besitz'}[o.type]||'Charakter');
  const ownerName=o=>o.type&&o.name&&o.name!==kind(o)?kind(o)+' · '+o.name:o.name||kind(o);
  let playOwnerId=null, printing=false;
  const preference=(o,key)=>'eberos.spiel.'+o.id+'.'+(isPlaying()?'play':'build')+'.'+key;
  function pref(o,key,fallback){try{const s=sessionStorage.getItem(preference(o,key));return s===null?fallback:s==='true'}catch{return fallback}}
  function remember(o,key,v){try{sessionStorage.setItem(preference(o,key),String(v))}catch{}}
  function fold(owner,key,name,defaultOpen,fill){
    const node=el('details',{'data-play-group':key}),summary=el('summary',{text:name});
    let filled=false;
    const populate=()=>{if(!filled){filled=true;fill(node)}};
    node.append(summary);node.open=pref(owner,key,defaultOpen);
    if(node.open)populate();
    node.addEventListener('toggle',()=>{if(!node.isConnected)return;remember(owner,key,node.open);if(node.open)populate()});
    // A search can reveal several nested groups in one event before toggle fires.
    node.reveal=()=>{node.open=true;populate()};
    return node;
  }
  function acquired(owner){
    const ids=new Set(owner.catalogSynergiesV1721R2?.learnedSchoolPowerIds||[]);
    for(const state of Object.values(owner.skills||{}))for(const id of state.learnedTechniqueIds||[])if(HYBRID_BY_ID_V1721R2.has(id))ids.add(id);
    for(const binding of owner.catalogSynergiesV1721R2?.bindings||[])if(binding.active!==false)ids.add(binding.powerId);
    return ids;
  }
  function groupPaths(list,owner,paths){
    const known=acquired(owner),others=[];list.replaceChildren();
    for(const path of paths){
      if(path.powerIds.some(id=>known.has(id)))list.append(renderSynergyPathV1721R2(owner,path));
      else others.push(path);
    }
    if(others.length)list.append(fold(owner,'unused','Ungenutzte Pfade ('+others.length+')',false,node=>{
      for(const path of others)node.append(renderSynergyPathV1721R2(owner,path));
    }));
  }
  // Retain the existing card actions, including specialized power and binding controls.
  const originalCatalog=renderCatalogSynergiesV1721R2;
  renderCatalogSynergiesV1721R2=function(owner){
    if(printing||pref(owner,'catalog',true))return originalCatalog(owner);
    return el('div',{class:'catalog-synergies-v1721r2','data-deferred':''});
  };
  const beforeFate=renderFatePathsV175;
  renderFatePathsV175=function(owner){
    const root=beforeFate(owner);if(printing)return root;
    const catalog=root.querySelector('.catalog-synergies-v1721r2');
    if(catalog){
      const section=fold(owner,'catalog','Synergien',true,()=>{
        if(catalog.hasAttribute('data-deferred')&&catalog.isConnected){const live=originalCatalog(owner);live.querySelector('h3')?.setAttribute('hidden','');catalog.replaceWith(live)}
      });
      catalog.before(section);section.append(catalog);catalog.querySelector('h3')?.setAttribute('hidden','');
    }
    const bar=root.querySelector('.synergy-toolbar-v175'),list=root.querySelector('.synergy-list-v175');
    if(bar&&list){
      const section=fold(owner,'custom-synergies','Mehrfachsynergien',!!owner.fateSynergies?.length,()=>{});
      bar.before(section);let next;for(let n=bar;n;n=next){next=n.nextElementSibling;section.append(n);if(n===list)break}
      bar.querySelector('h3')?.setAttribute('hidden','');
    }
    return root;
  };

  const dialog=el('dialog',{id:'spielDetail','aria-labelledby':'spielDetailTitle'});
  document.body.append(dialog);
  let closeDetails=null;
  function details(owner,id,name,content,trigger,allowNote=true){
    if(closeDetails)closeDetails();
    const parent=trigger.closest('dialog[open]'),host=parent||dialog,previous=parent?[...parent.children].map(n=>[n,n.hidden]):[];
    const scroll=host.scrollTop,outer=document.scrollingElement.scrollTop;
    previous.forEach(([n])=>n.hidden=true);
    const layer=el('section',{class:'spiel-detail-layer'}),title=heading(name);
    title.id='spielDetailTitle';title.tabIndex=-1;
    const close=()=>{if(parent)finish();else dialog.close()};
    const back=button(parent?'Zurück':'Schließen',close,{'data-close-detail':''});
    const body=el('div',{class:'spiel-detail-body'}),foot=el('div',{class:'spiel-detail-foot'});
    // Move the existing action controls and rule nodes into the foreground once.
    if(content.classList?.contains('catalog-synergy-detail-v1721r2'))body.append(...content.childNodes);
    else body.append(content);
    if(allowNote){
      const note=el('textarea',{'aria-label':'Eigene Notiz zur Kraft',rows:2});note.value=owner.playPowerNotes?.[id]||'';
      body.append(el('label',{class:'field'},[el('span',{text:'Eigene Notiz zur Kraft'}),note]));
      foot.append(button('Notiz übernehmen',()=>{const value=note.value.trim();owner.playPowerNotes||={};if(value)owner.playPowerNotes[id]=value;else delete owner.playPowerNotes[id];saveOwnerV173(owner,false);close()}),button('Abbrechen',close));
    }
    layer.append(el('header',{class:'spiel-detail-head'},[title,back]),body,foot);host.append(layer);host.classList.add('spiel-detail-open');
    const viewport=window.visualViewport;
    const resize=()=>host.style.setProperty('--spiel-height',Math.floor((viewport?.height||innerHeight)*.9)+'px');
    resize();viewport?.addEventListener('resize',resize);
    function onKey(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}}
    function finish(){
      closeDetails=null;host.removeEventListener('keydown',onKey,true);dialog.removeEventListener('close',finish);
      viewport?.removeEventListener('resize',resize);host.style.removeProperty('--spiel-height');
      layer.remove();host.classList.remove('spiel-detail-open');previous.forEach(([n,hidden])=>n.hidden=hidden);
      if(parent)host.scrollTop=scroll;
      if(trigger.isConnected){trigger.focus({preventScroll:true});if(!parent)window.scrollTo({top:outer,behavior:'instant'})}
    }
    closeDetails=close;host.addEventListener('keydown',onKey,true);
    if(!parent){dialog.addEventListener('close',finish,{once:true});dialog.showModal()}
    body.scrollTop=0;title.focus({preventScroll:true});
  }
  function powerButton(owner,power){
    const b=button('Details anzeigen',()=>details(owner,power.id,power.displayName,powerInfoContentV176(power,owner),b),{'aria-label':power.displayName+' Details anzeigen'});
    return b;
  }
  function learnedContent(owner,power){
    const row=renderLearnedPowerV176(owner,power.skillId,power.id);
    row.querySelector('.power-actions-v176 button')?.click();
    const body=el('div');body.append(...row.querySelector('.power-inline-detail-v176').childNodes);return body;
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('.power-row-v176 .power-actions-v176 button[aria-expanded]');
    if(!trigger||!trigger.closest('#sheet'))return;
    const id=trigger.closest('.power-row-v176').dataset.learnedPowerIdV1712R2,power=POWER_BY_ID_V176.get(id);
    if(!power)return;e.preventDefault();e.stopImmediatePropagation();
    const owner=activeLayoutOwner();details(owner,id,power.displayName,learnedContent(owner,power),trigger);
  },true);

  function selection(owner){
    const learned=[],favorites=[],powers=[],techniques=[],seen=new Set(),mods=skillModifiers(owner);
    for(const skill of allSkillsV178(owner)){
      const data=owner.skills?.[skill.id];if(!data)continue;
      if(data.level>0||data.fav){
        const row={skill,data,effective:Math.max(0,Math.min(25,(+data.level||0)+(mods[skill.id]||0)))};
        if(data.level>0)learned.push(row);if(data.fav)favorites.push(row);
      }
      for(const id of data.learnedPowerIds||[]){const p=POWER_BY_ID_V176.get(id);if(p&&!seen.has(id)){powers.push(p);seen.add(id)}}
      for(const id of data.learnedTechniqueIds||[]){const t=COMBAT_BY_ID_V178.get(id);if(t&&!seen.has(id)&&!HYBRID_BY_ID_V1721R2.has(id)){techniques.push(t);seen.add(id)}}
    }
    const synergyIds=acquired(owner);
    const paths=SYNERGY_PATHS_V1721R2.filter(path=>path.powerIds.some(id=>synergyIds.has(id)));
    return {learned,favorites,powers,techniques,paths,synergyIds};
  }
  function titleCard(title){const box=el('section',{class:'spiel-card'});box.append(heading(title));return box}
  function showSkills(owner,card,model){
    const controls=el('div',{class:'spiel-actions'}),rows=el('div');
    let fav=pref(owner,'favorites',false);
    const all=button('Gelernt',()=>filter(false)),favOnly=button('Favoriten',()=>filter(true));
    function filter(value){fav=value;remember(owner,'favorites',value);draw()}
    function draw(){
      rows.replaceChildren();all.setAttribute('aria-pressed',String(!fav));favOnly.setAttribute('aria-pressed',String(fav));
      const shown=fav?model.favorites:model.learned;
      for(const entry of shown){
        const {skill,data,effective}=entry;
        const star=button(data.fav?'★':'☆',()=>{
          data.fav=!data.fav;star.textContent=data.fav?'★':'☆';star.setAttribute('aria-pressed',String(data.fav));
          model.favorites=model.favorites.filter(s=>s.skill.id!==skill.id);if(data.fav)model.favorites.push(entry);
          saveOwnerV173(owner,false);if(fav){draw();(rows.querySelector('button')||favOnly).focus({preventScroll:true})}
        },{'aria-label':skill.name+' als Favorit','aria-pressed':String(!!data.fav)});
        const open=button(skill.name,()=>details(owner,skill.id,skill.name,skillSpendInfoV179(owner,skill),open,false));
        rows.append(el('div',{class:'spiel-skill','data-play-id':skill.id},[star,open,el('small',{text:skill.attrs+' · '+skill.use+' · Kauf '+data.level+' · Wirksam '+effective})]));
      }
      if(!shown.length)rows.append(el('p',{text:fav?'Keine Favoriten markiert.':'Keine Fähigkeiten gekauft.'}));
    }
    controls.append(all,favOnly);card.append(controls,rows);draw();
    card.showSkill=id=>{if(!model.learned.some(s=>s.skill.id===id)&&!model.favorites.some(s=>s.skill.id===id))return null;if(!rows.querySelector('[data-play-id="'+CSS.escape(id)+'"]'))filter(!fav);return rows.querySelector('[data-play-id="'+CSS.escape(id)+'"]')};
  }
  function openRow(id,name,make,owner){
    const b=button(name,()=>details(owner,id,name,make(),b));return el('div',{'data-play-id':id,class:'spiel-entry'},[b]);
  }
  function synergyContent(owner,path,power){
    const content=synergyPlayerInfoContentV1721R2(owner,path,power);
    if(path.type==='Schule'&&schoolPowerStatusV1721R2(owner,power)==='learned')content.append(synergySchoolActionV1721R2(owner,path,power));
    if(path.type==='Kampf'){const entry=HYBRID_BY_ID_V1721R2.get(power.id);if(entry&&powerStatusV1721R2(owner,path,power)==='learned')content.append(combatTechniqueActionV1712R2(entry,owner))}
    return content;
  }
  function powerCard(owner,model){
    const card=titleCard('Gelernte Kräfte & Kampftechniken');
    for(const power of model.powers)card.append(openRow(power.id,power.displayName,()=>learnedContent(owner,power),owner));
    for(const tech of model.techniques)card.append(openRow(tech.id,tech.name,()=>{const box=combatTechniqueInfoContentV176(tech,owner);box.append(combatTechniqueActionV1712R2(tech,owner));return box},owner));
    if(!model.powers.length&&!model.techniques.length)card.append(el('p',{text:'Keine Kräfte oder Kampftechniken gelernt.'}));return card;
  }
  function synergyCard(owner,model){
    const card=el('section',{class:'spiel-card'});
    card.append(fold(owner,'play-paths','Synergiepfade',true,list=>{
      for(const path of model.paths){
        const ids=path.powerIds.filter(id=>model.synergyIds.has(id));
        list.append(fold(owner,path.id,path.name+' · '+ids.length+' erworben',true,group=>{
          for(const id of ids){const power=SYNERGY_POWER_BY_ID_V1721R2.get(id);const row=openRow(id,power.name,()=>synergyContent(owner,path,power),owner);
            const bindings=activeSynergyBindingsV1721R2(owner,id);
            row.append(el('small',{text:[statusLabelV1721R2(powerStatusV1721R2(owner,path,power)),bindings.length&&'Bindung aktiv'].filter(Boolean).join(' · ')}));group.append(row)}
        }));
      }
      const others=SYNERGY_PATHS_V1721R2.filter(path=>!model.paths.includes(path)&&pathDiscoveryV1721R2(owner,path)!=='hidden');
      if(others.length)list.append(fold(owner,'unused','Ungenutzte Pfade ('+others.length+')',false,group=>{
        for(const path of others)group.append(fold(owner,path.id,path.name,false,body=>body.append(line('Elternfähigkeiten',pathParentLabelV1721R2(owner,path)),el('p',{text:synergyPlayerPathConceptV1721R2(path)}))));
      }));
      if(!others.length&&!model.paths.length)list.append(el('p',{text:'Keine entdeckten Synergiepfade.'}));
    }));
    if(owner.fateSynergies?.length)card.append(fold(owner,'custom-synergies','Mehrfachsynergien',false,list=>{
      for(const saved of owner.fateSynergies){const node=renderSynergyEntryV175(owner,saved);node.querySelector('.synergy-actions-v175')?.remove();list.append(node)}
    }));
    return card;
  }
  function countersCard(owner){
    const card=titleCard('Counter'),grid=el('div',{class:'spiel-counters'}),limits=effectiveCounters(owner),reserved=boundResourceTotalsV1721R2(owner);
    for(const [id,name] of COUNTERS){
      const value=owner.counters[id],input=el('input',{type:'number',min:0,max:limits[id],value:value.current,'aria-label':name+' aktuell'});
      const saveValue=()=>{if(input.value==='')input.value=value.current;const amount=setCounterCurrentR8(owner,id,input.value);input.value=amount;saveOwnerV173(owner,false)};
      input.onchange=saveValue;
      const bound=(reserved.get(id)||0)+(id==='M'?boundManaV1717(owner):0),locked=id==='L'?blockedLifeV177(owner).points:0;
      grid.append(el('label',{class:'spiel-counter','data-effect-target':id},[el('span',{text:name}),input,el('small',{text:'von '+limits[id]+(bound?' · '+bound+' gebunden':'')+(locked?' · '+locked+' gesperrt':'')})]));
    }
    const group=button('Reisegruppe & Lager',()=>Eberos.party.open());
    card.append(grid,EberosRast.forOwner(owner),el('div',{class:'spiel-actions'},[EberosRast.luckButton(owner),group]));return card;
  }
  const descriptions=v=>typeof v==='string'?v:[v?.name||v?.title,v?.description||v?.effect,v?.trigger,v?.consequence,v?.note||v?.notes].filter(Boolean).join(' · ');
  function hints(owner){
    const a=owner.origin||{};
    const entries=[a.rights,a.duties,owner.rights,owner.income,owner.family?.description,owner.family?.effect,
      ...['disadvantages','originDisadvantages','advantages','contacts','possessions','possessionModules','rightsEntries','incomeSources'].flatMap(k=>(Array.isArray(owner[k])?owner[k]:[]).filter(e=>e?.active!==false).map(descriptions)),
      ...(owner.auxiliaryTabs||[]).map(o=>[ownerName(o),o.relationship,o.availability].filter(Boolean).join(' · '))];
    return [...new Set(entries.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))];
  }
  function cardBody(owner,type){
    const card=(owner.layout||[]).find(c=>c.type===type)||{type,title:CARD_TYPES[type],data:{}};
    return owner===ch()?renderCardBody(card):renderAuxCardBody(card,owner);
  }
  function practical(owner){
    const card=titleCard('Am Spieltisch');
    const group=(key,title,fill)=>card.append(fold(owner,key,title,false,fill));
    if(owner.type!=='possession'){
      group('attributes','Grundwerte & abgeleitete Werte',body=>{const values=effectiveAttributes(owner);for(const [id,n] of ATTRS){const item=line(n,values[id]+' · '+DICE[values[id]]);item.dataset.effectTarget=id;body.append(item)}body.append(renderDerivedV174(owner))});
      group('armorSummary','Kampfwerte & Belastung',body=>body.append(cardBody(owner,'armorSummary'),renderLoadCardV174(owner)));
      group('effects','Aktive Effekte',body=>body.append(cardBody(owner,'effects')));
    }
    group('equipment','Ausrüstung & Vorräte',body=>{
      for(const item of owner.equipment||[]){
        const node=el('div',{'data-item-id':item.instanceId||item.id});
        const quantity=el('input',{type:'number',min:0,step:1,value:item.quantity}),equipped=el('input',{type:'number',min:0,step:1,max:item.quantity,value:item.equippedQuantity||0}),mode=el('select');
        for(const [key,name] of Object.entries(LOAD_STATES_V174))mode.append(el('option',{value:key,text:name}));
        mode.value=item.loadState;
        quantity.onchange=()=>{item.quantity=item.qty=Math.max(0,+quantity.value||0);item.equippedQuantity=Math.min(item.equippedQuantity||0,item.quantity);saveLoadV174(owner,true)};
        equipped.onchange=()=>{item.equippedQuantity=Math.max(0,Math.min(item.quantity,+equipped.value||0));saveLoadV174(owner,true)};
        mode.onchange=()=>{item.loadState=mode.value;if(mode.value==='equipped'&&!item.equippedQuantity)item.equippedQuantity=item.quantity;saveLoadV174(owner,true)};
        node.append(heading(item.name||'Gegenstand',3),el('small',{text:[item.description,itemStatTextV174(item)].filter(Boolean).join(' · ')}),equipmentFieldV174('Anzahl',quantity),equipmentFieldV174('Beladungsstatus',mode),equipmentFieldV174('Davon ausgerüstet',equipped));
        body.append(node);
      }
      body.append(cardBody(owner,'gold'),cardBody(owner,'rations'));
    });
    const text=hints(owner);
    if(text.length)group('hints','Spielhinweise & Kontakte',body=>{for(const t of text)body.append(el('p',{text:t}))});
    group('notes','Notizen zu '+(owner.name||kind(owner)),body=>body.append(cardBody(owner,'notes')));
    for(const note of (owner.layout||[]).filter(c=>c.type==='text'&&c.data?.showInPlay))group(note.id,note.title||'Freier Text',body=>body.append(owner===ch()?renderCardBody(note):renderAuxCardBody(note,owner)));
    return card;
  }
  function renderPlay(){
    const owner=currentOwner(),root=el('div',{class:'spiel-bogen','data-owner-id':owner.id});
    root.append(heading(ownerName(owner),1));
    if(owner.type!=='possession'){
      const model=selection(owner),skills=titleCard('Fähigkeiten');skills.dataset.playSkills='';
      showSkills(owner,skills,model);const grid=el('div',{class:'spiel-grid'});
      grid.append(skills,powerCard(owner,model),synergyCard(owner,model),practical(owner));root.append(countersCard(owner),grid);
    }else root.append(practical(owner));
    sheet.replaceChildren(root);
  }
  const playTab=el('button',{'data-view':'play',text:'Spiel-Charakter'});mainTabs.querySelector('[data-view="build"]').after(playTab);
  const oldRender=renderCards;
  renderCards=function(...args){if(isPlaying()){renderPlay();return}return oldRender.apply(this,args)};
  playTab.addEventListener('click',e=>{
    e.stopPropagation();if(isPlaying())return;playOwnerId=activeLayoutOwner()?.id||ch().id;
    app.className='app play';mainTabs.querySelectorAll('[data-view]').forEach(t=>t.classList.toggle('active',t===playTab));renderPlay();window.scrollTo({top:0,behavior:'instant'});
  });
  mainTabs.addEventListener('click',e=>{if(isPlaying()&&e.target.closest('[data-view="build"]')&&currentOwner()!==ch()){e.stopImmediatePropagation();openAux(currentOwner().id)}},true);

  function labelNpc(){
    const tabList=[...mainTabs.querySelectorAll('[data-view="aux"]')],owners=visibleAuxOwnersV179();
    tabList.forEach((t,i)=>{if(owners[i]){t.textContent=ownerName(owners[i]);t.dataset.spielOwner=owners[i].id}});
  }
  const npcTitle=(card,owner)=>card.title===CARD_TYPES[card.type]&&owner.type==='npc'?(card.type==='notes'?'Notizen zu '+(owner.name||'NPC'):card.type==='auxProfile'?'NPC-Profil · '+(owner.name||'NPC'):card.title):card.title;
  const originalToc=renderToc;renderToc=function(){
    originalToc();const groups=[...document.querySelectorAll('#tocNav .toc-group')].slice(1);
    for(const [i,g] of groups.entries()){
      const owner=ch().auxiliaryTabs?.[i];if(!owner)continue;g.firstElementChild.textContent=ownerName(owner);
      const cards=[...(owner.layout||[])].sort((a,b)=>a.order-b.order);
      [...g.querySelectorAll('.toc-card')].forEach((b,index)=>{if(cards[index])b.textContent=npcTitle(cards[index],owner)||b.textContent});
    }
  };
  const oldTabs=renderAuxTabs;renderAuxTabs=function(){oldTabs();labelNpc()};
  const oldOpen=openAux;openAux=function(id){oldOpen(id);mainTabs.querySelectorAll('[data-view="aux"]').forEach(t=>t.classList.toggle('active',t.dataset.spielOwner===id))};
  const oldCard=renderCard;renderCard=function(card,owner=ch()){const node=oldCard(card,owner);
    if(owner.type==='npc'){
      const title=node.querySelector('h2');if(title&&card.title===CARD_TYPES[card.type])title.textContent=card.type==='notes'?'Notizen zu '+(owner.name||'NPC'):card.type==='auxProfile'?'NPC-Profil · '+(owner.name||'NPC'):title.textContent;
      if(card.type==='auxProfile'){
        const recordId=owner.extensions?.zwischenfurtNpcV1?.recordId;
        if(recordId){
          const record=globalThis.EBEROS_ZWISCHENFURT_NPC_SET_V1?.records?.find(row=>row.id===recordId);
          const badge=mercenaryProfessionBadge(record);
          if(badge)node.querySelector('.card-body')?.prepend(badge);
        }
      }
      if(card.type==='auxProfile')for(const label of node.querySelectorAll('label.field > span:first-child')){
        if(label.textContent==='Name'){label.parentNode.querySelector('input')?.addEventListener('change',()=>{renderAuxTabs();if(title&&card.title===CARD_TYPES.auxProfile)title.textContent='NPC-Profil · '+owner.name})}
        if(label.textContent.startsWith('Eigenstufe / Rang'))label.textContent='Persönlicher Rang · kostenfrei';
        if(label.textContent.startsWith('NPC-Stufe ·'))label.textContent='Kontaktstufe · CBP-Grundwert';
      }
    }
    if(card.type==='text'){const input=el('input',{type:'checkbox'});input.checked=!!card.data?.showInPlay;input.onchange=()=>{card.data||={};card.data.showInPlay=input.checked;save()};node.querySelector('.card-body')?.append(el('label',{class:'edit-only'},[input,' Im Spiel anzeigen']))}
    return node;
  };
  function reveal(target,descriptor){
    if(!descriptor||(!isPlaying()&&!target.playEntryId))return false;
    const {owner,character}=descriptor;
    const id=target.playEntryId||target.powerIdV1716||target.skillId;
    const groups={attributes:'attributes',derived:'attributes',armorSummary:'armorSummary',encumbrance:'armorSummary',notes:'notes',effects:'effects',gold:'equipment',rations:'equipment',equipment:'equipment'};
    if(!id&&!groups[target.cardType]&&target.cardType!=='counters')return false;
    if(ch().id!==character.id||currentOwner().id!==owner.id||!isPlaying()){
      const changed=ch().id!==character.id;state.activeCharacterId=character.id;playOwnerId=owner.id;
      app.className='app play';mainTabs.querySelectorAll('[data-view]').forEach(t=>t.classList.toggle('active',t===playTab));
      if(changed){save();renderAll()}else renderPlay();
    }
    let node;
    if(id){
      if(acquired(owner).has(id)){
        sheet.querySelector('[data-play-group="play-paths"]')?.reveal();
        const path=SYNERGY_PATHS_V1721R2.find(p=>p.powerIds.includes(id));
        if(path)sheet.querySelector('[data-play-group="'+CSS.escape(path.id)+'"]')?.reveal();
      }
      node=sheet.querySelector('[data-play-id="'+CSS.escape(id)+'"]')||sheet.querySelector('[data-play-skills]')?.showSkill(id);
    }
    else if(target.cardType==='counters')node=target.selector&&sheet.querySelector(target.selector);
    else{const group=sheet.querySelector('[data-play-group="'+groups[target.cardType]+'"]');if(group){group.reveal();node=target.itemId?group.querySelector('[data-item-id="'+CSS.escape(target.itemId)+'"]'):target.selector?group.querySelector(target.selector):group;if(!node&&target.selector)return false;node||=group}}
    if(!node)return false;node.scrollIntoView({block:'center',behavior:'instant'});const focus=node.matches('button,input,textarea')?node:node.querySelector('summary,button,input,textarea');focus?.focus({preventScroll:true});node.classList.add('search-target-v179');setTimeout(()=>node.classList.remove('search-target-v179'),2100);return true;
  }
  function searchEntries(owner){
    const ids=new Map();
    for(const s of Object.values(owner.skills||{})){
      for(const id of s.learnedPowerIds||[]){const e=POWER_BY_ID_V176.get(id);if(e)ids.set(id,e.displayName)}
      for(const id of s.learnedTechniqueIds||[]){const e=COMBAT_BY_ID_V178.get(id)||HYBRID_BY_ID_V1721R2.get(id);if(e)ids.set(id,e.name)}
    }
    for(const id of acquired(owner)){const e=SYNERGY_POWER_BY_ID_V1721R2.get(id);if(e)ids.set(id,e.name)}
    return [...ids].map(([id,name])=>({id,name}));
  }
  window.EberosSpiel={groupPaths,details,powerButton,reveal,searchEntries,get printing(){return printing}};
  const format=document.getElementById('printFormat');
  format.append(el('option',{value:'spiel',text:'Spielblatt'}));
  PRINT_FORMAT_HELP_R15.spiel='A4-Spielblatt mit aktuellen Werten und allem, was diese Figur gelernt hat.';
  function printOwner(owner){
    const block=el('section',{class:'spiel-print-owner'});block.append(heading(ownerName(owner),1));
    const section=(name,rows)=>{if(rows.length)block.append(heading(name),...rows)};
    if(owner.type!=='possession'){
      const model=selection(owner),limits=effectiveCounters(owner),attributes=effectiveAttributes(owner);
      section('Counter',[el('p',{text:COUNTERS.map(([id,n])=>n+' '+owner.counters[id].current+'/'+limits[id]).join(' · ')})]);
      section('Grundwerte & Kampfwerte',[el('p',{text:ATTRS.map(([id,n])=>n+' '+attributes[id]).join(' · ')}),renderDerivedV174(owner),renderLoadCardV174(owner),cardBody(owner,'armorSummary')]);
      section('Gelernte Fähigkeiten',model.learned.map(({skill,data,effective})=>line(skill.name,'Kauf '+data.level+' · Wirksam '+effective+' · '+skill.attrs+' · '+skill.use)));
      const entry=(id,name,body)=>{const a=el('article');a.append(heading(name,3),body);if(owner.playPowerNotes?.[id])a.append(line('Eigene Notiz',owner.playPowerNotes[id]));return a};
      section('Kräfte',model.powers.map(p=>entry(p.id,p.displayName,powerInfoContentV176(p,owner))));
      section('Kampftechniken',model.techniques.map(t=>entry(t.id,t.name,combatTechniqueInfoContentV176(t,owner))));
      section('Synergiepfade',model.paths.flatMap(path=>path.powerIds.filter(id=>model.synergyIds.has(id)).map(id=>{
        const p=SYNERGY_POWER_BY_ID_V1721R2.get(id);return entry(id,p.name+' · '+statusLabelV1721R2(powerStatusV1721R2(owner,path,p)),synergyPlayerInfoContentV1721R2(owner,path,p));
      })));
      section('Mehrfachsynergien',(owner.fateSynergies||[]).map(s=>renderSynergyEntryV175(owner,s)));
      if(owner.activeEffectsV177?.length)section('Effekte',[cardBody(owner,'effects')]);
    }
    section('Ausrüstung',(owner.equipment||[]).map(i=>line(i.name,compactItemHeaderTextV174(i))));
    section('Vorräte',[line('Geld',Object.entries(owner.money||{}).map(([k,v])=>v+' '+k).join(' · ')),line('Rationen',owner.rationTracker?.current||0)]);
    section('Spielhinweise',hints(owner).map(t=>el('p',{text:t})));
    const notes=(owner.layout||[]).filter(c=>c.type==='notes'||(c.type==='text'&&c.data?.showInPlay));
    for(const c of notes){const t=c.data?.text||((c.type==='notes')?owner.notes:'');if(t)section(c.title||'Notizen',[el('p',{text:t})])}
    replaceControlsForPrintR15(block);return block;
  }
  const previousPrint=buildPrintDocumentR15;
  buildPrintDocumentR15=function(options){
    printing=true;
    try{
      if(options.format!=='spiel'){
        const node=previousPrint(options);
        for(const row of node.querySelectorAll('.power-row-v176'))row.closest('.empty-path')?.classList.remove('empty-path');
        return node;
      }
      cleanupPrintDocumentR15(false);
      const doc=el('main',{id:'printDocument',class:'print-document ink-saving spiel-print','data-format':'spiel'});
      for(const d of printableOwnersR15())if(options.ownerKeys.includes(d.key))doc.append(printOwner(d.owner));
      document.body.append(doc);document.body.classList.add('print-document-ready');
      document.head.append(el('style',{id:'printDynamicStyleR15',text:'@page{size:A4 portrait;margin:13mm 12mm 18mm;@bottom-center{content:"Seite " counter(page) " von " counter(pages);color:black;font:9pt sans-serif}}'}));
      return doc;
    }finally{printing=false}
  };
  document.head.append(el('style',{text:`
    .app.play .workspace{display:block}.app.play .sidebar,.app.play .screen-title,.app.play #adventureCbpBtn,.app.play #resetBuilderBtn,.app.play .stats .pill:has(#budget,#bonus,#spent,#rest),.app.play .edit-only{display:none!important}
    .spiel-bogen{grid-column:1/-1;width:100%;min-width:0}.spiel-bogen h1{margin:.4em 0}
    .spiel-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
    .spiel-card{background:var(--paper,#fffdf7);color:var(--ink,#302b22);border:1px solid #b7ad92;border-radius:8px;padding:14px;min-width:0;margin-bottom:12px}
    .spiel-card h2{margin:0 0 .45em}.spiel-card summary,#sheet [data-play-group]>summary{cursor:pointer;padding:9px 5px;font-weight:650}
    .spiel-card details+details{border-top:1px solid #c8c0ab}.spiel-card details>details{margin-left:10px}
    .spiel-actions,.spiel-skill,.spiel-entry,.spiel-detail-foot{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .spiel-actions{margin:.5em 0}.spiel-actions [aria-pressed=true]{color:white;background:#384d3d}
    .spiel-skill,.spiel-entry{padding:5px 0;border-bottom:1px solid #d5cdb9}.spiel-counters{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(84px,1fr))}
    .spiel-counter{display:grid;gap:3px}.spiel-counter input{width:100%;box-sizing:border-box}
    dialog.spiel-detail-open{position:fixed;inset:0;margin:auto;padding:0;width:min(760px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:var(--spiel-height,90dvh);overflow:hidden}
    dialog.spiel-detail-open::backdrop{background:rgba(22,27,23,.54)}dialog.spiel-detail-open>[hidden]{display:none!important}
    .spiel-detail-layer{display:flex;flex-direction:column;max-height:min(88dvh,var(--spiel-height,90dvh));overflow:hidden;min-width:0}
    .spiel-detail-head,.spiel-detail-foot{padding:10px 14px;flex:none}.spiel-detail-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .spiel-detail-head h2{margin:0;overflow-wrap:anywhere}.spiel-detail-body{overflow:auto;min-height:0;padding:4px 14px 14px;overscroll-behavior:contain}
    .spiel-detail-body *{min-width:0;max-width:100%;overflow-wrap:anywhere;box-sizing:border-box}.spiel-detail-body textarea{width:100%}
    @media(max-width:670px){.spiel-grid{grid-template-columns:1fr}.spiel-card{padding:10px}}
    @media print{.spiel-print,.spiel-print *{color:#000!important;background:white!important;text-shadow:none!important;box-shadow:none!important}
    .spiel-print h1,.spiel-print h2,.spiel-print h3{break-after:avoid}.spiel-print p{white-space:pre-line}.spiel-print-owner+.spiel-print-owner{break-before:page}
    .spiel-print article,.spiel-print .power-detail-v176{break-inside:auto!important}.spiel-print article{padding:.1em 0}.spiel-print .power-detail-section-v176{break-inside:avoid}
    .spiel-print .power-detail-v176,.spiel-print .power-detail-section-v176{height:auto;max-height:none;overflow:visible}}
  `}));
})();
