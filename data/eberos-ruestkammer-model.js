/* Rüstkammer: Sicht auf owner.equipment. Kein eigener Bestand und keine UI- oder Speicherzugriffe. */
(() => {
  'use strict';
  const zones = Object.freeze(['Kopf','Mantel','Schultern','Rumpf','Arme','Hüfte','Hände','Beine','Schild','Füße']);
  const jewel = 'Schmuck';
  const arr = x => Array.isArray(x) ? x : [];
  const text = x => String(x ?? '');
  const id = item => text(item?.instanceId || item?.id);
  const label = item => text(item?.name || 'Gegenstand');
  const distinct = a => [...new Set(a)];
  const same = (a,b) => a.length === b.length && a.every(s => b.includes(s));
  const stock = x => Math.max(0, Math.floor(Number(x.quantity ?? x.qty) || 0));
  const worn = x => typeof equippedQuantityV174 === 'function' ? equippedQuantityV174(x)
    : x.active === false || x.loadState !== 'equipped' ? 0
    : Math.min(stock(x), Math.max(0, Number(x.equippedQuantity ?? stock(x)) || 0));

  // Die Körperplätze sind Anzeigefelder. Sie verändern weder Schutzzonen noch Rechenwerte.
  const bodyParts = new Map([
    ['Kopf', ['Kopf','Gesicht','Nacken']],
    ['Rumpf',['Rumpf','Brust','Torso','Oberkörper']],
    ['Mantel',['Mantel','Umhang']],
    ['Schultern',['Schulter','Schultern','Schlüsselbein','oberer Rücken']],
    ['Arme',['Arm','Arme','Oberarme','Unterarme','Ellenbogen']],
    ['Hände',['Hand','Hände']],
    ['Hüfte',['Hüfte','Oberschenkel']],
    ['Beine',['Bein','Beine','Unterschenkel']],
    ['Füße',['Fuß','Füße']],
    ['Schild',['Front','Schild']]
  ]);
  const fold = s => text(s).trim().toLowerCase();
  const part = new Map([...bodyParts].flatMap(([k,names]) => names.map(n => [fold(n),k])));
  const standardById = new Map();
  function source(item) {
    const key = item.catalogId || item.id;
    if (!key) return item;
    if (!standardById.size && typeof ITEM_CATALOG_V174 !== 'undefined') {
      for (const x of ITEM_CATALOG_V174) standardById.set(x.id,x);
    }
    return standardById.get(key) || window.Eberos?.getMseItemV1824?.(key) || item;
  }
  function bodyZones(item, src) {
    const raw = item.zones ?? src.zones;
    return distinct((Array.isArray(raw) ? raw : text(raw).split(/[,;/]/)).map(n=>part.get(fold(n))).filter(Boolean));
  }
  function slots(item) {
    if (!item) return [];
    if (Array.isArray(item.gearSlots)) {
      const manual = distinct(item.gearSlots);
      if (manual.includes(jewel)) return manual.length === 1 ? [jewel] : [];
      return manual.every(k => zones.includes(k)) ? manual : [];
    }
    const src = source(item);
    const key = item.catalogId || src.id;
    const name = fold(src.sourceRecord?.sourceName || src.name || item.name);
    const category = fold(item.category ?? src.category);
    const kind = item.itemType ?? src.itemType;
    if (kind === 'armor' || category.startsWith('armor.')) {
      const fields = bodyZones(item,src);
      if (category === 'armor.shield') return ['Schild'];
      // Bei den Setkarten weicht der dargestellte Platz teils von der Rechenzone ab.
      if (fields.length <= 1) {
        if (/(?:mantel|umhang)\b/u.test(name)) return ['Mantel'];
        if (/handschuh/u.test(name) && fields.includes('Füße')) return ['Hände'];
        if (key === 'mse_item_0402') return ['Schultern'];
        if (key === 'mse_item_0401') return ['Kopf'];
      }
      const main = fields.includes('Rumpf') ? 'Rumpf' :
        fields.includes('Arme') && fields.includes('Schultern') && !/schulter(?:n|platten)/.test(name) ? 'Arme' : null;
      if (main) return [main,...fields.filter(k=>k!==main)];
      if (fields.length) return fields;
      const fallback = part.get(fold(item.subcategory));
      return fallback ? [fallback] : [];
    }
    if (['weapon','ammunition','boon'].includes(kind)) return [];
    if (['schmuck','jewelry','jewellery'].includes(fold(kind)) ||
        /(?:^|\.)(?:schmuck|jewelry|jewellery)(?:\.|$)/.test(category) ||
        fold(item.subcategory)==='schmuck' || arr(item.tags).some(t=>['schmuck','jewelry'].includes(fold(t)))) return [jewel];
    // Vor allem MSE-Schmuck wird als gewöhnliche Ausrüstung geführt. Bei eigenen
    // Einträgen ohne eindeutiges Kennzeichen bleibt die manuelle Zuordnung möglich.
    if (/(?:schmuck|amulett|brosche|halskette|gebetskette|armband|diadem|anhänger|talisman|ansteckfeder|lippenring|ohrr?inge?|gedankenreif|lenkring|fingerring|siegelring|goldring|silberring|(?:^|[ -])ring)(?:e)?(?:$|[ -])/u.test(name)) return [jewel];
    if (key === 'gear_tool_filzueberschuhe') return ['Füße'];
    if (key === 'gear_tool_fahrhandschuhe') return ['Hände'];
    return [];
  }
  function warning(item) {
    const fields = slots(item);
    if (!fields.length) return 'Körperplatz bei Bedarf zuordnen';
    const original = bodyZones(item,source(item));
    if (original.length && !same(original,fields)) {
      return 'Körperplatz '+fields.join(', ')+' · hinterlegte Zone '+original.join(', ');
    }
    return '';
  }

  const variant = n => [0,1,2].includes(n) ? n : 1;
  function config(owner) {
    const c = owner?.wardrobe || {};
    const defaults = [1,2,3].map(n => ({id:'gem-'+n,name:'Schmuck '+n}));
    const known = new Set([...zones,jewel]);
    const gems = [];
    for (const g of Array.isArray(c.gems) ? c.gems : defaults) {
      const k = text(g?.id);
      if (!k || known.has(k)) continue;
      known.add(k);
      gems.push({id:k,name:text(g.name || jewel)});
    }
    const sets = arr(c.sets).filter(s=>s?.id && Array.isArray(s.entries)).map(s=>({
      ...s,id:text(s.id),name:text(s.name || 'Garnitur'),
      entries:s.entries.map(e => ({...e,slots:[...arr(e?.slots)]}))
    }));
    // v1.8.52 besaß eine separate Stilwahl. Alte Felder nur beim nächsten
    // Speichern der Garderobe entfernen, nie beim Anzeigen eines Spielstands.
    const {style, colors, ...preferences} = c;
    return {...preferences, form:variant(c.form), gems, sets, activeId:text(c.activeId)};
  }
  function entries(owner) {
    const current = [], ornaments = [];
    const free = new Set(config(owner).gems.map(g=>g.id).sort());
    for (const item of arr(owner?.equipment)) {
      const qty = worn(item);
      if (!qty) continue;
      const keys = slots(item);
      if (!keys.length) continue;
      const entry = {id:id(item),name:label(item),qty,slots:keys};
      if (keys[0] === jewel) {
        // Vorhandene explizite Plätze zuerst reservieren. Doppelte Zuordnungen
        // bleiben für die Konfliktprüfung sichtbar und werden nicht überschrieben.
        entry.slots = distinct(arr(item.gearGemIds).map(text).filter(Boolean)).slice(0,qty);
        for (const k of entry.slots) free.delete(k);
        ornaments.push(entry);
      }
      current.push(entry);
    }
    // Altdaten ohne Platzverweis nur für die Anzeige verteilen, unabhängig von
    // der Reihenfolge der Listen und ohne den Spielstand zu verändern.
    for (const e of ornaments.sort((a,b)=>a.id.localeCompare(b.id))) {
      for (const k of free) {
        if (e.slots.length >= e.qty) break;
        e.slots.push(k);
        free.delete(k);
      }
    }
    return current;
  }
  const equalEntry = (a,b) => !!a && !!b && a.qty === b.qty && same(a.slots,b.slots);
  function matches(owner,desired) {
    if (!Array.isArray(desired)) return false;
    const current = entries(owner), byId = new Map(current.map(e=>[e.id,e]));
    return current.length === desired.length && new Set(desired.map(e=>e.id)).size === current.length &&
      desired.every(e=>Array.isArray(e.slots) && equalEntry(byId.get(e.id),e));
  }

  // Die Vorschau gehört genau ihrer Figur und ihrem Ausgangszustand. Eine
  // Vorschau selbst darf keine Inventareinträge oder Bilddaten duplizieren.
  const previews = new WeakMap();
  function signature(owner) {
    return JSON.stringify([owner.id, owner.wardrobe, arr(owner.equipment).map(x=>[
      id(x),x.catalogId,x.name,x.quantity,x.qty,x.active,x.loadState,x.equippedQuantity,
      x.structurePointsCurrent,x.gearGemIds,slots(x)
    ])]);
  }
  function occupied(list) {
    const map = new Map();
    for (const entry of list) {
      for (const k of entry.slots) {
        if (!map.has(k)) map.set(k,[]);
        map.get(k).push(entry);
      }
    }
    return map;
  }
  function plan(owner, desired, onlySlot=false) {
    if (!Array.isArray(desired)) throw new Error('Ungültige Garnitur.');
    const inventory = new Map(), duplicates = new Set(), problems = new Set();
    for (const item of arr(owner.equipment)) {
      const key = id(item);
      if (!key || inventory.has(key)) duplicates.add(key);
      inventory.set(key,item);
    }
    const gems = new Map(config(owner).gems.map(g=>[g.id,g.name]));
    const before = entries(owner);
    const target = desired.map(e=>({id:text(e?.id),name:label(e),qty:Number(e?.qty),slots:arr(e?.slots).map(text)}));
    const prior = new Map(before.map(e=>[e.id,e]));
    const next = new Map(target.map(e=>[e.id,e]));
    const blocked = new Set(), locked = new Set();
    function stop(e,reason) {
      locked.add(e.id);
      for (const k of e.slots) blocked.add(k);
      problems.add(e.name+' · '+reason);
    }
    const seen = new Set();
    for (const e of target) {
      const item = inventory.get(e.id);
      if (seen.has(e.id)) stop(e,'mehrfach in der Garnitur');
      seen.add(e.id);
      if (!e.id || duplicates.has(e.id)) stop(e,'Exemplar nicht eindeutig');
      else if (!item) stop(e,'fehlt im Inventar');
      else {
        e.name = label(item);
        if (item.active === false) stop(e,'inaktiv');
        else if (item.loadState === 'stored') stop(e,'eingelagert');
        else if (!Number.isSafeInteger(e.qty) || e.qty < 1 || e.qty > stock(item)) stop(e,'Menge nicht verfügbar');
        const fields = slots(item);
        if (fields[0] === jewel) {
          if (e.slots.some(k=>!gems.has(k))) stop(e,'Schmuckplatz entfernt');
          if (e.slots.length !== e.qty || distinct(e.slots).length !== e.qty) stop(e,'Schmuckplätze prüfen');
        } else if (!fields.length || !same(fields,e.slots) || distinct(e.slots).length !== e.slots.length) {
          stop(e,'Platzzuordnung geändert');
          for (const k of fields) blocked.add(k);
        }
      }
    }
    for (const e of before) {
      if (duplicates.has(e.id)) stop(e,'Exemplar nicht eindeutig');
      if (slots(inventory.get(e.id))[0] === jewel && (e.slots.length !== e.qty || e.slots.some(k=>!gems.has(k)))) {
        stop(e,'Schmuckplatz hinzufügen oder Zuordnung prüfen');
      }
    }
    for (const list of onlySlot ? [target] : [before,target]) {
      for (const [k,items] of occupied(list)) {
        if (items.length > 1) {
          for (const e of items) stop(e,(gems.get(k)||k)+' mehrfach belegt');
        }
      }
    }
    // Ein fehlendes Teil sperrt seine Plätze. Alte und neue Mehrzonenstücke
    // verbinden diese mit allen übrigen betroffenen Plätzen, auch über Ketten.
    const all = [...before,...target];
    let changed = true;
    while (changed) {
      changed = false;
      for (const e of all) {
        if (!locked.has(e.id) && !e.slots.some(k=>blocked.has(k))) continue;
        if (!locked.has(e.id)) {locked.add(e.id);changed=true}
        for (const k of e.slots) if (!blocked.has(k)) {blocked.add(k);changed=true}
      }
    }
    const changes = [], kept = [];
    for (const key of new Set([...prior.keys(),...next.keys()])) {
      const old = prior.get(key), to = next.get(key);
      if (locked.has(key) || equalEntry(old,to)) {
        if (old) kept.push(old);
        continue;
      }
      changes.push({id:key,name:label(inventory.get(key)),from:old?.qty??0,to:to?.qty??0,
        slots:[...(to||old).slots],fromSlots:[...(old?.slots||[])],toSlots:[...(to?.slots||[])]});
    }
    const result = {changes,kept,issues:[...problems],blocked:[...blocked]};
    previews.set(result,{owner,state:signature(owner),changes:JSON.stringify(changes)});
    return result;
  }

  function select(owner,slot,instance,amount) {
    const current = entries(owner), key = text(instance);
    const item = arr(owner.equipment).find(x=>id(x)===key);
    const old = current.find(e=>e.id===key);
    const fields = slots(item);
    const gemIds = config(owner).gems.map(g=>g.id);
    function reject(message) {
      const result = plan(owner,current,true);
      result.issues.unshift(message);
      return result;
    }
    if (slot && !zones.includes(slot) && !gemIds.includes(slot)) return reject('Platz nicht mehr vorhanden');
    if (!key && !slot) return reject('Bitte einen Platz wählen');
    if (key && !item) return reject('Das Exemplar fehlt im Inventar');
    if (key && amount === 0) return plan(owner,current.filter(e=>e.id!==key),true);
    if (key && !fields.length) return reject('Bitte zuerst einen Körperplatz zuordnen');
    const gem = fields[0] === jewel;
    if (key && slot && !(gem ? gemIds.includes(slot) : fields.includes(slot))) {
      return reject('Gegenstand passt nicht zum gewählten Platz');
    }
    let chosen = [...fields], qty = amount ?? old?.qty ?? 1;
    if (gem) {
      const prev = old?.slots || [];
      if (amount === undefined && slot && old && !prev.includes(slot) && old.qty < stock(item)) qty++;
      if (!Number.isSafeInteger(qty) || qty < 1 || qty > stock(item)) return reject('Menge nicht verfügbar');
      const taken = new Set(current.filter(e=>e.id!==key).flatMap(e=>e.slots));
      chosen = distinct([...(slot?[slot]:[]),...prev,...gemIds.filter(k=>!taken.has(k))]).slice(0,qty);
      if (chosen.length < qty) return reject('Bitte weitere Schmuckplätze hinzufügen');
    }
    const replace = new Set(key ? chosen : [slot]);
    const target = [];
    for (const e of current) {
      if (e.id === key) continue;
      if (!e.slots.some(s=>replace.has(s))) {target.push(e);continue}
      // Beim Wechsel eines Schmuckstücks bleiben andere Stücke desselben
      // Stapels auf ihren eigenen Plätzen. Rüstungsteile wechseln als Ganzes.
      if (e.slots.some(s=>gemIds.includes(s))) {
        const rest = e.slots.filter(s=>!replace.has(s));
        if (rest.length) target.push({...e,qty:rest.length,slots:rest});
      }
    }
    if (key) target.push({id:key,name:label(item),qty,slots:chosen});
    return plan(owner,target,true);
  }

  function apply(owner,preview) {
    const approved = previews.get(preview);
    if (!approved || approved.owner !== owner || approved.state !== signature(owner) ||
        approved.changes !== JSON.stringify(preview.changes)) {
      throw new Error('Figur oder Inventar geändert. Bitte Auswahl erneut prüfen.');
    }
    const items = new Map(arr(owner.equipment).map(item=>[id(item),item]));
    // Erst vollständig prüfen, danach ausschließlich die bestätigten Felder setzen.
    const writes = preview.changes.map(action=>{
      const item = items.get(action.id);
      if (!item || item.active === false || item.loadState === 'stored' ||
          worn(item) !== action.from || action.to < 0 || action.to > stock(item)) {
        throw new Error('Die Belegung passt nicht mehr zum Inventar.');
      }
      const update = {loadState:action.to?'equipped':'carried',equippedQuantity:action.to};
      if (slots(item)[0] === jewel) update.gearGemIds = [...action.toSlots];
      return [item,update];
    });
    previews.delete(preview);
    for (const [item,values] of writes) Object.assign(item,values);
    return preview;
  }
  window.EbGearModel = Object.freeze({id,zones,slots,warning,config,entries,matches,plan,select,apply});
})();
