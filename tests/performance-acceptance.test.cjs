'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {verify}=require('../tools/verify-performance.cjs');
function fixture(){return {htmlSHA256:'test',htmlBytes:123,deviceScaleFactor:2,errors:[],externalRequests:[],results:[{viewport:'1440x1000',boot:{state:'ready'},cases:[{scenario:'default',frames:300,meanFPS:60,p95Ms:16.8,p99Ms:16.8,over33ms:0,shadowUpdatesPerFrame:1,pixelRatio:2,settle:{tier:0,timedOut:false},quality:{tier:0,belowTargetAtMinimum:false}}]}]};}
const artifact={sha256:'test',bytes:123};
test('performance acceptance checks measured frame budgets and artifact identity',()=>{
 assert.equal(verify(fixture(),artifact),1);
 const patches=[{meanFPS:58},{p95Ms:21},{p99Ms:30},{over33ms:1},{frames:30},{pixelRatio:.5},
  {settle:{tier:0,timedOut:true}},{settle:{tier:1,timedOut:false}},{quality:{tier:0,belowTargetAtMinimum:true}}];
 for(const patch of patches){const r=fixture();Object.assign(r.results[0].cases[0],patch);assert.throws(()=>verify(r,artifact));}
 const stale=fixture();stale.htmlSHA256='old';assert.throws(()=>verify(stale,artifact));
});
test('performance acceptance rejects browser errors, networking and empty measurements',()=>{
 for(const patch of [{errors:['error']},{externalRequests:['https://example.com']},{results:[]}])assert.throws(()=>verify(Object.assign(fixture(),patch),artifact));
});
