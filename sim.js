"use strict";
const Sensor = typeof module!=="undefined"?require("./camera.js"):LaneCamera;
// Metres, seconds, radians. The world uses longitudinal distance s and lateral x.
class Drive {
  constructor(seed = 47) {
    this.seed = seed;this.keys={}
    this.camera = new Sensor();
    this.mode="camera";
    this.weather="clear";
    this.scenario="cruise";
    this.reference=0;
    this.acceleration=0;
    this.passing=false;
    this.phase="Keep lane";
    this.peak=0;
    this.minClearance=Infinity;
    this.s = 0;
    this.x = 0;
    this.speed = 0;
    this.heading = 0;
    this.time = 0;
    this.target = 22;
    this.sight = Infinity;
    this.guard = false;
    this.emergency = false;
    this.grip = 1;
    this.noise = 0.03;
    this.active = true;
    this.obstacles = [
      { s: 115, v: 9 },
      { s: 350, v: 5 },
      { s: 640, v: 11 },
    ];
    this.trace = [];
    this.status = "Cruise";
    this.collided = false;
    this.error = 0;
    this.gap = Infinity;
  }
  road(s) {
    return 3 * Math.sin(s / 48) + 1.8 * Math.sin(s / 22);
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  // Sample a binary scanline across both painted lane boundaries.
  scan(ahead) {
    const center = this.road(this.s + ahead) - this.x;
    let sum = 0,
      hits = 0;
    for (let i = -240; i <= 240; i++) {
      const x = i / 20;
      if (
        Math.abs(Math.abs(x - center) - 1.95) < 0.08 &&
        this.random() >= this.noise
      ) {
        sum += x;
        hits++;
      }
    }
    return hits ? sum / hits : null;
  }
  plan(){
    // Only the scripted parked-car scenario authorizes passing.
    // The adjacent lane must be empty throughout this maneuver.
    this.reference=0
    this.phase="Keep lane"
    if(this.scenario!=="pass"||this.obstacles.some(o=>o.lane===1))return
    const distance=this.s-this.obstacles[0].s
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
    this.reference=3.9*(smooth((distance+115)/75)-smooth((distance-22)/80))
    if(distance>-115&&distance<102)this.phase=distance<-40?"Move right":distance<22?"Pass":"Return left"
    this.passing=distance>=-115&&distance<=22
  }
  get stoppingDistance() {
    return this.speed ** 2 / (14 * this.grip);
  }
  get speedLimit() {
    return Math.sqrt(14 * this.grip * Math.max(0,this.sight - 4));
  }
  step(dt = 1 / 60) {
    if (this.collided) return;
    const look = 5 + this.speed * 0.52;
    if(this.scenario==="brake"&&this.time>=8-1e-8)this.obstacles[0].v=0
    this.plan()
    if(this.scenario==='crossing'){
      this.red=this.time<16
      this.walker=Math.max(-3,Math.min(7,(this.time-7)*1.25-3))
      this.obstacles[0].signal=true
      this.phase=this.red?'Red · stop':'Green'
    }
    const fault=this.scenario==="blackout"&&this.time>=7-1e-8&&this.time<11-1e-8
    let offset
    if(this.mode!=="scan"){
      this.camera.capture(this)
      if(fault)this.camera.pixels.fill(34)
      offset=this.camera.detect(look)
    }else offset=fault?null:this.scan(look)
    if(offset!==null)offset+=this.reference
    const desired = offset === null ? this.heading : Math.atan2(offset, look);
    let yaw = Math.max(-0.5, Math.min(0.5, 2.8 * (desired - this.heading)));
    let accel = 2.4 * (1 - (this.speed / this.target) ** 4);
    this.emergency = false;
    if (this.guard) accel = Math.min(accel, (this.speedLimit - this.speed) / dt);
    this.status = "Cruise";
    this.gap = Infinity;
    for (const o of this.obstacles) {
      if(o.signal&&!this.red)continue
      if(o.lane===1 || (this.passing&&o===this.obstacles[0]))continue
      const gap = o.s - this.s - 4.6;
      if (gap < -4.6 || (!o.signal && gap > this.sight)) continue;
      // Equal braking capacity for both vehicles, plus a two-metre buffer.
      const envelope = this.stoppingDistance - o.v ** 2 / (14 * this.grip) + 2;
      if (this.active && this.guard && this.speed > o.v && gap <= envelope) {
        this.emergency = true;
        accel = -7 * this.grip;
      }
      this.gap = Math.min(this.gap, gap);
      const safe =
        3 +
        Math.max(
          0,
          this.speed * 1.4 +
            (this.speed * (this.speed - o.v)) /
              (2 * Math.sqrt(2.4 * 4 * this.grip)),
        );
      accel = Math.min(
        accel,
        2.4 *
          (1 -
            (this.speed / this.target) ** 4 -
            (safe / Math.max(0.1, gap)) ** 2),
      );
      if (gap < safe * 1.3) this.status = "Following";
    }
    if (offset === null) {
      accel = Math.min(accel,-5);
      this.status = "Lane lost";
    }
    if (accel < -3 && offset !== null) this.status = "Braking";
    if (this.emergency) this.status = "Emergency brake";
    if (!this.active) {
      const k=this.keys
      yaw=((k.right?1:0)-(k.left?1:0))*Math.min(.58,this.speed*.07)
      accel=k.down?-7:k.up?3:-.25
      this.status="Manual" 
    }
    this.acceleration=Math.max(-7*this.grip,accel)
    this.speed = Math.max(0, this.speed + dt * this.acceleration);
    this.heading += yaw * dt;
    this.s += this.speed * Math.cos(this.heading) * dt;
    this.x += this.speed * Math.sin(this.heading) * dt;
    const lateral=this.x-this.road(this.s)
    this.error=lateral-this.reference
    this.peak=Math.max(this.peak,lateral)
    this.time += dt;
    for (const o of this.obstacles) {
      if(o.signal){
        if(this.red&&this.s>105.7){this.status='Red light violation';this.collided=true}
        continue
      }
      o.s += o.v * dt;
      const dx=Math.abs(this.x-this.road(o.s)-(o.lane||0)*3.9)-1.8
      const dz=Math.abs(o.s-this.s)-4.6
      this.minClearance=Math.min(this.minClearance,Math.hypot(Math.max(0,dx),Math.max(0,dz)))
      if(dx<0&&dz<0){
        this.collided = true;
        this.status = "Collision";
      }
    }
    if (!this.collided && (lateral < -1.95 || lateral > (this.scenario==="pass"?5.85:1.95))) {
      this.collided = true;
      this.status = "Lane departure";
    }
    this.trace.push([
      this.time,
      this.s,
      this.speed,
      this.error,
      this.gap,
      this.status,this.reference,this.acceleration,this.phase,
    ]);
    if (this.trace.length > 18000) this.trace.splice(0, 60);
  }
}
if (typeof module !== "undefined") module.exports = Drive;
