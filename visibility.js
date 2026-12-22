const Drive = require('./sim')
const {configure} = require('./scenarios')

function experiment() {
  const rows = []
  for (const sky of ['clear','rain','fog'])
    for (const sight of [15,25,40,60])
      for (const target of [16,22,30])
        for (const guard of [false,true]) {
          const d = configure(new Drive(47),'blocked',sky,'camera')
          Object.assign(d,{target,sight,guard})
          let peak = 0, emergencyFrames = 0, arrival = null
          for (let i=0;i<1800 && !d.collided;i++) {
            d.step()
            if (d.emergency) emergencyFrames++
            if (arrival===null && d.s>=100) arrival = +d.time.toFixed(3)
            peak = Math.max(peak,d.speed)
          }
          rows.push({sky,sight,target,guard,peak:+peak.toFixed(3),arrival,emergencyFrames,
            failed:d.collided,status:d.status,clearance:+d.minClearance.toFixed(3),stopped:!d.collided && d.speed<.1 && d.s>100})
        }
  return rows
}
module.exports = experiment
if(require.main===module) console.log(JSON.stringify(experiment(),null,2))
