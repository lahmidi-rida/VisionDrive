// Search a bounded grid, then replay the least successful case.
const Drive=require('./sim'), {configure}=require('./scenarios')
const assert=require('node:assert/strict')
function replay(config,record=false){
  const {seed,sky,speed,distance,mode}=config
  const d=configure(new Drive(seed),'blocked',sky,mode)
  d.speed=speed
  d.obstacles.forEach(o=>o.s=distance)
  const trace=[]
  let frames=0
  while(frames<600&&!d.collided){
    d.step()
    frames++
    if(record&&(frames%6===0||d.collided))trace.push({frames,s:d.s,v:d.speed,error:d.error,status:d.status})
  }
  return {config,failed:d.collided,frames,clearance:+d.minClearance.toFixed(3),status:d.status,trace}
}
function search(){
  const rows=[]
  for(const speed of [12,18,24])for(const sky of ['clear','rain','fog'])
    for(const distance of [18,30,45,60,80])for(const seed of [17,23])
      for(const mode of ['camera','scan'])rows.push(replay({speed,sky,distance,seed,mode}))
  rows.sort((a,b)=>Number(b.failed)-Number(a.failed)||a.frames-b.frames||a.clearance-b.clearance)
  const worst=replay(rows[0].config,true)
  assert.deepEqual({...worst,trace:[]},rows[0])
  assert.equal(rows.length,180)
  assert(rows.some(r=>r.failed)&&rows.some(r=>!r.failed))
  const summary=[]
  for(const sky of ['clear','rain','fog'])for(const mode of ['camera','scan']){
    const subset=rows.filter(r=>r.config.sky===sky&&r.config.mode===mode)
    summary.push({sky,mode,trials:subset.length,failures:subset.filter(r=>r.failed).length})
  }
  return {summary,worst,rows}
}
module.exports={replay,search}
if(require.main===module)console.log(JSON.stringify(process.argv[2]?
  replay(JSON.parse(process.argv[2]),true):search(),null,2))
