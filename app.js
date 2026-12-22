const $=id=>document.getElementById(id)
const ctx=$('road').getContext('2d'),sensor=$('sensor').getContext('2d'),chart=$('chart').getContext('2d')
let d,paused=false,hood=false,previous=performance.now(),debt=0
for(const [key,item] of Object.entries(scenarios))$('scenario').add(new Option(item.title,key))
$('scenario').value='pass'
const metrics=['Distance','Tracking error','Lead gap','Time'].map(name=>{
  const div=document.createElement('div');div.className='stat'
  const title=document.createElement('small');title.textContent=name
  const value=document.createElement('strong')
  div.append(title,value);$('stats').append(div);return value
})
function controls(){
  d.target=+$('target').value;d.grip=$('grip').value/100;d.noise=$('noise').value/100
  d.active=$('auto').checked
  d.guard=!!$('guard').checked
  d.sight=Number($('sight').value)||Infinity
  $('speedOut').textContent=(d.target*3.6).toFixed(1)+' km/h'
  $('gripOut').textContent=$('grip').value+'%'
  $('noiseOut').textContent=$('noise').value+'%'
}
function reset(preset){
  d=configure(new Drive(),$('scenario').value,$('weather').value,$('mode').value)
  if(preset){$('grip').value=Math.round(d.grip*100);$('noise').value=Math.round(d.noise*100)}
  controls();paused=false;debt=0;$('pause').textContent='Pause'
  $('brake').disabled=!d.obstacles[0].v
  $('caption').textContent=d.mode!=='scan'?'White pixels are synthetic lane paint. Teal dots mark accepted centers.':'The original detector uses one binary scanline. Switch to Pixel camera for a live image.'
}
for(const key of ['target','noise','grip','auto','guard','sight'])$(key).oninput=controls
for(const key of ['weather','scenario','mode'])$(key).onchange=()=>reset(key==='weather')
$('reset').onclick=()=>reset(false)
$('pause').onclick=()=>{
  if(d.collided)return reset(false)
  paused=!paused;$('pause').textContent=paused?'Resume':'Pause'
}
$('brake').onclick=()=>{d.obstacles[0].v=0;$('brake').disabled=true}
$('view').onclick=()=>{hood=!hood;$('view').textContent=hood?'Chase view':'Driver view'}
$('demo').onclick=()=>{
  for(const [id,value] of Object.entries({weather:'rain',scenario:'blocked',mode:'camera',sight:'25',target:'22'}))$(id).value=value
  $('auto').checked=$('guard').checked=true
  reset(true)
}
function download(name,text,type){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text],{type}));link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1200)
}
$('csv').onclick=()=>download('drive.csv','seconds,distance_m,speed_mps,error_m,gap_m,state,reference_m,acceleration_mps2,phase\n'+d.trace.map(r=>r.map(v=>v===Infinity?'':v).join(',')).join('\n'),'text/csv')
$('json').onclick=()=>download('trials.json',JSON.stringify(trials,null,2),'application/json')
for(const mode of ['scan','camera','learned'])for(const sky of Object.keys(weather)){
  const rows=trials.filter(r=>r.sky===sky&&r.mode===mode),tr=$('summary').insertRow()
  const total=k=>rows.reduce((a,r)=>a+Number(r[k]),0)
  for(const val of [mode,sky,rows.length,(total('rmse')/rows.length).toFixed(3)+' m',(100*total('lost')/total('steps')).toFixed(2)+'%',total('failed')])tr.insertCell().textContent=val
}
function show(bench){
  $('sim').hidden=bench;$('bench').hidden=!bench
  $('results').classList.toggle('on',bench);$('lab').classList.toggle('on',!bench)
}
$('results').onclick=()=>show(true);$('lab').onclick=()=>show(false)
function paint(color,points){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0])
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i])
  ctx.closePath();ctx.fill()
}
const image=sensor.createImageData(240,84)
function display(){
  scene(d,paint,hood)
  const limited=d.active && d.guard && isFinite(d.sight)
  $('distanceInfo').textContent='Stopping distance '+d.stoppingDistance.toFixed(1)+' m'+(limited?' / cap '+(d.speedLimit*3.6).toFixed(1)+' km/h':'')
  $('stopBar').max=isFinite(d.sight)?d.sight:100
  $('stopBar').value=d.stoppingDistance
  $('stopBar').title='Stopping distance relative to '+$('stopBar').max+' m'
  $('state').textContent=d.status
  $('phase').textContent=d.active?d.phase:'Arrow keys'
  $('velocity').textContent=(3.6*d.speed).toFixed(1)
  const values=[d.s.toFixed(0)+' m',d.error.toFixed(2)+' m',Number.isFinite(d.gap)?d.gap.toFixed(1)+' m':'—',d.time.toFixed(1)+' s']
  metrics.forEach((el,i)=>el.textContent=values[i])
  $('alert').textContent=d.collided?'Trial ended · '+d.status:d.status==='Lane lost'?'Lane estimate unavailable · braking':!d.active?'Manual driving · hold arrows to steer, accelerate or brake':''
  if(d.collided)$('pause').textContent='Run again'
  const cam=d.camera
  $('detected').textContent=d.mode!=='scan'?cam.samples.length+' rows':'Off'
  for(let i=0;i<cam.pixels.length;i++){
    image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=cam.pixels[i]
    image.data[i*4+3]=255
  }
  sensor.putImageData(image,0,0);sensor.fillStyle='#74ebd0'
  for(const p of cam.samples)sensor.fillRect(119+p.x*cam.f/p.z,p.y,3,1)
  chart.clearRect(0,0,840,100)
  chart.fillStyle='#40525b';chart.fillRect(0,50,840,1)
  chart.strokeStyle='#74ebd0';chart.lineWidth=2;chart.beginPath()
  for(let i=Math.max(0,d.trace.length-720);i<d.trace.length;i++)chart.lineTo(840-(d.trace.length-1-i)*840/720,50-d.trace[i][3]*25)
  chart.stroke()
}
function frame(now){
  if(!paused&&!$('sim').hidden&&!d.collided){
    debt+=Math.min(.15,(now-previous)/1000)
    while(debt>=1/60){d.step();debt-=1/60}
  }
  previous=now
  if(!$('sim').hidden)display()
  requestAnimationFrame(frame)
}
reset(true);requestAnimationFrame(frame)
for(const key of ['left','up','down','right']){
  $(key).onpointerdown=e=>{
    e.target.setPointerCapture(e.pointerId)
    $('auto').checked=false;d.active=false;d.keys[key]=true
  }
  $(key).onlostpointercapture=()=>d.keys[key]=false
}
function steer(e){
  if(!d.active&&e.key.startsWith('Arrow')){
    e.preventDefault()
    d.keys[e.key.slice(5).toLowerCase()]=e.type==='keydown'
  }
}
document.onkeydown=steer
document.onkeyup=steer
document.onvisibilitychange=()=>d.keys={}
for(const sight of [15,25,40,60]){
  const row=$('pairs').insertRow()
  row.insertCell().textContent=sight+' m'
  for(const sky of ['clear','rain','fog']){
    const runs=visibilityRuns.filter(r=>r.sky===sky && r.sight===sight && r.failed)
    const cell=row.insertCell()
    cell.textContent=runs.filter(r=>!r.guard).length+' / '+runs.filter(r=>r.guard).length
    if(cell.style)cell.style.backgroundColor=runs.length?'#65462e':'#193e39'
  }
}
$('trade').textContent=[false,true].map(flag=>{
  const group=visibilityRuns.filter(r=>r.guard===flag)
  const seconds=group.reduce((sum,r)=>sum+r.arrival,0)/group.length
  return (flag?'Limited':'Standard')+' '+group.filter(r=>r.failed).length+'/'+group.length+' failures, '+seconds.toFixed(2)+' s to 100 m on average.'
}).join(' ')
const names=Object.keys(laneData.frames)
for(const key of names)$('frame').add(new Option(key.replace(/([A-Z])/g,' $1'),key))
$('frame').onchange=()=>{
  const frame=laneData.frames[$('frame').value||names[0]]
  const drawing=[]
  for(const [key,color] of Object.entries({mark:'#fff',edge:'#fbb970',paint:'#74ebd0'})){
    const xs=frame[key]
    for(const i of [0,1]){
      if(xs[i]==null||xs[i+2]==null)continue
      const path='M'+xs[i]+' 50 L'+xs[i+2]+' 200'
      drawing.push('<path d="'+path+'" stroke="'+color+'" stroke-width="5"/>')
      for(const j of [i,i+2])drawing.push('<circle cx="'+xs[j]+'" cy="'+(j<2?50:200)+'" r="'+({mark:19,edge:11,paint:5}[key])+'" fill="none" stroke="'+color+'" stroke-width="5"/>')
    }
  }
  $('points').innerHTML=drawing.join('')
}
$('frame').onchange()
$('errors').textContent='Mean absolute error across all frames in pixels. Edges '+laneData.summary.edge.mae+', paint '+laneData.summary.paint.mae+'.'

