const assert = require('node:assert/strict')
const Drive = require('./sim')
const {configure} = require('./scenarios')
const runs = require('./visibility')()
assert.deepEqual(runs, require('./visibility.json'))
assert.equal(runs.length,72)
assert.equal(runs.filter(r=>!r.guard && r.failed).length,17)
assert(runs.filter(r=>r.guard).every(r=>r.stopped && !r.failed && r.clearance>2))
assert(runs.every(r=>r.arrival!==null && !r.emergencyFrames))
for (const active of [true,false]) {
  const d = configure(new Drive(),'blocked','clear')
  Object.assign(d,{guard:true,active,speed:20})
  d.obstacles[0].s=30
  d.step()
  assert.equal(d.emergency,active)
  assert.equal(d.acceleration,active?-7:-.25)
}
const hidden = configure(new Drive(),'blocked','clear')
hidden.sight=15
hidden.step()
assert.equal(hidden.gap,Infinity)
console.log('72 visibility runs, emergency threshold, manual override and range passed.')
