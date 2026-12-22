// Lightweight DOM and canvas stubs exercise the bundled event handlers in Node.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
const ids=new Map()
const noop=()=>{}
let nextFrame
const graphics={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 putImageData:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,fill:noop,
 clearRect:noop,fillRect:noop,stroke:noop}
function element(){
 return {classList:{toggle:noop},append:noop,getContext:()=>graphics,add:noop,insertRow:element,
 insertCell:element,click:noop}
}
for(const [,id] of html.matchAll(/ id="([^"]+)"/g))ids.set(id,element())
const el=id=>ids.get(id)
Object.assign(el('auto'),{checked:true})
el('weather').value='clear';el('mode').value='camera';el('target').value='22'
const context=vm.createContext({document:{getElementById:el,createElement:element},performance:{now:()=>0},
 Option:function(){},requestAnimationFrame:fn=>{nextFrame=fn}})
vm.runInContext(html.split('<script>')[1].split('</script>')[0],context)
nextFrame(100)
assert(+el('velocity').textContent>0)
el('pause').onclick()
const speed=el('velocity').textContent
nextFrame(200)
assert.equal(el('velocity').textContent,speed)
el('view').onclick()
el('weather').value='rain';el('weather').onchange()
assert.equal(el('grip').value,65)
el('scenario').value='brake';el('scenario').onchange()
el('brake').onclick()
assert.equal(vm.runInContext('d.obstacles[0].v',context),0)
el('noise').value='100';el('noise').oninput();nextFrame(300)
assert.equal(el('state').textContent,'Lane lost')
el('results').onclick()
assert(el('sim').hidden)
el('lab').onclick()
assert(!el('sim').hidden)
console.log('Standalone JS controls passed with DOM stubs.')
