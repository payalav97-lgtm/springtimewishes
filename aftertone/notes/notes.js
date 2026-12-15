(function(){
  'use strict';
  const data=window.AftertonePractices;
  if(!data)return;
  const $=id=>document.getElementById(id);
  const query=new URLSearchParams(location.search);
  const i18n=window.AftertoneI18n;
  let lang=i18n.initial();
  const copy=i18n.notes;
  const technical=[
    {id:'heart-rate',title:'Bluetooth SIG — Heart Rate Service',url:'https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html',note:{en:'The standard used to read a compatible sensor’s heart-rate signal.',es:'El estándar utilizado para leer la señal de pulso de un sensor compatible.'}},
    {id:'web-bluetooth',title:'Chrome — Web Bluetooth',url:'https://developer.chrome.com/docs/capabilities/bluetooth',note:{en:'Browser requirements for connecting to a Bluetooth device.',es:'Requisitos del navegador para conectar un dispositivo Bluetooth.'}}
  ];
  for(const source of technical)for(const code of i18n.languages)source.note[code]=i18n.technical[code]?.[source.id]||i18n.technical.en[source.id];
  const sources=[...data.sources,...technical];
  const text=value=>typeof value==='string'?value:value?.[lang]||value?.en||'';
  const node=(tag,value,className)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(className)n.className=className;return n;};
  const instrumentUrl=id=>`../?lang=${lang}${id?'&practice='+id:''}${id?'#practicePlayer':'#practiceNavigator'}`;
  function render(){
    const t=copy[lang];i18n.apply(lang);document.title=`Springtime Wishes — ${t.title}`;
    document.querySelectorAll('[data-copy]').forEach(n=>n.textContent=t[n.dataset.copy]);
    document.querySelectorAll('.return-instrument').forEach(a=>a.href=instrumentUrl());
    const index=$('notesIndex'),practices=$('notesPractices');index.replaceChildren();practices.replaceChildren();index.setAttribute('aria-label',t.indexLabel);
    for(const p of data.programs){
      const jump=node('a',text(p.name),'italic');jump.href='#'+p.id;index.append(jump);
      const article=node('article',null,'note-practice');article.id=p.id;article.setAttribute('aria-labelledby','note-title-'+p.id);
      const heading=node('div',null,'note-heading'),title=node('h2',text(p.name),'italic');title.id='note-title-'+p.id;
      const mix=`${p.settings.frequency} Hz ${t.bowl}${p.binaural?' + '+p.binaural.beat+' Hz '+t.binaural:''} · ${p.minutes} min`;
      heading.append(title,node('p',text(p.purpose),'note-purpose'),node('p',mix,'note-meta'));
      if(!p.binaural)heading.append(node('p',p.breath?t.breath:t.natural,'note-meta'));
      const body=node('div',null,'note-body');
      let evidence=text(p.evidence);
      if(p.id==='steady')evidence=i18n.t('steadyEvidence',lang);
      body.append(node('p',evidence+' '+text(p.notes),'note-summary'));
      const actions=node('div',null,'note-actions'),listen=node('a',t.openPractice);listen.href=instrumentUrl(p.id);listen.dataset.listen=p.id;listen.setAttribute('aria-label',t.openPracticeLabel+text(p.name));
      const references=node('div',null,'note-references');references.append(node('span',t.sources));
      for(const id of p.sourceIds){const source=sources.find(s=>s.id===id);if(!source)continue;const number=sources.indexOf(source)+1;const ref=node('a',String(number));ref.href='#source-'+id;ref.setAttribute('aria-label',`${t.sourceLabel} ${number}: ${source.title}`);references.append(ref);}
      actions.append(listen,references);body.append(actions);article.append(heading,body);practices.append(article);
    }
    const list=$('notesSourceList');list.replaceChildren();
    for(const s of sources){const li=node('li');li.id='source-'+s.id;const a=node('a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a,node('p',text(s.note)));list.append(li);}
    try{localStorage.setItem('stw-aftertone-language',lang);}catch{}
    query.set('lang',lang);history.replaceState(null,'',location.pathname+'?'+query.toString()+location.hash);
    markCurrent();
  }
  function markCurrent(){document.querySelectorAll('#notesIndex a').forEach(a=>{if(a.hash===location.hash)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});}
  function revealHash(){const id=location.hash.slice(1);const target=id&&document.getElementById(id);if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}
  $('languageSelect').addEventListener('change',event=>{lang=i18n.normalize(event.target.value);render();revealHash();});
  window.addEventListener('hashchange',markCurrent);
  render();revealHash();
})();
