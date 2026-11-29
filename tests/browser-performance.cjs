/* Serial file:// CDP probe: measured rAF intervals, not the in-game FPS label. */
const fs=require('node:fs'),path=require('node:path');
const watchdog=setTimeout(()=>{console.error('Performance probe timed out');process.exit(2);},360000);
(async()=>{
 const pages=await(await fetch('http://127.0.0.1:9334/json/list')).json(),tab=pages.find(t=>t.type==='page');
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 let id=0;const pending=new Map(),errors=[],network=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params);else if(m.method==='Network.requestWillBeSent'&&/^https?:|^wss?:/.test(m.params.request.url))network.push(m.params.request.url);};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const k=++id;pending.set(k,{resolve,reject});ws.send(JSON.stringify({id:k,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Emulation.setFocusEmulationEnabled',{enabled:true});await send('Page.setWebLifecycleState',{state:'active'});await send('Page.bringToFront');
 const dpr=Number(process.env.PERF_DPR)||1,cpuRate=Number(process.env.PERF_CPU_RATE)||1,runs=Number(process.env.PERF_STARTUP_RUNS)||3;
 await send('Emulation.setCPUThrottlingRate',{rate:cpuRate});
 const script=await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__measuredFrameWork=[];const nativeRAF=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>nativeRAF(t=>{const start=performance.now();try{callback(t);}finally{if(callback.name==='animate'){window.__measuredFrameWork.push({time:t,duration:performance.now()-start});if(window.__measuredFrameWork.length>1500)window.__measuredFrameWork.shift();}}});window.__measuredLongTasks=[];try{window.__measuredObserver=new PerformanceObserver(l=>{for(const e of l.getEntries())window.__measuredLongTasks.push({start:e.startTime,duration:e.duration});});window.__measuredObserver.observe({type:'longtask',buffered:true});}catch{};`});
 const results=[];
 for(const mobile of (process.env.PERF_DESKTOP_ONLY?[false]:[false,true])){
  await send('Emulation.setDeviceMetricsOverride',{width:mobile?390:1440,height:mobile?844:1000,deviceScaleFactor:dpr,mobile});
  const startups=[];
  for(let run=0;run<runs;run++){
   await send('Page.navigate',{url:'file://'+path.resolve(process.env.PERF_HTML||'index.html')+'?perf='+Date.now()+'-'+run});
   startups.push(await evaluate(`new Promise((resolve,reject)=>{const started=performance.now();function check(){const boot=window.FloatBoot?.snapshot?.();if(boot?.state==='error'){reject(Error(JSON.stringify(boot)));return;}if(window.floatLab&&(!boot||boot.state==='ready')){requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({readyObservedMs:performance.now(),paint:performance.getEntriesByType('paint').map(e=>({name:e.name,start:e.startTime})),navigation:performance.getEntriesByType('navigation').map(e=>({domInteractive:e.domInteractive,domContentLoaded:e.domContentLoadedEventEnd})),longTasks:window.__measuredLongTasks,boot:window.FloatBoot?.snapshot?.()})));}else if(performance.now()-started>90000)reject(Error('Initialization timed out'));else setTimeout(check,16);}check();})`));
  }
  const cases=[];
  for(const scenario of ['default','fish','fish-enabled','fish-autonomous','expanded']){
   // Each scenario starts from a fresh document so UI state (checkbox, autonomous,
   // panel, active experiment) cannot leak into the next case.
   await send('Page.navigate',{url:'file://'+path.resolve(process.env.PERF_HTML||'index.html')+'?perf='+Date.now()+'-'+scenario});
   await evaluate(`new Promise((resolve,reject)=>{const started=performance.now();function check(){const boot=window.FloatBoot?.snapshot?.();if(boot?.state==='error'){reject(Error(JSON.stringify(boot)));return;}if(window.floatLab&&(!boot||boot.state==='ready')){requestAnimationFrame(()=>requestAnimationFrame(resolve));}else if(performance.now()-started>90000)reject(Error('Initialization timed out'));else setTimeout(check,16);}check();})`);
   // `fish` drives the API directly; the two UI scenarios click the real controls a
   // user would use, including keeping the fish panel open with its 10 Hz telemetry.
   await evaluate(`(async()=>{
     if(${JSON.stringify(scenario)}==='fish'){floatLab.fish.setEnabled(true);floatLab.fish.trigger('lift');}
     if(${JSON.stringify(scenario)}==='fish-enabled'){document.getElementById('fishPanelToggle').click();document.getElementById('fishEnabled').click();}
     if(${JSON.stringify(scenario)}==='fish-autonomous'){document.getElementById('fishPanelToggle').click();document.getElementById('fishEnabled').click();document.getElementById('fishAutonomous').click();}
     if(${JSON.stringify(scenario)}==='expanded')document.getElementById('floatScopeZoom').click();
     await new Promise(r=>setTimeout(r,2500));})()`);
   // Measure steady state: wait for the tier to stop changing instead of sampling
   // the startup ramp. A slow fish state can still change the tier mid-window;
   // retry the whole settle+300-frame measurement instead of reporting a transition.
   let settle,sample;
   for(let attempt=0;attempt<3;attempt++){
   settle=await evaluate(`new Promise(resolve=>{const start=performance.now();let signature='',stableSince=performance.now();
     function check(){const snapshot=window.floatLab?.performance?.snapshot?.();
      const current=snapshot?snapshot.tier+':'+snapshot.changes.length:'';
      if(current!==signature){signature=current;stableSince=performance.now();}
      if(performance.now()-stableSince>=5000||performance.now()-start>40000){
        resolve({elapsedMs:performance.now()-start,stableMs:performance.now()-stableSince,
          tier:snapshot?snapshot.tier:null,name:snapshot?snapshot.name:null,
          changes:snapshot?snapshot.changes.length:null,timedOut:performance.now()-start>40000});
      }else setTimeout(check,100);}
     check();})`);
   sample=await evaluate(`new Promise(resolve=>{const sampleStart=performance.now(),intervals=[],cpu=[],calls=[],shadows=[];const renderer=floatLab.renderer,original=renderer.render,shadowOriginal=renderer.shadowMap.render;let cost=0,draws=0,shadowCount=0,last=null;renderer.shadowMap.render=function(...args){if(this.enabled&&(this.autoUpdate||this.needsUpdate))shadowCount++;return shadowOriginal.apply(this,args);};renderer.render=function(...args){const t=performance.now();const out=original.apply(this,args);cost+=performance.now()-t;draws+=this.info.render.calls;return out;};function frame(now){if(last!==null){intervals.push(now-last);cpu.push(cost);calls.push(draws);shadows.push(shadowCount);}last=now;cost=0;draws=0;shadowCount=0;if(intervals.length<${Number(process.env.PERF_FRAMES)||300})requestAnimationFrame(frame);else{renderer.render=original;renderer.shadowMap.render=shadowOriginal;const appWork=window.__measuredFrameWork.filter(x=>x.time>=sampleStart).map(x=>x.duration).sort((a,b)=>a-b);const sorted=[...intervals].sort((a,b)=>a-b),mean=intervals.reduce((a,b)=>a+b,0)/intervals.length,p=q=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*q))];resolve({frames:intervals.length,elapsedMs:intervals.reduce((a,b)=>a+b,0),meanFPS:1000/mean,medianMs:p(.5),p95Ms:p(.95),p99Ms:p(.99),over33ms:intervals.filter(x=>x>33.5).length,renderSubmitMeanMs:cpu.reduce((a,b)=>a+b,0)/cpu.length,drawCallsPerFrame:calls.reduce((a,b)=>a+b,0)/calls.length,shadowUpdatesPerFrame:shadows.reduce((a,b)=>a+b,0)/shadows.length,appWorkMeanMs:appWork.reduce((a,b)=>a+b,0)/appWork.length,appWorkP95Ms:appWork[Math.floor(appWork.length*.95)],pixelRatio:renderer.getPixelRatio(),drawingBuffer:{width:renderer.domElement.width,height:renderer.domElement.height},optics:floatLab.getRenderState().waterOptics,quality:window.floatLab.performance?.snapshot?.(),physicsTime:floatLab.getState().time});}}requestAnimationFrame(frame);})`);
   settle.attempts=attempt+1;
   if(sample.quality&&sample.quality.tier===settle.tier)break;
   if(attempt<2)await new Promise(r=>setTimeout(r,3000));
   }
   cases.push({scenario,settle,...sample});console.log(mobile?'mobile':'desktop',scenario,JSON.stringify(sample));
   if(process.env.PERF_SCREENSHOTS){const dir=path.resolve(process.env.PERF_SCREENSHOTS);fs.mkdirSync(dir,{recursive:true});const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,`${mobile?'mobile':'desktop'}-${scenario}.png`),Buffer.from(shot.data,'base64'));}
  }
  const sorted=startups.map(s=>s.readyObservedMs).sort((a,b)=>a-b);
  results.push({viewport:mobile?'390x844':'1440x1000',deviceScaleFactor:dpr,startup:startups[0],startupSamples:startups,startupMedianMs:sorted[Math.floor(sorted.length/2)],cases,boot:await evaluate('window.FloatBoot?.snapshot?.()'),gpu:await evaluate(`(()=>{const g=floatLab.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return{renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),userAgent:navigator.userAgent};})()`)});
 }
 const out=process.argv[2]||'artifacts/performance/current.json';fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,JSON.stringify({recordedAt:new Date().toISOString(),htmlBytes:fs.statSync(process.env.PERF_HTML||'index.html').size,htmlSHA256:require('node:crypto').createHash('sha256').update(fs.readFileSync(process.env.PERF_HTML||'index.html')).digest('hex'),deviceScaleFactor:dpr,cpuRate,results,errors,externalRequests:network,notes:'Headless Chrome on this host, foreground emulation; fish-enabled/autonomous use the real UI controls. Fresh file:// document loads; OS file/shader caches are NOT flushed. rAF wall intervals include browser scheduling; render submit CPU timing is NOT GPU elapsed time. Mobile viewport is NOT a real phone.'},null,2)+'\n');
 await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});await send('Emulation.setCPUThrottlingRate',{rate:1});ws.close();clearTimeout(watchdog);if(errors.length||network.length)throw Error(`Browser exceptions: ${errors.length}; external requests: ${network.length}`);
})().catch(e=>{console.error(e);process.exit(1);});
