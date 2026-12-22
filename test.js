const Drive = require("./sim.js"),
  assert = require("node:assert/strict");
for (const grip of [0.5, 1]) {
  const d = new Drive();
  d.grip = grip;
  for (let i = 0; i < 5400; i++) d.step();
  assert(!d.collided);
  assert(d.s > 650);
  assert(d.trace.some((r) => r[5] === "Following"));
  assert(Math.min(...d.trace.map((r) => r[4])) > 2);
}
const lost = new Drive();
lost.noise = 1;
lost.speed = 8;
for (let i = 0; i < 120; i++) lost.step();
assert.equal(lost.speed, 0);
const impact = new Drive();
impact.obstacles = [{ s: 5, v: 0 }];
impact.speed = 20;
impact.step(0.05);
assert(impact.collided);
console.log("Dry, wet, sensor dropout and unavoidable impact passed");
