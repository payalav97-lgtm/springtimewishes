(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const el={begin:$('begin'),strike:$('strike'),instrument:$('instrument'),art:$('bowlArt'),hint:$('gestureHint'),error:$('audioError'),state:$('playstate'),svg:$('rimVisual'),guide:$('rimGuide'),ring:$('resonanceRing'),point:$('contactPoint')};
  if(!window.AftertoneAudio||!window.AftertoneGesture){el.error.hidden=false;el.error.textContent=window.AftertoneI18n.t('instrumentLoadFailed');return;}
  const G=window.AftertoneGesture;
  const tracker=new G.Tracker();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width:760px)');
  const tr=key=>window.AftertoneI18n.t(key);
  let listening=false,starting=false,activation=null,generation=0,auto=false,pointer=null,keySinging=false;
  let pulseInterval=null,autoHold=false,openingHoldUntil=0;
  let sessionDeadline=null,backgroundTimer=0;
  let shape=null,elapsedStart=0,nextHit=0,frameId=0,lastStatus='',lastCue=-Infinity,lastClock=-1;
  let metrics={rms:0,peak:0,energy:0};
  let qaBusy=false;
  const engine=new AftertoneAudio({
    onState:state=>{
      if(state==='suspended'&&starting)return;
      if(['suspended','interrupted','closed','blocked','error'].includes(state)){
        if(listening||starting){listening=false;starting=false;activation=null;generation++;sessionDeadline=null;stopBackground();releaseGesture();cancelAnimationFrame(frameId);updateUI();setStatus(state==='interrupted'?'tap to resume':'sound off');}
      }
    },
    onError:error=>showError(error)
  });
  const get=id=>Number($(id).value);
  function params(){return {frequency:get('frequency'),volume:get('volume')/100,resonance:get('resonance'),space:get('space')/100,echo:get('echo')/100,force:get('force')/100};}
  function showError(error){
    el.error.hidden=false;
    const sampleProblem=/sample|recording|fetch|decode|load/i.test(error?.message||'');
    el.error.textContent=tr(sampleProblem?'recordingLoadFailed':'audioRetry');
    $('helpStatus').textContent=tr(sampleProblem?'recordingNeedsLoad':'soundNeedsTap');
    if(new URLSearchParams(location.search).has('qa')){
      const diagnostics=$('qaMetrics');
      if(diagnostics)diagnostics.textContent=JSON.stringify({error:error?.message||String(error),...engine.getMetrics()},null,2);
    }
  }
  function setStatus(text){const keys={'sound off':'soundOff','listening':'running','resonating':'resonating','singing':'singing','tap to resume':'tapToResume'};const value=keys[text]?tr(keys[text]):text;if(value!==lastStatus){lastStatus=value;el.state.textContent=value;}}
  function updateUI(){
    document.body.classList.toggle('ready',listening);
    el.begin.textContent=starting?tr('activatingSound'):listening?tr('endListening'):tr('beginListening');
    el.begin.setAttribute('aria-busy',String(starting));
    if(!listening&&!starting)setStatus('sound off');
    el.hint.textContent=starting?tr('hintStarting'):!listening?tr('hintIdle'):auto?tr('hintInterval'):tr('hintPlaying');
    $('focusStop').textContent=listening?tr('endListening'):tr('beginListening');
    window.dispatchEvent(new CustomEvent('aftertone:state',{detail:{listening,starting,auto}}));
  }
  function ensureListening(cue=false){
    if(listening){if(cue)strike();return Promise.resolve(true);}
    if(activation)return activation;
    const ticket=++generation;
    starting=true;el.error.hidden=true;updateUI();
    engine.setParameters(params());
    // This call must remain synchronous within the real activation event.
    let unlock;
    try{unlock=engine.unlock();}catch(error){starting=false;showError(error);updateUI();return Promise.resolve(false);}
    const promise=Promise.resolve(unlock).then(ok=>{
      if(ticket!==generation||ok===false)return false;
      listening=true;starting=false;elapsedStart=performance.now();lastClock=-1;nextHit=performance.now()+get('interval')*1000;
      updateUI();setStatus('listening');
      if(cue)strike();
      cancelAnimationFrame(frameId);
      if(document.hidden)scheduleBackground();else frameId=requestAnimationFrame(frame);
      return true;
    }).catch(error=>{if(ticket===generation){listening=false;starting=false;showError(error);updateUI();}return false;}).finally(()=>{if(activation===promise)activation=null;});
    activation=promise;return promise;
  }
  function stop(immediate=false,fadeSeconds){
    generation++;activation=null;starting=false;listening=false;
    openingHoldUntil=0;sessionDeadline=null;stopBackground();
    releaseGesture();keySinging=false;cancelAnimationFrame(frameId);
    engine.silence({immediate,fadeSeconds});
    window.dispatchEvent(new CustomEvent('aftertone:stop'));
    updateUI();setStatus('sound off');draw(0);
  }
  function strike(){if(!listening)return;engine.strike(get('force')/100);lastCue=performance.now();nextHit=performance.now()+(pulseInterval??get('interval'))*1000;setStatus('resonating');}
  function activateStrike(){ensureListening(false).then(ok=>{if(ok)strike();});}
  el.begin.addEventListener('click',()=>{if(listening||starting)stop();else ensureListening(true);});
  el.strike.addEventListener('click',activateStrike);
  $('focusStop').addEventListener('click',()=>{if(listening||starting)stop();else ensureListening(true);});
  function geometry(){
    const rect=el.art.getBoundingClientRect();
    shape=G.geometry(rect.width,rect.height,narrow.matches);
    el.svg.setAttribute('viewBox',`0 0 ${rect.width} ${rect.height}`);
    [el.guide,el.ring].forEach(node=>{for(const k of ['cx','cy','rx','ry'])node.setAttribute(k,shape[k]);});
  }
  function at(event){const rect=el.art.getBoundingClientRect();return G.position(event.clientX-rect.left,event.clientY-rect.top,shape);}
  function releaseGesture(){
    const id=pointer?.id;pointer=null;tracker.reset();
    engine.setRubbing({contact:0,speed:0,pressure:0,angle:0});
    if(id!=null&&el.instrument.hasPointerCapture?.(id)){try{el.instrument.releasePointerCapture(id);}catch{}}
    el.point.style.opacity='0';
  }
  el.instrument.addEventListener('pointerdown',event=>{
    if(event.button!==0||pointer||qaBusy)return;
    event.preventDefault();geometry();
    const p=at(event);
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,travel:0,time:performance.now()};
    tracker.begin(p,performance.now());
    try{el.instrument.setPointerCapture(event.pointerId);}catch{}
    ensureListening(false);
  });
  el.instrument.addEventListener('pointermove',event=>{
    if(!pointer||pointer.id!==event.pointerId)return;
    event.preventDefault();
    const samples=typeof event.getCoalescedEvents==='function'?event.getCoalescedEvents():[];
    for(const e of (samples.length?samples:[event])){
      if(!pointer)break;
      pointer.travel+=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);pointer.x=e.clientX;pointer.y=e.clientY;
      tracker.move(at(e),e.timeStamp||performance.now());
    }
    if(tracker.travel>.12)document.body.classList.add('has-touched');
  });
  el.instrument.addEventListener('pointerup',event=>{
    if(!pointer||pointer.id!==event.pointerId)return;
    event.preventDefault();
    const tapped=pointer.travel<14&&performance.now()-pointer.time<600;
    releaseGesture();
    if(tapped)activateStrike();
  });
  el.instrument.addEventListener('pointercancel',releaseGesture);
  el.instrument.addEventListener('lostpointercapture',()=>{if(pointer)releaseGesture();});
  el.instrument.addEventListener('contextmenu',event=>event.preventDefault());
  el.instrument.addEventListener('keydown',event=>{
    if(event.code==='Space'||event.code==='Enter'){event.preventDefault();if(!event.repeat)activateStrike();}
    if(event.code==='ArrowLeft'||event.code==='ArrowRight'){event.preventDefault();if(!event.repeat){keySinging=true;document.body.classList.add('has-touched');ensureListening(false);}}
    if(event.code==='Escape'){event.preventDefault();stop();}
  });
  const releaseKeys=()=>{keySinging=false;engine.setRubbing({contact:0,speed:0,pressure:0,angle:0});};
  window.addEventListener('keyup',event=>{if(event.code==='ArrowLeft'||event.code==='ArrowRight')releaseKeys();});
  el.instrument.addEventListener('blur',releaseKeys);
  function frame(now){
    if(!listening)return;
    if(!qaBusy){
      const signal=keySinging?{contact:1,speed:1.8,pressure:.55,angle:now*.0018}:pointer?tracker.sample(now):{contact:0,speed:0,pressure:0,angle:0};
      engine.setRubbing(signal);
      if(auto&&!autoHold&&!engine.hasPracticeBed()&&now>=nextHit&&now>=openingHoldUntil&&!pointer&&!keySinging)strike();
    }
    metrics=engine.getMetrics();
    const seconds=Math.floor((now-elapsedStart)/1000);
    if(seconds!==lastClock){lastClock=seconds;$('elapsed').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
    const signal=pointer?tracker.sample(now):null;
    if(keySinging||(signal&&signal.contact>.05&&signal.speed>.10))setStatus('singing');
    else if((metrics.rms||0)>.001||now-lastCue<1400)setStatus('resonating');else setStatus('listening');
    draw(now);updateQA(now);frameId=requestAnimationFrame(frame);
  }
  function draw(now){
    if(!shape)return;
    const level=motion.matches?0:Math.min(.25,(metrics.rms||0)*1.4+(metrics.energy||0)*.16);
    el.ring.style.opacity=listening?String(level):'0';
    if(pointer){
      const s=tracker.sample(now);el.point.setAttribute('cx',shape.cx+Math.cos(s.angle)*shape.rx);el.point.setAttribute('cy',shape.cy+Math.sin(s.angle)*shape.ry);el.point.style.opacity=String(s.contact>.05?.35+s.contact*.4:0);
    }else el.point.style.opacity='0';
  }
  function changeMode(next){
    if(document.hidden)stopBackground();
    auto=next;$('touchMode').setAttribute('aria-pressed',String(!auto));$('autoMode').setAttribute('aria-pressed',String(auto));$('interval').disabled=!auto;nextHit=performance.now()+get('interval')*1000;updateUI();
    window.dispatchEvent(new CustomEvent('aftertone:mode',{detail:{auto}}));
    refreshBackground();
  }
  $('touchMode').addEventListener('click',()=>changeMode(false));$('autoMode').addEventListener('click',()=>changeMode(true));
  document.querySelectorAll('.parameters input[type=range]').forEach(input=>input.addEventListener('input',()=>{
    input.parentElement.querySelector('output').textContent=input.value+input.dataset.unit;
    $('afterHz').textContent=get('frequency')+' Hz';
    if(input.id==='interval'){nextHit=performance.now()+get('interval')*1000;refreshBackground();}
    engine.setParameters(params());
  }));
  function focus(next){document.body.classList.toggle('focus',next);$('focus').setAttribute('aria-pressed',String(next));document.querySelector('.focus-tools').hidden=!next;releaseGesture();if(next){window.scrollTo({top:0,behavior:'instant'});el.instrument.focus({preventScroll:true});}else $('focus').focus({preventScroll:true});}
  $('focus').addEventListener('click',()=>focus(true));$('focusReturn').addEventListener('click',()=>focus(false));
  $('help').addEventListener('click',()=>{$('soundHelp').showModal();$('helpStatus').textContent='';});
  $('closeHelp').addEventListener('click',()=>$('soundHelp').close());
  $('soundHelp').addEventListener('click',event=>{if(event.target===$('soundHelp')){const r=$('soundHelp').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('soundHelp').close();}});
  $('testAudio').addEventListener('click',()=>{ensureListening(false).then(ok=>{if(ok){strike();$('helpStatus').textContent=tr('helpPlaying');}});});
  // requestAnimationFrame is a visual clock only; it stops in a hidden tab.
  function stopBackground(){
    clearInterval(backgroundTimer);backgroundTimer=0;
    const next=engine.clearBackground(true);
    if(next!==null)nextHit=performance.now()+next*1000;
  }
  function scheduleBackground(){
    if(!document.hidden||!listening||!auto||autoHold||qaBusy||engine.hasPracticeBed())return;
    const now=performance.now(),remaining=sessionDeadline===null?300000:Math.max(0,sessionDeadline-Date.now());
    if(!remaining)return;
    const interval=Math.max(1,(pulseInterval??get('interval'))||15)*1000,until=now+remaining;
    let cue=Math.max(now+50,nextHit,openingHoldUntil);
    for(;cue<until;cue+=interval){
      if(!engine.scheduleBackgroundStrike((cue-now)/1000,get('force')/100))break;
    }
    nextHit=cue;
    if(sessionDeadline===null&&!backgroundTimer)backgroundTimer=setInterval(scheduleBackground,60000);
  }
  function refreshBackground(){
    if(engine.hasPracticeBed()){engine.setPracticeCadence(pulseInterval??get('interval'),auto&&!autoHold);return;}
    if(!document.hidden)return;
    stopBackground();scheduleBackground();
  }
  function hide(){
    releaseGesture();releaseKeys();cancelAnimationFrame(frameId);
    if(document.hidden){
      // Release optional sensor before scheduling the fixed interval.
      Promise.resolve().then(()=>{if(document.hidden)scheduleBackground();});
    }else{
      stopBackground();
      if(listening){nextHit=Math.max(performance.now()+50,nextHit);frameId=requestAnimationFrame(frame);}
    }
  }
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('pagehide',()=>stop(true));
  window.addEventListener('blur',()=>{releaseGesture();releaseKeys();});
  window.addEventListener('resize',()=>{releaseGesture();geometry();});
  if(window.ResizeObserver)new ResizeObserver(geometry).observe(el.art);
  geometry();engine.setParameters(params());updateUI();
  window.AftertoneInstrument={
    engine,start:ensureListening,
    stop:(options={})=>stop(Boolean(options.immediate),options.fadeSeconds),
    strike,setMode:changeMode,
    playOpening(profile){if(!listening)return 0;const duration=engine.playOpening(profile);const now=performance.now();openingHoldUntil=now+duration*1000;nextHit=Math.max(openingHoldUntil,now+(pulseInterval??get('interval'))*1000);return duration;},
    getState:()=>({listening,starting,auto,parameters:params()}),
    refresh:()=>{lastStatus='';updateUI();},
    setControls(values){for(const [id,value] of Object.entries(values)){const input=$(id);if(!input||!input.matches('.parameters input'))continue;input.value=String(value);input.parentElement.querySelector('output').textContent=input.value+input.dataset.unit;}$('afterHz').textContent=get('frequency')+' Hz';engine.setParameters(params());},
    setPulsePace(seconds){pulseInterval=Number.isFinite(seconds)?Math.max(5,Math.min(40,seconds)):null;refreshBackground();},
    holdAutomatic(hold){autoHold=Boolean(hold);refreshBackground();},
    setSessionRemaining(ms){sessionDeadline=Date.now()+Math.max(0,ms);engine.setSessionLimit(Math.max(0,ms)/1000);refreshBackground();},
    setFocus:focus
  };

  // Explicit engineering view; absent from the normal listening experience.
  let qaPanel=null,qaMetrics=null,qaLast=0;
  if(new URLSearchParams(location.search).has('qa')){
    qaPanel=document.createElement('aside');qaPanel.className='qa-panel';qaPanel.innerHTML='<strong>Audio verification</strong><pre id="qaMetrics">not started</pre><button id="qaRun">Run sound checks</button><button id="qaOpenings">Check meditation openings</button><button id="qaDismiss">Hide diagnostics</button><pre id="qaResults"></pre>';document.body.appendChild(qaPanel);qaMetrics=$('qaMetrics');
    $('qaDismiss').onclick=()=>qaPanel.hidden=true;
    $('qaRun').onclick=runChecks;
    $('qaOpenings').onclick=runOpeningChecks;
  }
  function updateQA(now){if(qaMetrics&&now-qaLast>300){qaLast=now;qaMetrics.textContent=JSON.stringify({...metrics,gesture:pointer?tracker.sample(now):null,geometry:shape,viewport:{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}},null,2);}}
  async function runChecks(){
    if(qaBusy)return;
    const ok=await ensureListening(false);if(!ok)return;
    qaBusy=true;$('qaRun').disabled=true;changeMode(false);
    const lines=[],report=(name,pass,detail)=>{lines.push(`${pass?'PASS':'FAIL'} ${name}: ${detail}`);$('qaResults').textContent=lines.join('\n');};
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    try{
      engine.setParameters({frequency:305,volume:.68,force:.7,space:.62,echo:.38,resonance:18});engine.strike(.7);await wait(350);
      let m=engine.getMetrics();report('Recorded first strike has body',m.sampleReady&&m.rms>.025&&m.peak<1,JSON.stringify(m));
      await wait(650);m=engine.getMetrics();report('Audible echo return',m.echoRms>.004&&m.echoRms>m.dryRms*.12,JSON.stringify(m));
      report('Reverberation return',m.reverbRms>.004,JSON.stringify(m));
      await wait(4200);m=engine.getMetrics();report('Natural tail remains at five seconds',m.rms>.006,JSON.stringify(m));
      engine.silence({immediate:true});await wait(100);await engine.unlock();
      const drive=setInterval(()=>engine.setRubbing({contact:1,speed:2.1,pressure:.55,angle:performance.now()/1000}),30);
      await wait(2800);m=engine.getMetrics();const singing=m.rms,energy=m.energy;report('Continuous rubbing',m.rms>.001&&m.energy>.03,JSON.stringify(m));
      clearInterval(drive);engine.setRubbing({contact:1,speed:0,pressure:.55,angle:1});await wait(1600);m=engine.getMetrics();report('Still finger stops excitation',m.energy<energy,JSON.stringify(m));
      engine.setRubbing({contact:0,speed:0,pressure:0,angle:1});await wait(2800);m=engine.getMetrics();report('Release decays',m.energy<energy&&m.rms<singing,JSON.stringify(m));
      await engine.silence({immediate:true});await engine.unlock();
      engine.setBinaural({enabled:true,carrier:340,beat:10,level:.3});await wait(600);m=engine.getMetrics();
      report('Binaural channels produce separate tones',m.binaural.leftHz===335&&m.binaural.rightHz===345&&m.binaural.leftRms>.002&&m.binaural.rightRms>.002,JSON.stringify(m.binaural));
      report('Binaural bypasses bowl echo and reverb',m.dryRms<.0001&&m.reverbRms<.0001&&m.echoRms<.0001,JSON.stringify(m));
      engine.setParameters({volume:0});await wait(300);engine.strike(.8);await wait(300);m=engine.getMetrics();report('Mute is silent',m.rms<.0001,JSON.stringify(m));
      engine.setParameters({frequency:330,volume:1,force:1,space:1,echo:.7});
      engine.setBinaural({enabled:true,carrier:340,beat:18,level:1});
      let peak=0,finite=true;const extreme=setInterval(()=>{engine.setRubbing({contact:1,speed:8,pressure:1,angle:1});const a=engine.getMetrics();peak=Math.max(peak,a.peak||0);finite=finite&&Number.isFinite(a.rms)&&Number.isFinite(a.peak);},25);
      for(let i=0;i<6;i++){engine.strike(1);await wait(130);}await wait(1300);clearInterval(extreme);report('Maximum controls remain bounded',finite&&peak<1,`peak=${peak}`);
      engine.silence();await wait(500);m=engine.getMetrics();report('Stop suspends audio',m.state==='suspended'||m.contextState==='suspended',JSON.stringify(m));
      await engine.unlock();engine.strike(.7);await wait(300);m=engine.getMetrics();report('Restart plays',m.rms>.025,JSON.stringify(m));
      const fading=engine.silence({fadeSeconds:2});await wait(700);m=engine.getMetrics();report('Timed closing retains a gentle fade',m.rms>.0001&&m.contextState==='running',JSON.stringify(m));await fading;m=engine.getMetrics();report('Timed closing silences every layer',m.contextState==='suspended'&&m.rms===0,JSON.stringify(m));
      report('No horizontal overflow',document.documentElement.scrollWidth<=innerWidth,`${document.documentElement.scrollWidth}/${innerWidth}`);
    }catch(error){report('Test execution',false,error.message);}
    finally{qaBusy=false;engine.setBinaural({enabled:false});engine.setParameters(params());stop();$('qaRun').disabled=false;}
  }
  async function runOpeningChecks(){
    if(qaBusy)return;
    stop(true);const ok=await ensureListening(false);if(!ok)return;
    qaBusy=true;$('qaRun').disabled=true;$('qaOpenings').disabled=true;changeMode(false);
    const lines=[],wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const report=(name,pass,detail)=>{lines.push(`${pass?'PASS':'FAIL'} ${name}: ${JSON.stringify(detail)}`);$('qaResults').textContent=lines.join('\n');};
    const brief=m=>({rms:m.rms,peak:m.peak,dryRms:m.dryRms,frequency:m.frequency,opening:m.opening,binaural:m.binaural});
    const observeAt={return:350,release:3400,steady:4400,alpha:3800,drift:5500,focus:2800,sleep:6500};
    try{
      for(const p of window.AftertonePractices.programs){
        await engine.silence({immediate:true});
        engine.setParameters({frequency:p.settings.frequency,force:p.settings.force/100,resonance:p.settings.resonance,space:p.settings.space/100,echo:p.settings.echo/100,volume:.68});
        engine.setBinaural(p.binaural?{...p.binaural,enabled:true}:{enabled:false});
        await engine.unlock();const duration=engine.playOpening(p.opening);
        await wait(350);const early=engine.getMetrics();
        if(observeAt[p.id]>350)await wait(observeAt[p.id]-350);
        const later=engine.getMetrics();
        report(`${p.id} recorded opening`,duration>0&&later.rms>.001&&later.peak<1&&later.frequency===p.settings.frequency,{duration,early:brief(early),later:brief(later)});
        if(p.id==='alpha')report('alpha begins with binaural before bowl',early.dryRms<.0001&&early.binaural.leftRms>.001&&later.dryRms>.001,{earlyDry:early.dryRms,laterDry:later.dryRms});
        if(p.id==='sleep'){
          report('sleep rises gently without an impact',early.rms<later.rms*.35,{early:early.rms,later:later.rms});
          const fade=engine.silence({fadeSeconds:2});await wait(700);const during=engine.getMetrics();
          report('sleep closing preserves the fade',during.contextState==='running'&&during.rms>.0001,{rms:during.rms,master:during.masterGain});
          await fade;const ended=engine.getMetrics();report('sleep closes to silence',ended.rms===0&&ended.opening.sourceCount===0&&ended.contextState==='suspended',brief(ended));
        }
      }
    }catch(error){report('Opening execution',false,error.message);}
    finally{await engine.silence({immediate:true});qaBusy=false;engine.setBinaural({enabled:false});engine.setParameters(params());stop(true);$('qaRun').disabled=false;$('qaOpenings').disabled=false;}
  }
})();
