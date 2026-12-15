/* Shared five-language copy; no audio or layout state. */
(function(){
  'use strict';
  const languages=['en','es','ja','ko','fr'];
  const packs=window.AftertoneLocales||{};
  const notes={"en":{"title":"listening notes","intro":"A brief guide to each practice and the research behind it.","return":"return to aftertone","backTop":"back to the notes","listen":"listen","bowl":"bowl","binaural":"binaural","natural":"natural breathing","breath":"6 breaths / min","sources":"sources","sourcesIntro":"Original references for the notes above.","scope":"The bowl pitches, mixtures and session lengths are Springtime Wishes compositions. These exact sessions have not been tested as medical treatments.","bioTitle":"measured pulse","bioText":"With a compatible sensor, your measured pulse can shape the interval between bowl strikes. The breathing guide alone does not measure your body. This connection displays pulse; it does not diagnose stress or measure HRV.","technicalSources":"technical sources","indexLabel":"Listening practices","sourceLabel":"Source","openPractice":"open practice","openPracticeLabel":"Open practice: "},"es":{"title":"notas de escucha","intro":"Una guía breve de cada práctica y la investigación que la acompaña.","return":"volver a aftertone","backTop":"volver a las notas","listen":"escuchar","bowl":"cuenco","binaural":"binaural","natural":"respiración natural","breath":"6 respiraciones / min","sources":"sources","sourcesIntro":"Referencias originales de las notas anteriores.","scope":"Las afinaciones, mezclas y duraciones son composiciones de Springtime Wishes. Estas sesiones no se han evaluado como tratamientos médicos.","bioTitle":"pulso medido","bioText":"Con un sensor compatible, tu pulso medido puede marcar el intervalo entre golpes del cuenco. La guía de respiración por sí sola no mide tu cuerpo. La conexión muestra el pulso; no diagnostica estrés ni mide la variabilidad cardíaca.","technicalSources":"fuentes técnicas","indexLabel":"Prácticas de escucha","sourceLabel":"Fuente","openPractice":"abrir práctica","openPracticeLabel":"Abrir práctica: "}};
  const technical={"en":{"heart-rate":"The standard used to read a compatible sensor’s heart-rate signal.","web-bluetooth":"Browser requirements for connecting to a Bluetooth device."},"es":{"heart-rate":"El estándar utilizado para leer la señal de pulso de un sensor compatible.","web-bluetooth":"Requisitos del navegador para conectar un dispositivo Bluetooth."}};
  const strings=window.AftertoneStrings;
  for(const lang of ['ja','ko','fr']){
    const pack=packs[lang];if(!pack)continue;
    strings[lang]=pack.ui;notes[lang]=pack.notes;technical[lang]=pack.technical;
    for(const p of window.AftertonePractices.programs){for(const [key,value] of Object.entries(pack.programs[p.id]))p[key][lang]=value;}
    for(const s of window.AftertonePractices.sources){for(const [key,value] of Object.entries(pack.sources[s.id]))s[key][lang]=value;}
  }
  const normalize=value=>({jp:'ja',kr:'ko'}[value]||value);
  const valid=value=>languages.includes(normalize(value))&&Boolean(strings[normalize(value)]);
  function initial(){
    const query=new URLSearchParams(location.search).get('lang');if(valid(query))return normalize(query);
    try{const saved=localStorage.getItem('stw-aftertone-language');if(valid(saved))return normalize(saved);}catch{}
    return 'en';
  }
  const t=(key,lang=window.AftertoneLanguage||'en')=>strings[lang]?.[key]||strings.en[key]||key;
  function apply(lang){
    lang=valid(lang)?normalize(lang):'en';window.AftertoneLanguage=lang;document.documentElement.lang=lang;
    const statuses=['audioError','helpStatus','saveStatus','channelStatus','bioMessage'].map(id=>{const el=document.getElementById(id);return {el,text:el?.textContent};});
    document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n,lang));
    document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria,lang)));
    const selector=document.getElementById('languageSelect');if(selector){selector.value=lang;selector.setAttribute('aria-label',t('language',lang));}
    for(const {el,text} of statuses){if(!el||!text)continue;for(const dict of Object.values(strings)){const key=Object.keys(dict).find(k=>dict[k]===text);if(key){el.textContent=t(key,lang);break;}}}
  }
  window.AftertoneI18n={languages,normalize,valid,initial,t,apply,notes,technical};
  apply(initial());
})();
