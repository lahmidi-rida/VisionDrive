"use strict";
const scenarios={
  crossing:{title:'Signalized crossing',cars:[[108,0,0],[450,11,0]]},
  cruise:{title:'Following traffic',cars:[[115,9,0],[350,5,0],[640,11,0]]},
  pass:{title:'Parked car · pass',cars:[[155,0,0],[470,10,0]]},
  blocked:{title:'Both lanes blocked',cars:[[130,0,0],[130,0,1]]},
  brake:{title:'Lead vehicle brakes',cars:[[90,12,0]]},
  blackout:{title:'Camera outage',cars:[[180,9,0]]}
}
const weather={
 clear:{grip:1,noise:.03},rain:{grip:.65,noise:.24},fog:{grip:.85,noise:.37}
}
function configure(d,scenario,sky,mode='camera'){
  d.scenario=scenario; d.weather=sky; d.mode=mode
  Object.assign(d,weather[sky])
  d.obstacles=scenarios[scenario].cars.map(([s,v,lane])=>({s,v,lane}))
  return d
}
if(typeof module!=='undefined')module.exports={configure,scenarios,weather};
