(function(){
  'use strict';
  const data=window.AftertonePractices;
  if(!data)return;
  const $=id=>document.getElementById(id);
  const query=new URLSearchParams(location.search);
  let lang='en';
  try{const saved=localStorage.getItem('stw-aftertone-language');if(window.AftertoneLocales.languages.includes(saved))lang=saved;}catch{}
  if(window.AftertoneLocales.languages.includes(query.get('lang')))lang=query.get('lang');
  const copy={
    en:{title:'listening notes',intro:'A brief guide to each practice and the research behind it.',return:'return to aftertone',backTop:'back to the notes',listen:'listen',bowl:'bowl',binaural:'binaural',natural:'natural breathing',breath:'6 breaths / min',sources:'sources',sourcesIntro:'Original references for the notes above.',scope:'The bowl pitches, mixtures and session lengths are Springtime Wishes compositions. These exact sessions have not been tested as medical treatments.',bioTitle:'measured pulse',bioText:'With a compatible sensor, your measured pulse can shape the interval between bowl strikes. The breathing guide alone does not measure your body. This connection displays pulse; it does not diagnose stress or measure HRV.',technicalSources:'technical sources',indexLabel:'Listening practices',sourceLabel:'Source'},
    es:{title:'notas de escucha',intro:'Una guía breve de cada práctica y la investigación que la acompaña.',return:'volver a aftertone',backTop:'volver a las notas',listen:'escuchar',bowl:'cuenco',binaural:'binaural',natural:'respiración natural',breath:'6 respiraciones / min',sources:'sources',sourcesIntro:'Referencias originales de las notas anteriores.',scope:'Las afinaciones, mezclas y duraciones son composiciones de Springtime Wishes. Estas sesiones no se han evaluado como tratamientos médicos.',bioTitle:'pulso medido',bioText:'Con un sensor compatible, tu pulso medido puede marcar el intervalo entre golpes del cuenco. La guía de respiración por sí sola no mide tu cuerpo. La conexión muestra el pulso; no diagnostica estrés ni mide la variabilidad cardíaca.',technicalSources:'fuentes técnicas',indexLabel:'Prácticas de escucha',sourceLabel:'Fuente'}
  };
  const tr=(en,es=en)=>lang==='es'?es:window.AftertoneLocales.translate(lang,en);
  for(const code of ['ja','ko','fr']){
    const x=key=>window.AftertoneLocales.translate(code,key);
    copy[code]={title:x('research'),intro:x('notesPreview'),return:x('return to aftertone'),backTop:x('back to the notes'),listen:x('listen'),bowl:x('bowl'),binaural:x('binaural'),natural:x('naturalBreath'),breath:x('breathsPerMin'),sources:x('sources'),sourcesIntro:x('Original references for the notes above.'),scope:x('The bowl pitches, mixtures and session lengths are Springtime Wishes compositions. These exact sessions have not been tested as medical treatments.'),bioTitle:x('measured pulse'),bioText:x('With a compatible sensor, your measured pulse can shape the interval between bowl strikes. The breathing guide alone does not measure your body. This connection displays pulse; it does not diagnose stress or measure HRV.'),technicalSources:x('technical sources'),indexLabel:x('tableCaption'),sourceLabel:x('Source')};
  }
  const technical=[
    {id:'heart-rate',title:'Bluetooth SIG — Heart Rate Service',url:'https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html',note:{en:'The standard used to read a compatible sensor’s heart-rate signal.',es:'El estándar utilizado para leer la señal de pulso de un sensor compatible.'}},
    {id:'web-bluetooth',title:'Chrome — Web Bluetooth',url:'https://developer.chrome.com/docs/capabilities/bluetooth',note:{en:'Browser requirements for connecting to a Bluetooth device.',es:'Requisitos del navegador para conectar un dispositivo Bluetooth.'}}
  ];
  for(const item of technical)for(const code of ['ja','ko','fr'])item.note[code]=window.AftertoneLocales.translate(code,item.note.en);
  const sources=[...data.sources,...technical];
  const text=value=>typeof value==='string'?value:value?.[lang]||value?.en||'';
  const node=(tag,value,className)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(className)n.className=className;return n;};
  const instrumentUrl=id=>`../?lang=${lang}${id?'&practice='+id:''}${id?'#practicePlayer':'#practiceNavigator'}`;
  function render(){
    const t=copy[lang];document.documentElement.lang=lang;document.title=`Springtime Wishes — ${t.title}`;
    document.querySelectorAll('[data-copy]').forEach(n=>n.textContent=t[n.dataset.copy]);
    for(const code of window.AftertoneLocales.languages)$('language'+code.toUpperCase()).setAttribute('aria-pressed',String(lang===code));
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
      if(p.id==='steady')evidence=lang==='es'?'Sigue el ritmo suave de respiración. En un estudio, seis respiraciones por minuto aumentaron la variación natural entre latidos durante el ejercicio.':window.AftertoneLocales.translate(lang,'Follow the gentle breathing pace. In one study, six breaths a minute increased natural variation between heartbeats during the exercise.');
      body.append(node('p',evidence+' '+text(p.notes),'note-summary'));
      const actions=node('div',null,'note-actions'),listen=node('a',tr('open practice','abrir práctica'));listen.href=instrumentUrl(p.id);listen.dataset.listen=p.id;listen.setAttribute('aria-label',(lang==='es'?'Abrir práctica: ':lang==='en'?'Open practice: ':tr('open practice')+': ')+text(p.name));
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
  for(const code of window.AftertoneLocales.languages)$('language'+code.toUpperCase()).addEventListener('click',()=>{lang=code;render();revealHash();});
  window.addEventListener('hashchange',markCurrent);
  render();revealHash();
})();
