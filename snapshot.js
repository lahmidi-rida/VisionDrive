const scene=require('./scene'),Drive=require('./sim'),{configure}=require('./scenarios')
const d=configure(new Drive(),'pass','clear')
for(let i=0;i<600;i++)d.step()
const parts=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">']
scene(d,(color,points)=>{
  parts.push('<polygon fill="'+color+'" points="'+points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')+'"/>')
})
parts.push('</svg>')
require('fs').writeFileSync('drive.svg',parts.join('\n'))
