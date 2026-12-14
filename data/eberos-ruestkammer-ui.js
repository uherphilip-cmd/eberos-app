// Spiel-Charakter · Kombinierte Ansicht. Nur die beiden expliziten Dialogaktionen
// speichern Darstellungswünsche. Das Inventar liefert ausschließlich EbGear.view.
window.EbGearUI = (() => {
 'use strict';
 const dom=(tag,cls,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label!=null)e.textContent=label;return e};
 const button=(label,cls,fn)=>{const b=dom('button',cls,label);b.type='button';b.onclick=fn;return b};
 const image=(src,alt='')=>{const i=dom('img');i.src=src;i.alt=alt;return i};
 const symbol=(name)=>{
  const glyph=dom('span','rp-symbol');glyph.setAttribute('aria-hidden','true');
  const shapes={chest:'<path d="M8 3H5L2 8l4 2v10h12V10l4-2-3-5h-3c0 6-8 6-8 0Z"/><path d="M6 17h12M12 9v5"/>',face:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-10 16-10 16 0"/>',zoom:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',arrow:'<path d="m8 10 4 4 4-4"/>'};
  glyph.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';return glyph;
 };

 const glyphs={"Kopf":"M18 4A9 9 0 1 0 18 22A9 9 0 1 0 18 4ZM5 31Q18 22 31 31M13 13Q18 9 23 13M18 13V16","Schultern":"M2 25Q9 11 18 17Q27 11 34 25M8 25Q12 21 18 22Q24 21 28 25M18 6V12M13 8L15 12M23 8L21 12","Arme":"M24 3L14 17L9 32M30 7L20 21L15 33M15 10L8 16L6 24M11 16L20 21","Hände":"M18 32V21M18 24Q7 24 5 13M18 24Q29 24 31 13M18 22Q10 19 10 8M18 22Q26 19 26 8M18 21V4","Schild":"M30 6Q14 6 8 18Q14 30 30 30M29 12L19 18L29 24M4 13Q1 18 4 23","Mantel":"M5 31Q3 16 18 5Q33 16 31 31M10 29Q10 19 18 13Q26 19 26 29M18 13V25","Rumpf":"M18 3Q35 16 18 33Q1 16 18 3ZM18 10V25M13 16L18 21L23 16","Hüfte":"M3 11Q18 20 33 11M5 17Q18 29 31 17M18 11L23 17L18 23L13 17ZM18 25V31","Beine":"M6 32L11 19L18 5L25 19L30 32M13 31L18 16L23 31M14 6H22","Füße":"M3 28H33M5 22Q11 20 13 9M31 22Q25 20 23 9M13 23L18 16L23 23"};
const glyph=k=>'<span class="glyph" aria-hidden="true"><svg viewBox="0 0 36 36" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg></span>';
 const forms=['Männlich','Geschlechtsneutral','Weiblich'];
 const order=['Kopf','Mantel','Schultern','Rumpf','Arme','Hüfte','Hände','Beine','Schild','Füße'];
 const ref=(theme,form)=>'#form-'+theme+'-'+form;
 const useArt=(id,form)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 380 832'); svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(svg.namespaceURI,'use');
  if(id) use.id=id;
  use.dataset.rpForm=form;use.setAttribute('width','380');use.setAttribute('height','832');
  use.setAttribute('pointer-events','none');svg.append(use);return svg;
 };
 function openDialog(id,title,trigger){
  const dlg=dom('dialog','rp-portrait-view');
  dlg.id=id; dlg.setAttribute('aria-labelledby',id+'-title');
  const top=dom('div','rp-photo-head'),h2=dom('h2','',title);
  h2.id=id+'-title';
  const close=button('×','rp-photo-close',()=>dlg.close());
  close.setAttribute('aria-label','Schließen');
  top.append(h2,close);dlg.append(top);
  dlg.addEventListener('click',e=>{
   const r=dlg.getBoundingClientRect();
   if(e.target===dlg && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close();
  });
  dlg.addEventListener('close',()=>{
   dlg.remove();
   if(trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  document.body.append(dlg);return dlg;
 }
 function showPortrait(owner,trigger){
  const dlg=openDialog('rpPortrait',owner.name||'Charakterporträt',trigger);
  const pictures=galleryValue(owner.portrait),stage=dom('div','rp-photo-stage');
  const thumbs=dom('div','rp-photo-thumbs'),tools=dom('div','rp-photo-tools');
  const select=button('Als Porträt verwenden','rp-neutral',()=>{
   const entries=pictures.slice();
   entries.unshift(entries.splice(active,1)[0]);replace(entries);
  });
  let active=0;
  function show(i){
   active=i;
   const photo=pictures[i]; stage.replaceChildren();
   if(photo){
    stage.append(image(EberosWebmedien.detail(photo.src),photo.caption||owner.name||'Porträt'));
    if(photo.caption)stage.append(dom('span','',photo.caption));
   }else stage.append(dom('p','','Noch kein Porträt ausgewählt.'));
   select.hidden=!i;
   [...thumbs.children].forEach((t,n)=>t.setAttribute('aria-pressed',String(i===n)));
  }
  function replace(entries){
   if(!dlg.open||!trigger.isConnected)return;
   dlg.close();
   window.EbGear.setPortrait(owner,entries.map((pic,i)=>({...pic,position:i})),trigger);
  }
  if(pictures.length>1)pictures.forEach((v,i)=>{
   const t=button('','',()=>show(i));
   t.append(image(EberosWebmedien.detail(v.src),'Porträt '+(i+1)));thumbs.append(t);
  });
  show(0);
  tools.append(select,button(pictures.length?'Porträt ändern':'Porträt auswählen','rp-action',()=>{
   pickImage(src=>{if(src)replace([{src,id:uid(),position:0,caption:''},...pictures.slice(1)])});
  }));
  dlg.append(stage,thumbs,tools);dlg.showModal();
 }
 // Nur die Grafik wechseln. So behalten offene Dialoge, Slots und
 // Tastaturfokus ihren Zustand, wenn die Seite ihr Thema wechselt.
 function applyArt(container,theme){
  container.dataset.look=theme;
  for(const node of container.querySelectorAll('use[data-rp-form]')){
   const href=ref(theme,node.dataset.rpForm);
   if(node.getAttribute('href')!==href)node.setAttribute('href',href);
  }
  const pit=document.getElementById(ref(theme,1).slice(1))?.dataset.pit;
  container.style.setProperty('--figure-bg',pit||'var(--panel-bg)');
  container.style.setProperty('--figure-ink',THEMES[theme][COLOR_KEYS.indexOf('text')]);
  const diagram=container.querySelector('#rpFigure');
  if(diagram){
   diagram.dataset.theme=theme;
   container.setAttribute('aria-label',diagram.dataset.form+' · '+theme);
  }
 }
 new MutationObserver(()=>{
  const theme=window.EbGear.pageTheme();
  for(const element of document.querySelectorAll('.rp-figure-wrap,#rpLooks')){
   if(element.dataset.look!==theme)applyArt(element,theme);
  }
 }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

 function chooseForm(owner,look,trigger){
  const dlg=openDialog('rpLooks','Körperform',trigger);
  const tiles=dom('div','rp-tiles'),foot=dom('div','rp-look-foot');
  let form=look.form;
  const accept=button('Übernehmen','rp-action',()=>{
   dlg.close();
   if(trigger.isConnected)window.EbGear.setLook(owner,{form},trigger);
  });
  accept.id='accept';foot.append(button('Abbrechen','rp-neutral',()=>dlg.close()),accept);
  function select(index){
   form=index;
   [...tiles.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(form===i)));
  }
  forms.forEach((name,i)=>{
   const btn=button('','pick',()=>select(i));
   const label=dom('span','',name);
   if(i===1)label.replaceChildren('Geschlechts',dom('wbr'),'neutral');
   btn.append(useArt('',i),label);tiles.append(btn);
  });
  tiles.setAttribute('role','group');tiles.setAttribute('aria-label','Körperform');
  tiles.onkeydown=e=>{
   const i=[...tiles.children].indexOf(e.target),count=tiles.children.length;
   const k={ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:count-1}[e.key];
   if(k==null||i<0)return;
   e.preventDefault();const choice=tiles.children[(k+count)%count];
   choice.click();choice.focus({preventScroll:true});
  };
  dlg.append(tiles,foot);applyArt(dlg,window.EbGear.pageTheme());select(form);
  dlg.showModal();tiles.children[form].focus({preventScroll:true});
 }
 function ensureMenu(){
  const bar=document.querySelector('#app .topbar');
  if(!bar||bar.querySelector('.rp-menu'))return;
  const menu=button('Menü','rp-menu',()=>{
   menu.setAttribute('aria-expanded',String(bar.classList.toggle('rp-foldout')));
  });
  menu.setAttribute('aria-expanded','false');menu.append(symbol('arrow'));
  bar.querySelector('.stats')?.after(menu);
 }
 function panel(owner,name){
  ensureMenu();
  const look=window.EbGear.view(owner);
  const profile=dom('section','rp-profile rp-combo');
  profile.setAttribute('aria-label','Charakter und Ausrüstung');
  const notice=dom('div','rp-tip');notice.id='rpTip';notice.hidden=true;notice.setAttribute('role','tooltip');
  function tooltip(b,title,note){
   const t=profile.querySelector('.rp-tip');if(!t||document.querySelector("dialog[open]"))return;
   t.replaceChildren(dom('b','',title),dom('span','',note));t.hidden=false;b.setAttribute('aria-describedby',t.id);
   const r=b.getBoundingClientRect(),box=profile.getBoundingClientRect();
   const left=Math.min(box.width-t.offsetWidth-9,Math.max(7,r.left+r.width/2-box.left-t.offsetWidth/2));
   t.style.left=left+'px';
   const bottom=r.bottom-box.top+6;
   t.style.top=(bottom+t.offsetHeight<box.height-5?bottom:Math.max(7,r.top-box.top-t.offsetHeight-8))+'px';
  }
  function resetMark(){
   if(!profile)return;
   profile.querySelectorAll('.rp-hover').forEach(e=>e.classList.remove('rp-hover'));
   const t=profile.querySelector('.rp-tip');if(t)t.hidden=true;
   profile.querySelectorAll('[aria-describedby="rpTip"]').forEach(b=>b.removeAttribute('aria-describedby'));
  }
  function attachMark(target,show){
   target.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show()});
   target.addEventListener('pointerleave',resetMark);
   target.addEventListener('focus',()=>{if(target.matches(':focus-visible'))show()});
   target.addEventListener('blur',resetMark);
  }
  function action(id,cls,label,run){
   const b=button(label,cls,()=>{resetMark();run(b)});
   b.id=id;b.setAttribute('aria-haspopup','dialog');return b;
  }
  const open=(kind,key)=>btn=>window.EbGear.open(owner,kind,btn,key);
  const portrait=action('openPortrait','rp-portrait','',b=>showPortrait(owner,b));
  portrait.setAttribute('aria-label','Charakterporträt von '+name+' öffnen');
  const src=galleryValue(owner.portrait)[0]?.src;
  if(src)portrait.append(image(EberosWebmedien.detail(src),'Porträt von '+name),symbol('zoom'));
  else{
   portrait.classList.add('vacant');portrait.append(symbol('face'),dom('span','','Porträt wählen'));
  }
  const center=dom('div','rp-identity'),stats=dom('div','rp-numbers'),v=look.stats;
  const heading=dom('h1',name.length>23?'rp-long-name':name.length>10?'rp-medium-name':'',name);
  heading.title=name;
  center.append(dom('div','rp-label','Spiel-Charakter'),heading,stats);
  for(const [label,value] of [['Rüstung',v.p],['Blockbonus',v.b>0?'+'+v.b:v.b],['Am Körper',v.kg.toLocaleString('de-AT',{maximumFractionDigits:3})+' kg']]){
   const n=dom('span','',label+' ');n.append(dom('b','',value));stats.append(n);
  }
  const active=dom('div','rp-active-form');
  const formButton=action('openForms','rp-forms','',btn=>chooseForm(owner,look,btn));
  formButton.append(symbol('face'),dom('span','rp-form-name','Körperform'));
  formButton.dataset.choice=formButton.title=forms[look.form];
  formButton.setAttribute('aria-label','Körperform wählen · '+formButton.title);active.append(formButton);
  const controls=dom('div','rp-controls');
  const sets=action('openSets','rp-sets','',open('sets'));
  sets.title='Garnituren verwalten · '+look.set;
  sets.append(dom('span','','Garnitur'),dom('b','rp-set-name',look.set),symbol('arrow'));
  const room=action('openRoom','rp-action','Rüstkammer',open('room'));room.prepend(symbol('chest'));
  controls.append(sets,room);
  if(look.problems?.length){
   const review=action('rpReview','rp-review','Zuordnung prüfen ('+look.problems.length+')',open('room'));
   review.title=look.problems.join('\n');controls.append(review);
  }
  const board=dom('div','rp-board'),figure=dom('div','rp-figure-wrap');
  const svg=useArt('rpFigureArt',look.form);
  svg.id='rpFigure';svg.dataset.form=forms[look.form];
  figure.setAttribute('role','img');
  const targets=document.getElementById('rpTargets').cloneNode(true);
  targets.removeAttribute('id');svg.append(targets);figure.append(svg);
  applyArt(figure,look.styleName);
  board.setAttribute('role','group');board.setAttribute('aria-label','Ausrüstung nach Körperzone');board.append(figure);
  const ornaments=dom('div','rp-ornaments'),tokens=dom('div','rp-token-list'),gear=dom('div','rp-gear');
  gear.setAttribute('role','group');gear.setAttribute('aria-label','Schmuckplätze');
  const add=action('rpAddJewel','rp-new-jewel','+',open('newGem'));
  add.title='Schmuckplatz hinzufügen';add.setAttribute('aria-label',add.title);
  const occupied=look.gems.filter(g=>g.items.length).length,label=dom('div','rp-jewelry-title');
  label.append(dom('span','','Schmuck'),dom('small','rp-jewelry-count',occupied+' von '+look.gems.length));
  tokens.append(gear);ornaments.append(label,tokens,add);
  if(!look.gems.length)gear.append(dom('span','rp-naked','Platz hinzufügen'));
  // Bilder aus der Instanz haben Vorrang. Die Symbolfläche bleibt bei fehlenden Bildern lesbar.
  function miniature(box,item,key){
   const fallback=()=>{
    if(!item&&key)box.innerHTML=glyph(key);
    else if(!item)box.innerHTML='<svg aria-hidden="true" viewBox="0 0 42 42" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linejoin="round"><path d="M5 4Q8 16 19 18M37 4Q34 16 23 18M21 19l9 8-9 11-9-11ZM21 23l4 4-4 6-4-6Z"/><circle cx="21" cy="16.5" r="2.5"/></svg>';
    else box.append(dom('span','rp-monogram',Array.from(item.name||'◆')[0]?.toLocaleUpperCase('de')));
   };
   if(!item?.img)return fallback();
   const img=image(item.img);
   img.onerror=()=>{img.remove();fallback()};
   box.append(img);
  }
  function bind(btn,slot,title,part){
   const summary=slot.items.map(i=>i.name).join(', ')||'frei';
   btn.setAttribute('aria-label',title+' · '+summary+' · wechseln');
   const show=()=>{
    resetMark();
    if(part){
     for(const z of look.zones){
      if(z.key!==slot.key&&!z.items.some(i=>slot.items.some(s=>s.id===i.id)))continue;
      board.querySelector('[data-zone="'+z.key+'"]')?.classList.add('rp-hover');
      targets.querySelector('.part[data-z="'+z.key+'"]')?.classList.add('rp-hover');
     }
    }
    const detail=slot.items.length?slot.items.map(i=>slot.items.length>1?i.name+' · '+i.detail:i.detail).join(' / '):'Ausrüstung auswählen';
    tooltip(btn,title+' · '+summary,detail);
   };
   attachMark(btn,show);
   if(part){
    part.classList.toggle('on',slot.items.length>0);
    part.onpointerenter=e=>{if(e.pointerType==='mouse')show()};
    part.onpointerleave=resetMark;part.onclick=()=>btn.click();
   }
   if(slot.items.length>1)btn.append(dom('span','rp-count','+'+(slot.items.length-1)));
  }
  order.forEach((key,i)=>{
   const z=look.zones.find(s=>s.key===key)||{key,items:[]};
   const item=z.items[0];
   const btn=action('rp-slot-'+i,'rp-zone '+(i%2?'east':'west')+(item?' filled':' free'),'',open('slot',key));
   btn.dataset.zone=key;btn.style.gridRow=String(1+Math.floor(i/2));
   const box=dom('span','rp-piece'+(item?' rp-icon':''));miniature(box,item,key);
   const info=dom('span','rp-zone-text');
   info.append(dom('span','rp-zone-title',key),dom('span','rp-piece-name',item?.name||'Frei'));
   btn.append(box,info);bind(btn,z,key,targets.querySelector('.part[data-z="'+key+'"]'));
   board.append(btn);
  });
  look.gems.forEach(g=>{
   const item=g.items[0];
   const btn=action('rp-gem-'+g.id,'rp-gem '+(item?'rp-icon':'empty'),'',open('slot',g.id));
   btn.dataset.gemId=g.id;miniature(btn,item);bind(btn,g,g.name);gear.append(btn);
  });
  profile.addEventListener('keydown',e=>{if(e.key==='Escape')resetMark()});
  gear.addEventListener('scroll',resetMark,{passive:true});
  profile.append(portrait,center,active,ornaments,controls,board,notice);
  return profile;
 }
 return {panel};
})();
