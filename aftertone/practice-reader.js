(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const panel=$('practiceReader');
  if(!panel||!window.AftertonePractices)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let program=null,lang='en',opened=false,opener=null,closeTimer=0,motionSerial=0;
  const text=value=>typeof value==='string'?value:value?.[lang]||value?.en||'';
  const i18n=window.AftertoneI18n;
  const t=key=>i18n.t(key,lang);
  const node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
  function setPractice(next,language,options={}){
    const changed=program?.id!==next.id;program=next;lang=i18n.valid(language)?i18n.normalize(language):'en';
    $('readerKicker').textContent=t('research');
    $('readerTitle').textContent=text(program.name);
    $('readerPurpose').textContent=text(program.purpose);
    $('readerMix').textContent=options.mix||`${program.settings.frequency} Hz ${t('bowl')}`;
    let evidence=text(program.evidence);
    if(program.id==='steady')evidence=t('steadyEvidence');
    $('readerSummary').textContent=evidence+' '+text(program.notes);
    $('readerCustom').hidden=!options.custom;
    $('readerCustom').textContent=window.AftertoneStrings?.[lang]?.customNote||'';
    $('readerClose').setAttribute('aria-label',t('closePracticeNotes'));
    $('readerScroll').setAttribute('aria-label',t('practiceExplanation'));
    $('readerSourcesLabel').textContent=t('sources');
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
