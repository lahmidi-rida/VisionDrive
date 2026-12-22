const Drive=require('./sim'),{configure,scenarios,weather}=require('./scenarios')
function benchmark(){
  const rows=[]
  for(const mode of ['scan','camera','learned'])for(const scenario of Object.keys(scenarios)){
    for(const sky of Object.keys(weather))for(const seed of [47,81,103]){
      const d=configure(new Drive(seed),scenario,sky,mode)
      let squared=0,lost=0,steps=0
      while(steps<1800&&!d.collided){
        d.step()
        squared+=d.error**2
        lost+=Number(d.status==='Lane lost')
        steps++
      }
      rows.push({mode,scenario,sky,seed,steps,failed:d.collided,reason:d.collided?d.status:'—',
        distance:+d.s.toFixed(2),rmse:+Math.sqrt(squared/steps).toFixed(3),
        clearance:+d.minClearance.toFixed(2),lost})
    }
  }
  return rows
}
if(require.main===module){
 const rows=benchmark()
 require('fs').writeFileSync('results.json',JSON.stringify(rows,null,2))
 for(const mode of ['scan','camera','learned']){
   const r=rows.filter(x=>x.mode===mode)
   console.log(mode,r.length,'failed',r.filter(x=>x.failed).length,'mean RMSE',r.reduce((a,x)=>a+x.rmse,0)/r.length)
   for(const sky of Object.keys(weather)){
     const s=r.filter(x=>x.sky===sky)
     console.log(sky,s.filter(x=>x.failed).length,s.reduce((a,x)=>a+x.lost,0),s.reduce((a,x)=>a+x.rmse,0)/s.length)
   }
 }
}
module.exports=benchmark
