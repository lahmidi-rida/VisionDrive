"use strict";
// Grayscale pinhole camera on a flat road. Pixel axes are aligned with the
// longitudinal map frame (ideal yaw stabilization). One pixel = one byte.
const paintModel=typeof module!=='undefined'?require('./paint.json'):trainedWeights
class LaneCamera {
  constructor(){
    this.w=240; this.h=84; this.f=115; this.height=1.5
    this.pixels=new Uint8Array(this.w*this.h)
    this.samples=[]
  }
  capture(d){
    const {w,h,f,height,pixels}=this
    this.learned=d.mode==="learned"
    pixels.fill(34)
    const contrast=d.weather==='fog'?.65:d.weather==='rain'?.82:1
    for(let y=3;y<h;y++){
      const z=f*height/y
      const center=w/2+(d.road(d.s+z)-d.x)*f/z
      const radius=Math.max(.6,.075*f/z)
      for(const offset of [-1.95,1.95,5.85]){
        const u=center+offset*f/z
        const end=Math.min(w-1,Math.floor(u+radius))
        for(let x=Math.max(0,Math.ceil(u-radius));x<=end;x++){
          if(d.random()>=d.noise)pixels[y*w+x]=34+Math.floor(210*contrast)
        }
      }
    }
  }
  // No access to the road model here. Threshold bright runs and reject
  // incomplete triplets using the calibrated 3.9 m marking separation.
  detect(look){
    const {w,h,f,height,pixels}=this
    this.samples=[]
    const isPaint=(i)=>{
      if(!this.learned)return pixels[i]>=140
      const ref=Math.min(pixels[i-12]??34,pixels[i+12]??34)
      return pixels[i]*paintModel.weights[0]+(pixels[i]-ref)*paintModel.weights[1]+paintModel.bias>=0
    }
    for(let y=4;y<h;y++){
      const z=f*height/y
      if(Math.abs(z-look)>Math.max(2,look*.36))continue
      const runs=[]
      for(let x=0;x<w;x++){
        if(!isPaint(y*w+x))continue
        const first=x
        while(x+1<w&&isPaint(y*w+x+1))x++
        const last=runs[runs.length-1]
        if(last&&first-last.end<=Math.max(2,.18*f/z))last.end=x
        else runs.push({first,end:x})
      }
      if(runs.length!==3)continue
      const [a,b,c]=runs.map(r=>((r.first+r.end)/2-w/2)*z/f)
      if(Math.abs(b-a-3.9)>.32||Math.abs(c-b-3.9)>.32)continue
      this.samples.push({z,y,x:(a+b+c)/3-1.95})
    }
    if(this.samples.length<2)return null
    const points=this.samples.sort((a,b)=>Math.abs(a.z-look)-Math.abs(b.z-look)).slice(0,6)
    const mean=k=>points.reduce((s,p)=>s+p[k],0)/points.length
    const z=mean('z'),x=mean('x')
    const variance=points.reduce((s,p)=>s+(p.z-z)**2,0)
    const slope=points.reduce((s,p)=>s+(p.z-z)*(p.x-x),0)/Math.max(.0001,variance)
    return x+slope*(look-z)
  }
}
if(typeof module!=='undefined')module.exports=LaneCamera;
