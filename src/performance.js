/* 60 Hz rendering budget. Quality may adapt; the SI solver's timestep never does. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.FloatPerformance=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TARGET_FPS=60,FRAME_BUDGET_MS=1000/TARGET_FPS;
 // Sharpness is spent where it is visible: reflection first, then transmission,
 // then the canvas. The visible canvas never drops below one CSS pixel per axis.
 // Tiers are strictly decreasing in total offscreen + canvas work.
 const TIERS=Object.freeze([
  Object.freeze({name:'清晰',scale:1,opticalScale:1,reflectionScale:.5,reflectionInterval:3}),
  Object.freeze({name:'反射优化',scale:1,opticalScale:1,reflectionScale:.35,reflectionInterval:4}),
  Object.freeze({name:'均衡',scale:1,opticalScale:.85,reflectionScale:.3,reflectionInterval:5}),
  Object.freeze({name:'流畅',scale:.875,opticalScale:.75,reflectionScale:.3,reflectionInterval:6}),
  Object.freeze({name:'应急性能',scale:.75,opticalScale:.65,reflectionScale:.25,reflectionInterval:8}),
  Object.freeze({name:'节能',scale:.625,opticalScale:.55,reflectionScale:.25,reflectionInterval:8}),
  Object.freeze({name:'保底',scale:.5,opticalScale:.45,reflectionScale:.25,reflectionInterval:8})
 ]);
 // 45 frames make P95 the third-worst sample, so one GC hitch cannot trigger a
 // downgrade, while 600 ms evaluation keeps the startup ramp to a few seconds.
 const MIN_SAMPLES=45,EVAL_INTERVAL_MS=600,CHANGE_COOLDOWN_MS=900;
 const SKIP_AFTER_CHANGE=8,WARMUP_SKIPS=10;
 function normalizeRatio(value){const ratio=Number(value);return Number.isFinite(ratio)&&ratio>0?Math.min(2,ratio):1;}
 function create({devicePixelRatio=1,viewportPixels=0,startTier=0,onQuality=()=>{}}={}){
  let maxRatio=normalizeRatio(devicePixelRatio);
  let tier=Math.max(0,Math.min(TIERS.length-1,Math.trunc(Number(startTier))||0));
  let frames=[],lastEvaluation=0,lastChange=0,healthySince=null,suspended=false,changes=[],observations=0;
  // Reallocation after a tier change is not evidence that the new tier is slow.
  let skipFrames=WARMUP_SKIPS,verySlowFrames=0,slowStreak=0,calibrating=Number(viewportPixels)>0,startupFrames=[];
  // A tier measured as too slow is not retried until the pixel budget changes.
  const failedTiers=new Set();
  function settings(){return{...TIERS[tier],tier,pixelRatio:Math.max(Math.min(1,maxRatio),maxRatio*TIERS[tier].scale)};}
  function stats(){
   if(!frames.length)return{samples:0,fps:null,p95Ms:null,p99Ms:null,workP95Ms:null,over33ms:0};
   const sorted=frames.map(f=>f.intervalMs).sort((a,b)=>a-b),work=frames.map(f=>f.workMs).sort((a,b)=>a-b);
   const at=(a,q)=>a[Math.min(a.length-1,Math.floor(a.length*q))];
   return{samples:frames.length,fps:1000/(frames.reduce((sum,f)=>sum+f.intervalMs,0)/frames.length),p95Ms:at(sorted,.95),p99Ms:at(sorted,.99),workP95Ms:at(work,.95),over33ms:frames.filter(f=>f.intervalMs>33.5).length};
  }
  function changeTo(next,now,reason){
   tier=next;lastChange=now;healthySince=null;frames=[];skipFrames=SKIP_AFTER_CHANGE;
   changes.push({atMs:now,tier,reason});if(changes.length>24)changes.shift();onQuality(settings());
  }
  // Conservative canvas budget for the very first frames; a 5K Retina window
  // otherwise starts at 15M pixels and takes seconds to reach a playable tier.
  function pixelsAt(t){const ratio=Math.max(Math.min(1,maxRatio),maxRatio*TIERS[t].scale);return viewportPixels*ratio*ratio;}
  function startupTier(){for(let t=0;t<TIERS.length;t++)if(pixelsAt(t)<=4.2e6)return t;return TIERS.length-1;}
  function downgrade(steps,now,reason){
   const next=Math.min(TIERS.length-1,tier+steps);
   // Never retry any tier skipped by this downgrade in the same pixel budget.
   for(let failed=tier;failed<next;failed++)failedTiers.add(failed);
   changeTo(next,now,reason);
  }
  function sample({intervalMs,workMs,now}){
   if(suspended||![intervalMs,workMs,now].every(Number.isFinite)||intervalMs<=0||workMs<0)return;
   // A hidden tab/debugger pause is not evidence that fewer pixels will help.
   // A real but very slow frame still is: never let a 1+ second software frame
   // freeze the tier forever, which would pin the page at its sharpest setting.
   if(intervalMs>4000){frames=[];healthySince=null;verySlowFrames=0;slowStreak=0;return;}
   if(skipFrames>0){skipFrames--;verySlowFrames=0;return;}
   if(intervalMs>500){
    frames=[];healthySince=null;
    if(++verySlowFrames>=2&&tier<TIERS.length-1&&now-lastChange>=300){downgrade(2,now,'frame far beyond 60 Hz budget');skipFrames=1;verySlowFrames=0;}
    return;
   }
   verySlowFrames=0;
   observations++;frames.push({intervalMs,workMs});if(frames.length>120)frames.shift();
   if(calibrating){
    startupFrames.push(intervalMs);
    if(startupFrames.length<14)return;
    calibrating=false;
    const mean=startupFrames.reduce((sum,value)=>sum+value,0)/startupFrames.length;
    startupFrames=[];
    // The first frames are already bad: jump directly to the pixel-budget tier
    // instead of showing several seconds of single-digit FPS while stepping down.
    if(mean>FRAME_BUDGET_MS*1.2){const target=startupTier();if(target>tier)changeTo(target,now,'startup pixel budget');return;}
   }
   if(frames.length<MIN_SAMPLES||now-lastEvaluation<EVAL_INTERVAL_MS)return;lastEvaluation=now;
   const s=stats();
   // A few scheduling hitches must not permanently forfeit sharpness. Requiring
   // two consecutive slow windows ignores one noisy sample; a true collapse
   // (mean far below target) still skips a tier immediately.
   const severe=s.fps<45||s.p95Ms>FRAME_BUDGET_MS*4||s.workP95Ms>FRAME_BUDGET_MS*1.6||s.over33ms>=Math.ceil(s.samples*.6);
   const slow=severe||s.fps<57||s.p95Ms>FRAME_BUDGET_MS*2.5||s.workP95Ms>FRAME_BUDGET_MS*.92;
   if(slow){
    healthySince=null;slowStreak=severe?2:slowStreak+1;
    if(slowStreak>=2&&tier<TIERS.length-1&&now-lastChange>=CHANGE_COOLDOWN_MS){slowStreak=0;downgrade(severe?2:1,now,'60 Hz frame budget exceeded');}
   }else{
    slowStreak=0;
    if(s.p95Ms<17&&s.workP95Ms<6.5&&s.fps>=59.5){if(healthySince===null)healthySince=now;
    // Recovery is only attempted after the environment itself changed, so a
    // 60 FPS tier with no headroom cannot bounce to a tier that was too slow.
    if(tier>0&&!failedTiers.has(tier-1)&&now-healthySince>=15000&&now-lastChange>=15000)changeTo(tier-1,now,'sustained rendering headroom');
    }else healthySince=null;
   }
  }
  function suspend(value){suspended=!!value;frames=[];healthySince=null;lastEvaluation=0;if(!suspended)skipFrames=SKIP_AFTER_CHANGE;}
  // Return settings instead of invoking onQuality: resize callers must not recurse.
  // Repeated resize calls with the same DPR do not discard useful timing samples.
  function setDevicePixelRatio(value,viewportChanged=false){
   const next=normalizeRatio(value);
   if(next!==maxRatio||viewportChanged){
    maxRatio=next;failedTiers.clear();frames=[];healthySince=null;lastEvaluation=0;
    skipFrames=Math.max(skipFrames,SKIP_AFTER_CHANGE);
   }
   return settings();
  }
  function snapshot(){const s=stats();return{targetFPS:TARGET_FPS,frameBudgetMs:FRAME_BUDGET_MS,mode:'auto',devicePixelRatio:maxRatio,...settings(),...s,suspended,observations,belowTargetAtMinimum:tier===TIERS.length-1&&s.samples>=MIN_SAMPLES&&(s.fps<57||s.p95Ms>FRAME_BUDGET_MS*1.25),changes:changes.map(x=>({...x})),measurement:'requestAnimationFrame wall intervals; workMs is CPU submission, not GPU elapsed time'};}
  return{sample,suspend,setDevicePixelRatio,settings,snapshot};
 }
 return Object.freeze({create,TARGET_FPS,FRAME_BUDGET_MS,TIERS});
});
