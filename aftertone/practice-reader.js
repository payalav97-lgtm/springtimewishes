(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const panel=$('practiceReader');
  if(!panel||!window.AftertonePractices)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let program=null,lang='en',opened=false,opener=null,closeTimer=0,motionSerial=0;
  const text=value=>typeof value==='string'?value:value?.[lang]||value?.en||'';
  const copy={en:{title:'listening notes',close:'Close practice notes',sources:'sources',region:'Practice explanation'},es:{title:'notas de escucha',close:'Cerrar notas de la práctica',sources:'sources',region:'Explicación de la práctica'}};
  for(const code of ['ja','ko','fr']){const tr=key=>window.AftertoneLocales.translate(code,key);copy[code]={title:tr('research'),close:tr('Close practice notes'),sources:tr('sources'),region:tr('Practice explanation')};}
  const node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
  function setPractice(next,language,options={}){
    const changed=program?.id!==next.id;program=next;lang=window.AftertoneLocales.languages.includes(language)?language:'en';
    $('readerKicker').textContent=copy[lang].title;
    $('readerTitle').textContent=text(program.name);
    $('readerPurpose').textContent=text(program.purpose);
    $('readerMix').textContent=options.mix||`${program.settings.frequency} Hz ${window.AftertoneStrings?.[lang]?.bowl||'bowl'}`;
    let evidence=text(program.evidence);
    if(program.id==='steady')evidence=lang==='es'?'Sigue el ritmo suave de respiración. En un estudio, seis respiraciones por minuto aumentaron la variación natural entre latidos durante el ejercicio.':window.AftertoneLocales.translate(lang,'Follow the gentle breathing pace. In one study, six breaths a minute increased natural variation between heartbeats during the exercise.');
    $('readerSummary').textContent=evidence+' '+text(program.notes);
    $('readerCustom').hidden=!options.custom;
    $('readerCustom').textContent=window.AftertoneStrings?.[lang]?.customNote||'';
    $('readerClose').setAttribute('aria-label',copy[lang].close);
    $('readerScroll').setAttribute('aria-label',copy[lang].region);
    $('readerSourcesLabel').textContent=copy[lang].sources;
    const list=$('readerSourceList');list.replaceChildren();
    for(const id of program.sourceIds){
      const source=window.AftertonePractices.sources.find(s=>s.id===id);if(!source)continue;
      const li=document.createElement('li'),a=node('a',source.title);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';
      li.append(a,node('p',text(source.note)));list.append(li);
    }
    if(changed){$('readerScroll').scrollTop=0;$('readerSources').open=false;}
  }
  function open({trigger,focus=false}={}){
    if(!program)return;
    if(trigger)opener=trigger;
    clearTimeout(closeTimer);const ticket=++motionSerial;
    opened=true;panel.hidden=false;panel.inert=false;panel.removeAttribute('aria-hidden');
    $('selectedSources').setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(opened&&ticket===motionSerial)panel.classList.add('is-open');}));
    if(focus)$('readerClose').focus({preventScroll:true});
  }
  function close({restoreFocus=true}={}){
    if(!opened)return;
    opened=false;const ticket=++motionSerial;clearTimeout(closeTimer);
    $('selectedSources').setAttribute('aria-expanded','false');
    if(restoreFocus){
      const target=[opener,$('selectedSources'),$('sessionStart')].find(n=>n?.isConnected&&n.getClientRects().length&&!n.closest('[hidden],[inert]'));
      target?.focus({preventScroll:true});
    }else if(panel.contains(document.activeElement))document.activeElement.blur();
    panel.inert=true;panel.setAttribute('aria-hidden','true');panel.classList.remove('is-open');
    const finish=()=>{if(!opened&&ticket===motionSerial)panel.hidden=true;};
    if(reduced.matches)finish();else closeTimer=setTimeout(finish,820);
  }
  $('readerClose').addEventListener('click',()=>close());
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!opened||$('soundHelp')?.open)return;
    event.preventDefault();event.stopPropagation();close();
  },true);
  for(const id of ['sleepDim','focus'])$(id)?.addEventListener('click',()=>close({restoreFocus:false}));
  window.AftertoneReader={setPractice,open,close,isOpen:()=>opened};
})();
