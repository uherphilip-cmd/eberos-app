/* Eberos · Inventory actions and native dialogs for the play sheet. */
(() => {
  'use strict';
  const M = window.EbGearModel;
  const styles = ['Waldkrone','Finsternis','Sternenarchiv'];
  const forms = ['Männlich','Geschlechtsneutral','Weiblich'];
  const current = () => window.ebGearPlayOwner();
  const byId = (o,k) => (o.equipment||[]).find(i=>M.id(i)===k);
  const number = n => Number(n).toLocaleString('de-AT',{maximumFractionDigits:3});
  const dom = (tag,cls,label) => {
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!=null)node.textContent=label;
    return node;
  };
  const button = (text,action,id,cls='') => {
    const b=dom('button',cls,text);b.type='button';
    if(id)b.id=id;
    b.addEventListener('click',()=>action(b));return b;
  };
  const description = i => {
    const data=[LOAD_STATES_V174[i.loadState],number(i.quantity)+' Stück'];
    if(i.active===false)data.push('Inaktiv');
    if(i.condition)data.push(i.condition);
    if(i.structurePointsCurrent!=null)data.push('Struktur '+i.structurePointsCurrent+(i.baseStructurePoints!=null?' / '+i.baseStructurePoints:''));
    if(i.protection)data.push('Rüstung '+i.protection);
    if(i.blockBonus)data.push('Blockbonus +'+i.blockBonus);
    if(i.weightKg!=null)data.push(number(i.weightKg)+' kg je Stück');
    if(i.notes)data.push(i.notes);
    return data.filter(Boolean).join(' · ');
  };
  function picture(i){
    const pic=i.illustration || i.image || i.imageSrc || i.portrait;
    const url=typeof pic==='string'?pic:pic?.src || pic?.[0]?.src;
    if(url && /^(?:data:image[/]|blob:|(?:\.\/)?(?:assets|data)\/)/i.test(url))return url;
    const src=i.catalogId && Eberos.getMseItemV1824?.(i.catalogId);
    if(src?.artFile || src?.sourceRecord?.cardNumber){
      const base=window.EBEROS_MSE_ITEM_DB_V15?.meta?.cardArtPath||'./data/mse-v15-art';
      return base+'/'+encodeURIComponent(i.artFile||src.artFile||src.sourceRecord.cardNumber+'.jpg');
    }
    return '';
  }
  function view(owner) {
    const c=M.config(owner), entries=M.entries(owner), problems=new Set();
    const itemIndex=new Map((owner.equipment||[]).map(i=>[M.id(i),i]));
    const all=new Map([...M.zones,...c.gems.map(g=>g.id)].map(k=>[k,[]]));
    for(const entry of entries){
      const i=itemIndex.get(entry.id);
      if(!i)continue;
      if(M.slots(i)[0]==='Schmuck' && (entry.slots.length<entry.qty || entry.slots.some(k=>!all.has(k))))
        problems.add(i.name+' · Schmuckplatz zuordnen');
      const display={id:entry.id,name:entry.name,img:picture(i),detail:description(i)};
      for(const s of entry.slots)all.get(s)?.push(display);
    }
    for(const [key,items] of all)if(items.length>1)problems.add((c.gems.find(g=>g.id===key)?.name||key)+' mehrfach belegt');
    for(const i of itemIndex.values())if(equippedQuantityV174(i)>0 && i.itemType==='armor'&&!M.slots(i).length)problems.add(i.name+' · Körperplatz zuordnen');
    const active=c.sets.find(s=>s.id===c.activeId);
    const set=active ? active.name+(M.matches(owner,active.entries)?'':' *') : 'Eigene';
    const stats=combatEquipmentSummaryV174(owner);
    const kg=(owner.equipment||[]).reduce((sum,i)=>sum+equippedQuantityV174(i)*(Number(i.weightKg)||0),0);
    return {...c,set,styleName:styles[c.style],formName:forms[c.form],
      stats:{p:stats.protection,b:stats.blockBonus,kg},problems:[...problems],
      zones:M.zones.map(key=>({key,items:all.get(key)})),gems:c.gems.map(g=>({...g,items:all.get(g.id)}))};
  }
  // Existing migrations normalize old rows. Resolve remaining missing IDs once,
  // at data boundaries, never when displaying a slot.
  function migrate(data){
    for(const c of data?.characters||[])for(const o of [c,...(c.auxiliaryTabs||[])]){
      for(const item of o.equipment||[])if(!item.instanceId)item.instanceId=item.id||uid();
      if(o.equipment?.length)for(const e of M.entries(o)){
        const item=byId(o,e.id);
        if(M.slots(item)[0]==='Schmuck'&&!Array.isArray(item.gearGemIds))item.gearGemIds=e.slots.slice();
      }
    }
    return data;
  }
  const oldMigrate=migrateState;
  migrateState=function(...args){return migrate(oldMigrate.apply(this,args))};
  migrate(state);

  function restore(trigger) {
    const id=trigger?.id, top=trigger?.getBoundingClientRect().top, y=window.scrollY;
    const parent=trigger?.closest('[data-item-id]');
    const item=parent?.dataset.itemId;
    const index=parent?[...parent.querySelectorAll('input,select,button')].indexOf(trigger):-1;
    const detail=trigger?.closest('details[data-play-group]');
    const group=detail?.open?detail.dataset.playGroup:'';
    renderCards();
    if(group)document.querySelector('[data-play-group="'+CSS.escape(group)+'"]')?.reveal?.();
    const row=item&&document.querySelector('[data-item-id="'+CSS.escape(item)+'"]');
    const target=(id&&document.getElementById(id)) || row?.querySelectorAll?.('input,select,button')[index] || document.getElementById('openRoom');
    window.scrollTo({top:y,behavior:'instant'});
    if(target&&typeof top==='number'){
      target.focus({preventScroll:true});
      const delta=target.getBoundingClientRect().top-top;
      if(Math.abs(delta)>1 && top>=0 && top<innerHeight)window.scrollBy({top:delta,behavior:'instant'});
    }
  }
  function checkOwner(owner){
    if(current()!==owner)throw new Error('Die Figur hat gewechselt. Bitte öffne die Auswahl erneut.');
  }
  function commit(owner,mutate,{cosmetic=false}={}){
    checkOwner(owner);
    const snapshot=structuredClone(owner),time=ch().updatedAt,settings=state.settings;
    const theme=settings.theme,colors=settings.colors;
    try{
      mutate();
      const ok=cosmetic?save():saveOwnerV173(owner,false);
      if(ok===false)throw new Error('Änderung konnte nicht gespeichert werden. Der bisherige Stand bleibt erhalten.');
    }catch(error){
      for(const k of Object.keys(owner))if(!(k in snapshot))delete owner[k];
      Object.assign(owner,snapshot);ch().updatedAt=time;
      settings.theme=theme;settings.colors=colors;
      throw error;
    }
  }
  function cosmetic(o,trigger,change){
    if(!trigger?.isConnected||current()!==o)return;
    try{commit(o,change,{cosmetic:true});applyTheme()}
    catch(e){showError(e.message)}
    restore(trigger);
  }
  function setLook(owner,{style,form,colors},button){
    cosmetic(owner,button,()=>{
      owner.wardrobe={...M.config(owner),style,form,colors};
      if(colors&&styles[style]!==state.settings.theme){
        state.settings.theme=styles[style];state.settings.colors={};
      }
    });
  }
  function setPortrait(o,pics,button){cosmetic(o,button,()=>{o.portrait=pics})}

  // Both inventory lists use the same commands as the body diagram.
  function bind(owner,item,qty,mode,worn){
    function change(target){
      if(!target.isConnected||current()!==owner)return;
      const count=Number(qty.value),amount=Number(worn.value);
      try {
        if(!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(amount)||amount<0)
          throw new Error('Bitte eine ganze, nicht negative Stückzahl eintragen.');
        if(!(owner.equipment||[]).includes(item))throw new Error('Der Bestand hat sich geändert.');
        commit(owner,()=>{
          const prev=equippedQuantityV174(item);
          if(target===qty){
            item.quantity=item.qty=count;
            item.equippedQuantity=Math.min(count,Number(item.equippedQuantity)||0);
            if(Array.isArray(item.gearGemIds))item.gearGemIds=item.gearGemIds.slice(0,item.equippedQuantity);
            if(!count && item.loadState==='equipped')item.loadState='carried';
            return;
          }
          if(target===mode&&mode.value!=='equipped'){
            item.loadState=mode.value;item.equippedQuantity=0;
            if(item.gearGemIds)delete item.gearGemIds;
            return;
          }
          const n=target===mode?(prev||Math.min(1,count)):Math.min(count,amount);
          if(n===0){
            if(item.loadState==='equipped')item.loadState='carried';
            item.equippedQuantity=0;
            if(item.gearGemIds)delete item.gearGemIds;
            return;
          }
          if(item.active===false)throw new Error('Bitte den Gegenstand zuerst aktivieren.');
          if(item.loadState==='stored' && target!==mode)throw new Error('Bitte das Stück zuerst aus dem Lager nehmen.');
          if(!M.slots(item).length){
            item.loadState='equipped';item.equippedQuantity=n;return;
          }
          if(item.loadState==='stored')item.loadState='carried';
          const p=M.select(owner,'',M.id(item),n);
          if(p.issues.length&&!p.changes.some(c=>c.id===M.id(item)))throw new Error(p.issues.join(' · '));
          if(p.changes.some(c=>c.id!==M.id(item))){
            throw new Error('Platz belegt. Öffne die Rüstkammer, um die betroffenen Stücke zusammen zu wechseln.');
          }
          M.apply(owner,p);
        });
      } catch(error){showError(error.message)}
      restore(target);
    }
    for(const el of [qty,mode,worn])el.onchange=()=>change(el);
  }
  const previousRender=renderEquipmentV174;
  renderEquipmentV174=function(owner){
    const box=previousRender(owner);
    const bar=dom('div','gear-links');
    bar.append(button('Rüstkammer',b=>open(owner,'room',b),'gearBuildRoom'),
      button('Garnituren',b=>open(owner,'sets',b),'gearBuildSets'));
    box.prepend(bar);
    for(const entry of box.querySelectorAll('section.equipment-entry[data-item-id]')){
      const item=byId(owner,entry.dataset.itemId);
      const common=entry.querySelector('.compact-common');
      if(!common||!item)continue;
      const qty=common.querySelector('input[type=number]'),mode=common.querySelector('select:has(option[value=equipped])');
      const worn=common.querySelector('input[type=number][max]');
      if(qty&&mode&&worn)bind(owner,item,qty,mode,worn);
    }
    return box;
  };
  function inventoryLink(owner,item) {
    const b=button(item?'Bearbeiten oder entfernen':'Inventar bearbeiten und ergänzen',link=>{
      link.closest('dialog')?.close();
      if(current()!==owner){showError('Bitte zuerst die passende Figur öffnen.');return}
      if(app.classList.contains('play'))document.querySelector('#mainTabs [data-view=build]').click();
      const c=owner.layout?.find(x=>x.type==='equipment');
      if(c?.collapsed){c.collapsed=false;renderCards()}
      const heading=document.getElementById('gearBuildRoom');
      const row=item&&document.querySelector('[data-item-id="'+CSS.escape(M.id(item))+'"]');
      const target=row?.querySelector?.('.compact-common input')||heading;
      if(target){
        target.scrollIntoView({block:'center',behavior:'instant'});
        target.focus({preventScroll:true});
      }else showError('Bitte im Charakterbau die Karte „Ausrüstung“ einblenden.');
    },null,'gear-link');
    return b;
  }
  function open(owner,kind,trigger,key){
    if(owner!==current() || document.querySelector('#ebGearDialog[open]'))return;
    const c=M.config(owner), snapshot=JSON.stringify([owner.wardrobe,owner.equipment]);
    const d=dom('dialog','gear-dialog');d.id='ebGearDialog';d.setAttribute('aria-labelledby','gearTitle');
    const head=dom('header'),title=dom('h2'),content=dom('div','gear-body'),footer=dom('footer');
    title.id='gearTitle';
    const close=button('×',()=>d.close(),null,'gear-x');close.setAttribute('aria-label','Schließen');
    const cancel=button('Abbrechen',()=>d.close(),'gearCancel');
    const alert=dom('div','gear-issue');alert.setAttribute('role','alert');alert.hidden=true;
    head.append(title,close);d.append(head,content,alert,footer);document.body.append(d);
    d.addEventListener('close',()=>{d.remove();if(trigger.isConnected)trigger.focus({preventScroll:true})},{once:true});
    function begin(name,back){
      title.textContent=name;alert.hidden=true;content.replaceChildren();content.scrollTop=0;
      footer.replaceChildren(...(back?[button('Zurück',back)]:[]),cancel);
      if(d.open)close.focus({preventScroll:true});
    }
    const add=(...nodes)=>content.append(...nodes);
    function save(action){
      if(!d.open)return;
      try{
        if(current()!==owner || snapshot!==JSON.stringify([owner.wardrobe,owner.equipment]))
          throw new Error('Figur oder Inventar geändert. Bitte öffne die Auswahl erneut.');
        commit(owner,action);
      }catch(e){alert.textContent=e.message;alert.hidden=false;return}
      d.close();restore(trigger);
    }
    const write=()=>{owner.wardrobe=c};
    const nameFor=k=>c.gems.find(g=>g.id===k)?.name||k;
    function summary(p,apply){
      const section=dom('div','gear-summary');
      for(const problem of p.issues)section.append(dom('p','gear-issue',problem));
      const names=keys=>keys.map(nameFor).join(', ');
      for(const change of p.changes){
        const {from,to,fromSlots,toSlots,name}=change;
        const verb=to?(from?'Ändern':'Anlegen'):'Ablegen';
        const quantity=from&&to?from+' → '+to:to||from;
        section.append(dom('p','gear-delta',verb+' · '+name+' × '+quantity+' · '+names(to?toSlots:fromSlots)));
      }
      if(p.kept.length)section.append(dom('p','gear-muted','Bleibt angelegt · '+p.kept.map(e=>e.name+' × '+e.qty).join(', ')));
      if(!p.changes.length&&!p.issues.length)section.append(dom('p','gear-muted','Entspricht deiner Ausrüstung.'));
      footer.querySelector('#gearApply')?.remove();
      const accept=button(p.issues.length?'Mögliche Änderungen übernehmen':'Übernehmen',()=>save(()=>apply(p)),'gearApply','gear-primary');
      accept.disabled=!p.changes.length&&!!p.issues.length;footer.append(accept);
      return section;
    }
    function itemButton(i,onClick){
      const b=button('',onClick,null,'gear-row'),img=picture(i);
      if(img){const el=dom('img');el.src=img;el.alt='';el.loading='lazy';el.onerror=()=>el.remove();b.append(el)}
      const t=dom('span');t.append(dom('b','',i.name||'Eigener Gegenstand'),dom('small','',description(i)));
      const note=M.warning(i);if(note)t.append(dom('small','',note));
      b.append(t);return b;
    }
    function slot(k){
      begin(nameFor(k)+' · Ausrüstung',room);
      const isJewel=c.gems.some(g=>g.id===k);
      const currentItems=M.entries(owner).filter(e=>e.slots.includes(k));
      const list=dom('div','gear-list'),result=dom('div','gear-result');
      if(currentItems.length){
        add(dom('h3','','Angelegt'));
        for(const e of currentItems)add(dom('p','gear-description',e.name+' · '+description(byId(owner,e.id))));
      }
      const choose=(b,id)=>{
        for(const el of list.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===b));
        const p=M.select(owner,k,id);
        result.replaceChildren(summary(p,plan=>M.apply(owner,plan)));
        result.scrollIntoView({block:'nearest'});
      };
      if(currentItems.length){
        const off=button('Ablegen',b=>choose(b,''),null,'gear-row');
        off.dataset.gearOff='';list.append(off);
      }
      const items=(owner.equipment||[]).filter(i=>M.slots(i).includes(isJewel?'Schmuck':k));
      const rows=items.map((i,n)=>{
        const id=M.id(i), b=itemButton(i,b=>choose(b,id));
        if(items.some(other=>other!==i && other.name===i.name))b.lastChild.append(dom('small','','Exemplar '+(n+1)));
        b.dataset.gearItem=id;
        b.disabled=i.active===false||i.loadState==='stored'||!Number(i.quantity);
        if(currentItems.some(e=>e.id===id))b.setAttribute('aria-pressed','true');
        return b;
      });
      if(rows.length>6){
        const q=dom('input');q.type='search';q.placeholder='Gegenstand suchen';q.setAttribute('aria-label',q.placeholder);
        q.oninput=()=>{for(const r of rows)r.hidden=!r.textContent.toLowerCase().includes(q.value.toLowerCase())};add(q);
      }
      list.append(...rows);add(list,result);
      if(!rows.length)add(dom('p','gear-muted','Kein passendes Stück im Inventar. Du kannst einen Gegenstand hinzufügen oder einen Körperplatz zuordnen.'));
      const links=dom('div','gear-links');
      if(isJewel)links.append(button('Platz bearbeiten',()=>editGem(k)));
      links.append(button('Plätze zuordnen',assign),inventoryLink(owner));
      add(links);
    }
    function editName(label,defaultName,accept,back){
      begin(label,back);
      const l=dom('label','','Name'),name=dom('input');name.id='gearName';name.value=defaultName;
      l.append(name);add(l);
      const btn=button('Speichern',()=>{
        if(!name.value.trim()){name.focus();return}
        save(()=>{accept(name.value.trim());write()});
      },'gearSave','gear-primary');
      name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();btn.click()}};
      footer.append(btn);
      queueMicrotask(()=>{name.focus();name.select()});
    }
    function confirmRemove(label,text,action,back){
      begin(label,back);add(dom('p','',text));
      footer.append(button('Entfernen',()=>save(()=>{action();write()}),'gearConfirm','gear-primary'));
    }
    function editGem(id){
      const idx=c.gems.findIndex(g=>g.id===id),g=c.gems[idx];
      editName(g?'Schmuckplatz bearbeiten':'Schmuckplatz hinzufügen',g?.name||'',name=>{
        if(g)g.name=name;
        else c.gems.push({id:uid(),name});
      },room);
      if(!g)return;
      const move=delta=>save(()=>{c.gems.splice(idx,1);c.gems.splice(idx+delta,0,g);write()});
      const earlier=button('Nach vorne',()=>move(-1),'gearEarlier'),later=button('Nach hinten',()=>move(1),'gearLater');
      earlier.disabled=!idx;later.disabled=idx===c.gems.length-1;
      const del=button('Platz entfernen',()=>{
        const worn=M.entries(owner).filter(e=>e.slots.includes(id));
        const refs=c.sets.filter(s=>s.entries.some(e=>e.slots.includes(id))).map(s=>s.name);
        let info=worn.length?worn.map(e=>e.name).join(', ')+' wird abgelegt und bleibt im Inventar. ':'Dieser Platz ist frei. ';
        if(refs.length)info+='In folgenden Garnituren wird der Platz als fehlend markiert: '+refs.join(', ')+'.';
        const p=M.select(owner,id,'');
        confirmRemove(g.name+' entfernen?',info,()=>{
          if(worn.length){
            if(!p.changes.length)throw new Error('Bitte die Mehrfachbelegung zuerst klären.');
            M.apply(owner,p);
          }
          c.gems.splice(idx,1);
        },()=>editGem(id));
      },'gearDelete');
      const controls=dom('div','gear-links');controls.append(earlier,later,del);add(controls);
    }
    function saveSet(set){
      editName(set?'Garnitur umbenennen':'Ausrüstung als Garnitur speichern',set?.name||'',name=>{
        if(set)set.name=name;
        else {
          const id=uid();c.sets.push({id,name,entries:M.entries(owner)});c.activeId=id;
        }
      },sets);
    }
    function sets(){
      begin('Garnituren');
      add(button('Aktuelle Ausrüstung speichern',()=>saveSet(),'gearNew','gear-primary'));
      if(!c.sets.length)add(dom('p','gear-muted','Speichere deine aktuelle Zusammenstellung, um sie später wieder anzulegen.'));
      for(const s of c.sets){
        const b=button('',()=>preview(s),null,'gear-row');
        b.dataset.gearSet=s.id;
        const t=dom('span');t.append(dom('b','',s.name),
          dom('small','',(c.activeId===s.id?(M.matches(owner,s.entries)?'Angelegt · ':'Abweichend · '):'')+(s.entries.map(e=>e.name).join(', ')||'Leere Garnitur')));
        b.append(t);add(b);
      }
    }
    function preview(s){
      begin(s.name,sets);
      const p=M.plan(owner,s.entries);
      add(summary(p,plan=>{M.apply(owner,plan);c.activeId=s.id;write()}));
      const links=dom('div','gear-links');add(links);
      links.append(button('Umbenennen',()=>saveSet(s),'gearRename'),
        button('Aktuelle Belegung speichern',()=>{
          begin('Garnitur aktualisieren',()=>preview(s));
          add(dom('p','','Die aktuelle Ausrüstung ersetzt die gespeicherte Belegung von „'+s.name+'“.'));
          footer.append(button('Aktualisieren',()=>save(()=>{s.entries=M.entries(owner);c.activeId=s.id;write()}),'gearConfirm','gear-primary'));
        },'gearUpdate'),
        button('Löschen',()=>confirmRemove('Garnitur löschen?', 'Nur die Zusammenstellung „'+s.name+'“ wird entfernt. Alle Gegenstände bleiben erhalten.',()=>{
          c.sets=c.sets.filter(x=>x.id!==s.id);if(c.activeId===s.id)c.activeId='';
        },()=>preview(s)),'gearDelete'));
    }
    function assign(){
      begin('Körperplatz zuordnen',room);
      const query=dom('input');query.type='search';query.placeholder='Gegenstand suchen';query.setAttribute('aria-label',query.placeholder);add(query);
      const rows=[];
      for(const i of owner.equipment||[]){
        if(window.EberosRawMaterials?.isLot(i))continue;
        const row=itemButton(i,()=>{
          begin(i.name||'Eigener Gegenstand',assign);
          add(dom('p','gear-muted','Die Zuordnung ändert nur den Anzeigeplatz. Schutz und Zustand bleiben erhalten.'));
          const select=dom('select');select.setAttribute('aria-label','Körperplatz');
          const auto=M.slots({...i,gearSlots:undefined});
          select.add(new Option('Automatisch · '+(auto.join(', ')||'ohne Platz'),''));
          for(const s of [...M.zones,'Schmuck'])select.add(new Option(s,s));
          select.value=i.gearSlots?.length===1?i.gearSlots[0]:'';
          add(select);
          footer.append(button('Zuordnen',()=>save(()=>{
            if(select.value)i.gearSlots=[select.value];else delete i.gearSlots;
            if(M.slots(i)[0]!=='Schmuck')delete i.gearGemIds;
          }),'gearSave','gear-primary'));
        });
        row.append(dom('small','',M.slots(i).join(', ')||'Zuordnen'));rows.push(row);
      }
      if(rows.length)add(...rows);else add(dom('p','gear-muted','Noch keine Gegenstände vorhanden.'),inventoryLink(owner));
      query.oninput=()=>rows.forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(query.value.toLowerCase()));
    }
    function room(){
      begin('Rüstkammer');
      const look=view(owner),links=dom('div','gear-links');
      links.append(button('Garnituren',sets),button('Plätze zuordnen',assign),inventoryLink(owner));add(links);
      for(const problem of look.problems)add(dom('p','gear-issue',problem));
      const grid=dom('div','gear-grid');add(grid);
      function row(name,items,k){
        const b=button('',()=>slot(k),null,'gear-row');
        const t=dom('span');t.append(dom('small','',name),dom('b','',items.map(i=>i.name).join(', ')||'Frei'));
        if(items[0]?.img){const pic=dom('img');pic.alt='';pic.src=items[0].img;pic.onerror=()=>pic.remove();b.append(pic)}
        b.append(t);return b;
      }
      for(const z of look.zones)grid.append(row(z.key,z.items,z.key));
      add(dom('h3','','Schmuck'));
      for(const g of look.gems){
        const line=dom('div','gear-gem-line');
        const edit=button('Bearbeiten',()=>editGem(g.id));
        edit.dataset.gearEditGem=g.id;edit.setAttribute('aria-label',g.name+' bearbeiten');
        line.append(row(g.name,g.items,g.id),edit);add(line);
      }
      add(button('+ Schmuckplatz',()=>editGem()));
    }
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
    if(kind==='sets')sets();
    else if(kind==='newGem')editGem();
    else if(kind==='slot')slot(key);
    else room();
    d.showModal();
  }
  window.EbGear=Object.freeze({view,open,setLook,setPortrait,bind,inventoryLink});
})();

