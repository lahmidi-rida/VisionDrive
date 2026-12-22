const sharp=require('sharp')
const Drive=require('./sim'),scene=require('./scene'),{configure}=require('./scenarios')
const {once}=require('events')
async function render(){
for(const name of ['pass','crossing']){
 const d=configure(new Drive(),name,'clear')
 for(let frame=0;frame<144;frame++){
  for(let i=0;i<8;i++)d.step()
  const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540">']
  scene(d,(color,points)=>svg.push('<polygon fill="'+color+'" points="'+points.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')+'"/>'))
  svg.push('<rect x="20" y="18" width="395" height="55" rx="10" fill="#10222e"/><text x="36" y="53" font-family="DejaVu Sans" font-size="20" fill="#83edd0">VisionDrive   /   '+d.phase+'   /   '+(d.speed*3.6).toFixed(0)+' km/h</text></svg>')
  const buf=await sharp(Buffer.from(svg.join(''))).removeAlpha().raw().toBuffer()
  if(!process.stdout.write(buf))await once(process.stdout,'drain')
 }
}
}
render()
