const assert=require('node:assert/strict')
const Drive=require('./sim'),{configure}=require('./scenarios'),scene=require('./scene')
const recorded=require('./results.json')
assert.deepEqual(require('./benchmark')(),recorded)
assert.equal(recorded.length,162)
const d=configure(new Drive(),'pass','clear')
for(let i=0;i<1800;i++)d.step()
assert(!d.collided&&d.peak>3.7&&d.s>260&&Math.abs(d.error)<.35)
assert(d.minClearance>1)
const stopped=configure(new Drive(),'blocked','rain')
for(let i=0;i<1800;i++)stopped.step()
assert(stopped.speed<.1&&!stopped.collided&&stopped.minClearance>2.5)
const fault=configure(new Drive(),'blackout','clear')
for(let i=0;i<900;i++)fault.step()
assert.equal(fault.trace.filter(row=>row[5]==='Lane lost').length,240)
assert(fault.speed>0)
const cam=d.camera
cam.pixels.fill(0)
assert.equal(cam.detect(12),null)
cam.capture(d)
assert(Math.abs(cam.detect(12)-(d.road(d.s+12)-d.x))<.25)
for(const hood of [true,false])for(const sky of ['rain','clear','fog']){
 d.weather=sky
 let polygons=0
 scene(d,(color,points)=>{
   polygons++
   assert(points.flat().every(Number.isFinite))
 },hood)
 assert(polygons>500)
}
console.log('162 benchmark runs reproduced. Pass, stop, dropout, sensor geometry and scene checks passed.')
const manual=configure(new Drive(),'crossing','clear')
manual.active=false
manual.keys={up:true,right:true}
manual.step(); manual.step()
assert(manual.speed>0&&manual.heading>0)
const crossing=configure(new Drive(),'crossing','clear','learned')
for(let i=0;i<900;i++)crossing.step()
assert(crossing.red&&crossing.speed<.5&&crossing.s<105)
for(let i=0;i<600;i++)crossing.step()
assert(!crossing.red&&crossing.s>115)
