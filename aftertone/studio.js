(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const api=window.AftertoneInstrument;
  const data=window.AftertonePractices;
  if(!api||!data||!window.AftertoneSessionClock)return;
  const engine=api.engine;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lang='en';
  try{const saved=localStorage.getItem('stw-aftertone-language');if(window.AftertoneLocales.languages.includes(saved))lang=saved;}catch{}
  const pageQuery=new URLSearchParams(location.search);
  if(window.AftertoneLocales.languages.includes(pageQuery.get('lang')))lang=pageQuery.get('lang');
  const tr=(en,es=en)=>lang==='es'?es:window.AftertoneLocales.translate(lang,en);
  const t=key=>window.AftertoneStrings?.[lang]?.[key]||window.AftertoneStrings?.en?.[key]||key;
  const local=value=>typeof value==='string'?value:value?.[lang]||value?.en||'';
  const node=(tag,text,className)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(className)n.className=className;return n;};
  const controlValue=id=>Number($(id).value);
  const clock=new AftertoneSessionClock(180);
  let selected=data.programs[0],configured=false,custom=false,pending=false,startSerial=0,raf=0,lastSecond=-1,wakeLock=null,wakeSerial=0,audioGestureSerial=0;
  let applying=false,channelTesting=false,bio=null,pulseHistory=[],lastPulseStamp=null,signalMetrics=null;
  let sessionNotice='';
  const MIX_KEY='stw-aftertone-mix-v1';
  function time(ms){const seconds=Math.max(0,Math.ceil(ms/1000));return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
  function shortEvidence(p){return p.id==='sleep'?t('beforeSleep'):p.binaural?(p.id==='alpha'?(tr('preliminary evidence','evidencia preliminar')):(tr('exploratory listening','escucha exploratoria'))):p.breath?(tr('guided breathing','respiración guiada')):(tr('contemplative practice','práctica contemplativa'));}
  function mixText(p){return `${p.settings.frequency} Hz ${t('bowl')}${p.binaural?` + ${p.binaural.beat} Hz ${t('binaural')}`:''}`;}
  function updateRange(id,value){const input=$(id);input.value=String(value);input.parentElement.querySelector('output').textContent=input.value+input.dataset.unit;}
  function renderRows(){
    const body=$('practiceRows');body.replaceChildren();
    const shortcuts=$('practiceShortcuts');shortcuts.replaceChildren();
    for(const p of data.programs){
      const shortcut=node('button',local(p.name),'practice-shortcut italic');shortcut.type='button';shortcut.dataset.shortcut=p.id;shortcut.setAttribute('aria-pressed',String(p.id===selected.id));shortcut.setAttribute('aria-label',`${t('select')} ${local(p.name)}`);shortcut.addEventListener('click',()=>choose(p,true));shortcuts.append(shortcut);
      const row=node('tr');row.dataset.program=p.id;row.classList.toggle('selected',p.id===selected.id);
      const title=node('td');title.append(node('span',local(p.name),'practice-name italic'),node('span',local(p.purpose),'practice-purpose'));
      const sound=node('td');sound.append(node('span',`${p.settings.frequency} Hz ${t('bowl')}`,'sound-line'));
      if(p.binaural){sound.append(node('span',`${p.binaural.beat} Hz ${t('binaural')}`,'sound-line'),node('span',`L ${p.binaural.carrier-p.binaural.beat/2} / R ${p.binaural.carrier+p.binaural.beat/2} Hz`,'sound-detail'));}
      else sound.append(node('span',p.breath?t('breathsPerMin'):t('naturalBreath'),'sound-detail'));
      sound.append(node('span',shortEvidence(p),'row-evidence'));
      const attention=node('td',local(p.attention));attention.dataset.label=t('attention');
      const duration=node('td',`${p.minutes} min`);
      const action=node('td');const button=node('button',p.id===selected.id?t('selected'):t('select'),'select-practice');button.type='button';button.dataset.select=p.id;button.setAttribute('aria-pressed',String(p.id===selected.id));button.setAttribute('aria-label',`${t('select')} ${local(p.name)}`);button.addEventListener('click',()=>choose(p,true));action.append(button);
      row.append(title,sound,attention,duration,action);body.append(row);
    }
  }
  function renderSelected(){
    $('selectedTitle').textContent=local(selected.name);
    $('selectedKicker').textContent=custom?t('customized'):t('yourPractice');
    $('practiceInstruction').textContent=local(selected.instruction);
    $('selectedMix').textContent=custom?`${controlValue('frequency')} Hz ${t('bowl')}${$('binauralEnabled').checked?` + ${controlValue('beat')} Hz ${t('binaural')}`:''}`:mixText(selected);
    $('selectedEvidence').textContent=custom?t('customized'):shortEvidence(selected);
    $('selectedSources').href=`notes/?lang=${lang}#${selected.id}`;
    $('notesPageLink').href=`notes/?lang=${lang}`;
    $('openingDescription').textContent=local(selected.arrival);
    window.AftertoneReader?.setPractice(selected,lang,{mix:$('selectedMix').textContent,custom});
    $('sleepDim').hidden=selected.id!=='sleep';
    $('breathGuide').hidden=!selected.breath;
    $('focusBreath').hidden=!selected.breath||!clock.read(performance.now()).running;
    renderSession();renderBinaural();
  }
  function applyProgram(p){
    applying=true;api.setControls(p.settings);
    $('binauralEnabled').checked=Boolean(p.binaural);
    updateRange('carrier',p.binaural?.carrier||340);updateRange('beat',p.binaural?.beat||10);updateRange('binauralLevel',(p.binaural?.level??.25)*100);
    $('sessionDuration').value=String(p.minutes);clock.reset(p.minutes*60);
    $('pulseLink').checked=false;api.setPulsePace(null);api.holdAutomatic(false);
    api.setMode(false);applying=false;configured=true;custom=false;syncBinaural();
  }
  function choose(p,scroll=false){
    startSerial++;pending=false;clock.pause(performance.now());cancelAnimationFrame(raf);api.stop();releaseAwake();
    selected=p;applyProgram(p);sessionNotice='';lastSecond=-1;renderRows();renderSelected();
    if(scroll){$('practicePlayer').scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});$('practicePlayer').focus({preventScroll:true});}
  }
  function binauralSettings(){return {enabled:$('binauralEnabled').checked&&$('headphones').checked,carrier:controlValue('carrier'),beat:controlValue('beat'),level:controlValue('binauralLevel')/100};}
  function syncBinaural(){engine.setBinaural(binauralSettings());renderBinaural();}
  function renderBinaural(){
    const enabled=$('binauralEnabled').checked,confirmed=$('headphones').checked;
    const b=binauralSettings();$('channelValues').textContent=`L ${b.carrier-b.beat/2} Hz / R ${b.carrier+b.beat/2} Hz`;
    $('binauralSummary').textContent=enabled?`${b.beat} Hz ${t('binaural')}`:t('bowlOnly');
    $('binauralStatus').textContent=!enabled?t('binauralOff'):!confirmed?t('waitingHeadphones'):api.getState().listening?t('binauralOn'):t('binauralReady');
    $('headphoneConsent').hidden=!enabled;
    $('channelTest').disabled=!confirmed||channelTesting;
    const blocked=enabled&&!confirmed;
    $('sessionStart').disabled=pending||(blocked&&!clock.read(performance.now()).running);
    if(blocked&&!clock.completed)$('sessionMessage').textContent=t('headphonesRequired');
  }
  async function keepAwake(){const ticket=++wakeSerial;try{if(navigator.wakeLock&&!document.hidden){const lock=await navigator.wakeLock.request('screen');if(ticket===wakeSerial&&clock.read(performance.now()).running&&!document.hidden)wakeLock=lock;else lock.release().catch(()=>{});}}catch{}}
  function releaseAwake(){wakeSerial++;const lock=wakeLock;wakeLock=null;if(lock)lock.release().catch(()=>{});}
  async function startSession(){
    if(pending)return;
    const now=performance.now();if(clock.read(now).running){pauseSession();return;}
    if(!configured){const minutes=controlValue('sessionDuration');applyProgram(selected);$('sessionDuration').value=String(minutes);clock.reset(minutes*60);}
    if($('binauralEnabled').checked&&!$('headphones').checked){$('mixPanel').open=true;sessionNotice='headphonesRequired';renderSession();renderBinaural();return;}
    if(clock.completed)clock.reset(controlValue('sessionDuration')*60);
    const fresh=clock.read(performance.now()).elapsed===0;
    const ticket=++startSerial;pending=true;sessionNotice='';renderSession();
    syncBinaural();api.setMode(true);
    // This invocation reaches AudioContext.resume synchronously in the click.
    const activation=api.start(false);
    try{const ok=await activation;if(ticket!==startSerial||!ok){if(ticket===startSerial)sessionNotice='sessionAudioFailed';return;}api.playOpening(fresh?selected.opening:{duration:6,cues:[{type:'swell',at:0,level:.55,attack:1.5,hold:1,release:3.5,softness:.6}]});clock.start(performance.now());lastSecond=-1;keepAwake();cancelAnimationFrame(raf);raf=requestAnimationFrame(sessionFrame);if(fresh)window.AftertoneReader?.open({trigger:$('sessionStart')});}
    catch{sessionNotice='sessionAudioFailed';}
    finally{if(ticket===startSerial){pending=false;renderSession();renderBinaural();}}
  }
  function pauseSession(){startSerial++;pending=false;clock.pause(performance.now());cancelAnimationFrame(raf);sessionNotice='practicePaused';api.stop();releaseAwake();renderSession();}
  function resetSession(){startSerial++;pending=false;clock.reset(controlValue('sessionDuration')*60);cancelAnimationFrame(raf);sessionNotice='';api.stop();releaseAwake();renderSession();}
  function completeSession(now){clock.pause(now);clock.completed=true;cancelAnimationFrame(raf);sessionNotice='practiceEnded';api.stop({fadeSeconds:2});releaseAwake();renderSession();}
  function renderSession(now=performance.now()){
    const s=clock.read(now);$('sessionTime').textContent=time(s.remaining);
    $('sessionState').textContent=t(clock.completed?'complete':s.running?'running':s.elapsed>0?'paused':'ready');
    $('sessionStart').textContent=t(s.running?'pausePractice':clock.completed?'again':s.elapsed>0?'resumePractice':'beginPractice');
    $('sessionStart').setAttribute('aria-busy',String(pending));$('sessionReset').disabled=pending;
    $('sessionDuration').disabled=s.running||pending;
    $('sessionProgress').setAttribute('aria-valuenow',String(Math.round(s.progress*100)));$('sessionProgressFill').style.width=`${s.progress*100}%`;
    $('sessionMessage').textContent=sessionNotice?t(sessionNotice):custom?t('customNote'):t(selected.id==='sleep'?'bedtimeNote':'sleepNote');
    const blocked=$('binauralEnabled').checked&&!$('headphones').checked;
    $('sessionStart').disabled=pending||(blocked&&!s.running);
    if(blocked&&!s.running&&!clock.completed)$('sessionMessage').textContent=t('headphonesRequired');
    if(selected.breath){
      const cycle=selected.breath.inhale+selected.breath.exhale;
      const sec=(s.elapsed/1000)%cycle,inside=sec<selected.breath.inhale;
      const phase=inside?'inhale':'exhale';const left=inside?selected.breath.inhale-sec:cycle-sec;
      const amount=inside?sec/selected.breath.inhale:1-(sec-selected.breath.inhale)/selected.breath.exhale;
      $('breathDisc').style.transform=`scale(${reduced.matches?.78:.52+.48*amount})`;
      $('breathPhase').textContent=s.running?t(phase):t('followBreath');
      $('breathCount').textContent=s.running?`${Math.max(1,Math.ceil(left))} s`:'4 s / 6 s';
      $('focusBreath').hidden=!s.running;$('focusBreath').textContent=`${t(phase)} · ${Math.max(1,Math.ceil(left))}`;
    }else $('focusBreath').hidden=true;
  }
  function sessionFrame(now){const s=clock.read(now);if(!s.running)return;if(s.finished){completeSession(now);return;}const second=Math.floor(s.elapsed/1000);if(second!==lastSecond){lastSecond=second;renderSession(now);}else if(selected.breath&&!reduced.matches){const b=selected.breath,sec=(s.elapsed/1000)%(b.inhale+b.exhale),a=sec<b.inhale?sec/b.inhale:1-(sec-b.inhale)/b.exhale;$('breathDisc').style.transform=`scale(${.52+.48*a})`;}raf=requestAnimationFrame(sessionFrame);}
  $('sleepDim').addEventListener('click',()=>api.setFocus(true));
  $('focusPractices').addEventListener('click',()=>{api.setFocus(false);$('listeningIndex').scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});$('indexTitle').focus({preventScroll:true});});
  const staticCopy=[
    ['.return-index','return to index'],['.after-meta .small','fundamental'],['.object-label span','touch / resonance'],['#intervalControl .sr-only','Available in interval mode.'],['#closeHelp','close'],['#helpTitle','listening'],['#testAudio','activate sound'],['#soundHelp > p:not(.help-detail):not([id])','Tap below to activate the bowl. Then move slowly around its edge.'],['#soundHelp .help-detail','If you cannot hear it, raise your media volume and check where your phone is sending audio. You can also open this page directly in Safari or Chrome.']
  ];
  const staticAria=[...document.querySelectorAll('[aria-label]')].map(n=>[n,n.getAttribute('aria-label')]).filter(([n,key])=>window.AftertoneLocales.translations.ja[key]);
  function language(next){lang=next;window.AftertoneLanguage=lang;document.documentElement.lang=lang;
    document.querySelectorAll('[data-i18n]').forEach(n=>{n.textContent=t(n.dataset.i18n);});
    for(const code of window.AftertoneLocales.languages)$('language'+code.toUpperCase()).setAttribute('aria-pressed',String(lang===code));
    const labels={frequency:tr('frequency','frecuencia'),interval:tr('interval','intervalo'),force:tr('intensity','intensidad'),resonance:tr('resonance','resonancia'),space:tr('space','espacio'),echo:tr('echo','eco'),volume:tr('volume','volumen')};
    for(const [id,label] of Object.entries(labels)){$(id).labels[0].firstChild.textContent=label+' ';}
    $('strike').textContent=tr('strike bowl','tocar cuenco');$('touchMode').textContent=tr('touch','tacto');$('autoMode').textContent=tr('interval','intervalo');$('focus').textContent=tr('hide interface','ocultar interfaz');$('focusReturn').textContent=tr('show interface','mostrar interfaz');$('help').textContent=tr('no sound?','¿sin sonido?');
    document.querySelector('.subtext').textContent=tr('A single metallic bowl. Listen to the sound as it leaves the object.','Un solo cuenco metálico. Escucha el sonido mientras abandona el objeto.');
    for(const [selector,key] of staticCopy){const n=document.querySelector(selector);if(n)n.textContent=window.AftertoneLocales.translate(lang,key);}
    const objectLabel=document.querySelector('.object-label');if(objectLabel?.firstChild)objectLabel.firstChild.textContent=window.AftertoneLocales.translate(lang,'blackened metal');
    for(const [n,key] of staticAria)n.setAttribute('aria-label',window.AftertoneLocales.translate(lang,key));
    $('mixName').placeholder=tr('my mix','mi mezcla');$('pulsePlot').setAttribute('aria-label',t('pulseGraphLabel'));
    renderRows();renderSelected();renderSaved();renderBio(signalMetrics);api.refresh();
    try{localStorage.setItem('stw-aftertone-language',lang);}catch{}
    pageQuery.set('lang',lang);history.replaceState(history.state,'',location.pathname+'?'+pageQuery.toString()+location.hash);
  }
  function readSaved(){try{const raw=localStorage.getItem(MIX_KEY);if(!raw||raw.length>12000)return null;const s=JSON.parse(raw);return s.version===1&&s.settings&&typeof s.name==='string'?s:null;}catch{return null;}}
  function renderSaved(){const saved=readSaved();$('loadMix').disabled=!saved;$('clearMix').disabled=!saved;}
  function saveMix(){
    const settings={};for(const id of ['frequency','interval','force','resonance','space','echo','volume'])settings[id]=controlValue(id);
    const saved={version:1,name:$('mixName').value.trim().slice(0,40)||(tr('my mix','mi mezcla')),programId:selected.id,settings,binaural:{...binauralSettings(),enabled:$('binauralEnabled').checked},minutes:controlValue('sessionDuration')};
    try{localStorage.setItem(MIX_KEY,JSON.stringify(saved));$('saveStatus').textContent=t('saved');renderSaved();}catch{$('saveStatus').textContent=t('saveUnavailable');}
  }
  function loadMix(){const s=readSaved();if(!s){$('saveStatus').textContent=t('noSaved');return;}choose(data.programs.find(p=>p.id===s.programId)||data.programs[0]);applying=true;const settings={};for(const key of ['frequency','interval','force','resonance','space','echo','volume'])if(Number.isFinite(s.settings[key]))settings[key]=s.settings[key];api.setControls(settings);if(s.binaural){$('binauralEnabled').checked=Boolean(s.binaural.enabled);updateRange('carrier',s.binaural.carrier);updateRange('beat',s.binaural.beat);updateRange('binauralLevel',s.binaural.level*100);}const minutes=[3,5,6,8,10,15,20,30].includes(s.minutes)?s.minutes:selected.minutes;$('sessionDuration').value=String(minutes);clock.reset(minutes*60);$('mixName').value=s.name.slice(0,40);applying=false;custom=true;configured=true;syncBinaural();renderSelected();$('saveStatus').textContent=t('loaded');}
  function clearMix(){try{localStorage.removeItem(MIX_KEY);$('saveStatus').textContent=t('cleared');renderSaved();}catch{$('saveStatus').textContent=t('saveUnavailable');}}
  function renderBio(metrics){
    const m=metrics||bio?.getMetrics()||{supported:false,connected:false,heartRate:null,stale:true};signalMetrics=m;
    const fresh=m.connected&&!m.stale&&Number.isFinite(m.heartRate);
    $('pulseValue').textContent=fresh?String(m.heartRate):'—';$('signalStatus').textContent=t(fresh?'sensorLive':m.connected?'sensorStale':'noSignal');
    $('bioBadge').textContent=t(fresh?'sensorLive':'sensorNeeded');$('connectSensor').disabled=!m.supported||m.connected||m.state==='connecting';$('disconnectSensor').disabled=!m.connected&&m.state!=='connecting';$('pulseLink').disabled=!m.connected;
    $('bioCompatibility').textContent=t(m.supported?'sensorAvailable':'sensorUnsupported');
    if(!m.connected&&$('pulseLink').checked){$('pulseLink').checked=false;api.setPulsePace(null);api.holdAutomatic(false);$('bioMessage').textContent=t('sensorDisconnected');}
    if($('pulseLink').checked){api.holdAutomatic(!fresh);api.setPulsePace(fresh?720/m.heartRate:null);$('bioMessage').textContent=t(fresh?'pulseLinked':'pulseWaiting');}
    if(fresh&&m.lastSeenMs!==lastPulseStamp){lastPulseStamp=m.lastSeenMs;pulseHistory.push(m.heartRate);if(pulseHistory.length>60)pulseHistory.shift();}
    if(!m.connected){pulseHistory=[];lastPulseStamp=null;}
    if(!fresh){$('pulsePath').setAttribute('d','');return;}
    const lo=Math.min(...pulseHistory)-5,hi=Math.max(...pulseHistory)+5;
    const d=pulseHistory.map((v,i)=>`${i?'L':'M'}${(i/Math.max(1,pulseHistory.length-1)*490+5).toFixed(1)},${(70-(v-lo)/(hi-lo)*60).toFixed(1)}`).join(' ');$('pulsePath').setAttribute('d',d);
  }
  if(window.AftertoneBiofeedback){bio=new AftertoneBiofeedback({onUpdate:renderBio,onState:()=>{if(bio)renderBio(bio.getMetrics());},onError:()=>{$('bioMessage').textContent=t('sensorError');}});}
  $('connectSensor').addEventListener('click',()=>{if(!bio)return;const pendingConnection=bio.connect();$('bioMessage').textContent=t('sensorConnecting');Promise.resolve(pendingConnection).then(()=>{renderBio(bio.getMetrics());if(bio.getMetrics().connected)$('bioMessage').textContent=t('pulseUnlinked');}).catch(()=>{$('bioMessage').textContent=t('sensorError');renderBio(bio.getMetrics());});});
  $('disconnectSensor').addEventListener('click',()=>{bio?.disconnect();$('bioMessage').textContent=t('sensorDisconnected');renderBio(bio?.getMetrics());});
  $('pulseLink').addEventListener('change',()=>{if($('pulseLink').checked){const m=bio?.getMetrics();if(!m?.connected){$('pulseLink').checked=false;$('bioMessage').textContent=t('pulseConnectToLink');return;}api.setMode(true);renderBio(m);}else{api.setPulsePace(null);api.holdAutomatic(false);$('bioMessage').textContent=t('pulseUnlinked');}});
  $('sessionStart').addEventListener('click',startSession);$('sessionReset').addEventListener('click',resetSession);$('sessionDuration').addEventListener('change',()=>{clock.reset(controlValue('sessionDuration')*60);sessionNotice='';renderSession();});
  $('selectedSources').addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!window.AftertoneReader)return;event.preventDefault();window.AftertoneReader.open({trigger:event.currentTarget,focus:true});});
  $('notesPageLink').addEventListener('click',event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!window.AftertoneReader||!api.getState().listening)return;event.preventDefault();window.AftertoneReader.open({trigger:event.currentTarget,focus:true});});
  for(const id of ['carrier','beat','binauralLevel'])$(id).addEventListener('input',()=>{updateRange(id,controlValue(id));custom=true;configured=true;syncBinaural();renderSelected();});
  $('binauralEnabled').addEventListener('change',()=>{custom=true;configured=true;syncBinaural();renderSelected();});
  $('headphones').addEventListener('change',()=>{syncBinaural();if(!$('headphones').checked&&$('binauralEnabled').checked&&clock.read(performance.now()).running)pauseSession();renderSession();renderBinaural();});
  $('channelTest').addEventListener('click',()=>{if(channelTesting||!$('headphones').checked)return;const alreadyListening=api.getState().listening,sessionTicket=startSerial,gestureTicket=audioGestureSerial;channelTesting=true;$('channelStatus').textContent=t('channelTesting');renderBinaural();const unlocked=api.start(false);Promise.resolve(unlocked).then(ok=>ok?engine.testChannels():false).then(ok=>{$('channelStatus').textContent=t(ok?'channelDone':'channelFailed');}).catch(()=>{$('channelStatus').textContent=t('channelFailed');}).finally(()=>{channelTesting=false;if(!alreadyListening&&sessionTicket===startSerial&&gestureTicket===audioGestureSerial&&!clock.read(performance.now()).running)api.stop();renderBinaural();});});
  for(const id of ['begin','strike','focusStop','testAudio'])$(id).addEventListener('click',()=>{audioGestureSerial++;});
  $('instrument').addEventListener('pointerdown',()=>{audioGestureSerial++;});$('instrument').addEventListener('keydown',()=>{audioGestureSerial++;});
  document.querySelectorAll('.parameters input').forEach(input=>input.addEventListener('input',()=>{if(!applying){custom=true;configured=true;renderSelected();}}));
  for(const code of window.AftertoneLocales.languages)$('language'+code.toUpperCase()).addEventListener('click',()=>language(code));
  $('saveMix').addEventListener('click',saveMix);$('loadMix').addEventListener('click',loadMix);$('clearMix').addEventListener('click',clearMix);
  window.addEventListener('aftertone:state',event=>{if(!event.detail.listening&&!event.detail.starting&&clock.read(performance.now()).running){clock.pause(performance.now());cancelAnimationFrame(raf);sessionNotice='practicePaused';releaseAwake();renderSession();}renderBinaural();});
  window.addEventListener('aftertone:stop',()=>{if(pending){startSerial++;pending=false;sessionNotice='practicePaused';renderSession();}});
  window.addEventListener('aftertone:mode',event=>{if(!event.detail.auto&&$('pulseLink').checked){$('pulseLink').checked=false;api.setPulsePace(null);api.holdAutomatic(false);renderBio(bio?.getMetrics());}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){bio?.disconnect();releaseAwake();if(pending||clock.read(performance.now()).running)pauseSession();}});
  window.addEventListener('pagehide',()=>{bio?.disconnect();releaseAwake();});
  setInterval(()=>{if(bio&&!document.hidden)renderBio(bio.getMetrics());},750);
  language(lang);
  const linkedPractice=data.programs.find(p=>p.id===pageQuery.get('practice'));
  if(linkedPractice){choose(linkedPractice);if(location.hash==='#practicePlayer')requestAnimationFrame(()=>$('practicePlayer').scrollIntoView({block:'start'}));}
})();
