const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8')
const code=['camera.js','sim.js','scenarios.js','scene.js','app.js'].map(read).join('\n;\n')
const data='const trainedWeights='+read('paint.json')+';const trials='+JSON.stringify(JSON.parse(read('results.json')))+';\n'
const studies='const visibilityRuns='+read('visibility.json')+';const laneData='+read('lanes.json')+';\n'
const html=read('studio.html').replace('/*BUNDLE*/',()=>data+studies+code)
fs.writeFileSync('index.html',html)
