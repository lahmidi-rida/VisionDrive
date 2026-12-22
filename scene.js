"use strict";
// Software perspective renderer. All road and vehicle vertices are in metres.
function scene(d,paint,hood=false){
  const wet=d.weather==='rain',fog=d.weather==='fog'
  const H=hood?1.45:3.4,back=hood?-1:10.5,F=685,horizon=hood?217:156
  const yaw=d.heading*(hood?1:.57)
  const origin=d.s-back,eye=d.x-back*Math.sin(yaw)
  const sky=fog?'#d7dfdf':wet?'#93a7ba':'#a2d5ee'
  const P=(x,y,s)=>{
    const dx=x-eye,dz=s-origin,z=Math.max(.5,dz*Math.cos(yaw)+dx*Math.sin(yaw))
    return [480+F*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/z,horizon+F*(H-y)/z]
  }
  const poly=(color,...p)=>paint(color,p)
  const box=(color,x,y,w,h)=>poly(color,[x,y],[x+w,y],[x+w,y+h],[x,y+h])
  const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
  for(let i=0;i<38;i++)box(blend(wet?'#526782':'#5cadd9',sky,i/37),0,horizon*i/38,960,horizon/38+1)
  if(!wet&&!fog){
    poly('#fff4cf',...Array.from({length:32},(_,i)=>[745+33*Math.cos(i*Math.PI/16),72+33*Math.sin(i*Math.PI/16)]))
  }
  for(let layer=0;layer<3;layer++){
    const points=[[-10,horizon+4]]
    for(let i=-2;i<=66;i++){
      const x=i*16,u=x+F*yaw+d.s*.03+layer*389
      points.push([x,horizon-56+layer*20+Math.sin(u/79)*19+Math.sin(u/32)*10+Math.cos(u/11)*4])
    }
    poly(fog?'#bdced0':['#87a8b8','#658b98','#476e70'][layer],...points,[1000,horizon+4])
  }
  box(wet?'#526959':'#819867',0,horizon,960,540-horizon)
  function strip(z,end,left,right,color,y=0){
    const at=(s,x)=>P(d.road(s)+x,y,s)
    poly(color,at(z,left),at(z,right),at(end,right),at(end,left))
  }
  const end=Math.floor(origin+195)
  for(let z=end;z>=Math.floor(origin+1);z-=2){
    const road=wet?'#354656':'#454e58'
    strip(z,z+2.18,-3.3,-2.75,'#aaa99b');strip(z,z+2.18,6.65,7.2,'#aaa99b')
    strip(z,z+2.22,-2.85,6.75,road)
    for(const x of [-1.95,5.85])strip(z,z+2.32,x-.075,x+.075,'#f9f5dc')
    if(z%8<4)strip(z,z+2,1.88,2.02,'#eaf2f8')
    if(wet)for(const x of [-.72,.72,3.2,4.6])strip(z,z+2,x-.09,x+.09,'#465661')
    if(d.active&&z>d.s+2&&z<d.s+36){
      const offset=d.reference
      strip(z,z+2.32,offset-.035,offset+.035,'#52e9da',.03)
    }
  }
  if(d.scenario==='crossing'&&origin<113){
    const x=d.road(112)
    poly('#4a535b',P(-60,0,109),P(60,0,109),P(60,0,117),P(-60,0,117))
    for(let i=-2;i<6;i++)strip(110,113,i,i+.56,'#f3f1df',.02)
    strip(105,105.4,-1.95,5.85,'#ffffff')
    const panel=(u,w,low,high,col,z=108)=>poly(col,P(x+u,low,z),P(x+u+w,low,z),P(x+u+w,high,z),P(x+u,high,z))
    panel(-2.8,.14,0,4,'#28333f')
    panel(-3.2,.94,2.3,4.3,'#122236')
    panel(-3,.54,3.52,4.05,d.red?'#ff432c':'#532e31')
    panel(-3,.54,2.55,3.08,d.red?'#194638':'#54ff83')
    if(d.walker!==undefined){
      const u=d.walker
      panel(u-.14,.28,1.46,1.79,'#ae7754',112)
      panel(u-.25,.5,.65,1.47,'#ffd253',112)
      for(const side of [-1,1])panel(u+side*.13-.06,.13,0,.66,'#243457',112)
    }
  }
  function car(x,s,angle,own,stopped){
    const local=(w,y,l)=>P(x+w*Math.cos(angle)+l*Math.sin(angle),y,s+l*Math.cos(angle)-w*Math.sin(angle))
    const face=(color,...v)=>poly(color,...v.map(p=>local(...p)))
    const rect=(color,w1,w2,y1,y2,z)=>face(color,[w1,y1,z],[w2,y1,z],[w2,y2,z],[w1,y2,z])
    const base=own?'#28b8ab':stopped?'#ea714a':'#efad4a'
    const shade=own?'#147678':'#a55734',glass='#182d40'
    face('#29323a',[-1.07,.02,-2.44],[1.08,.02,-2.44],[1.08,.02,2.4],[-1.07,.02,2.4])
    for(const side of [-1,1]){
      for(const wheel of [-1.5,1.5]){
        const a=.94*side,b=.63*side
        face('#14212c',[a,.05,wheel-.34],[a,.05,wheel+.34],[a,.55,wheel+.34],[a,.55,wheel-.34])
        rect('#12202a',a,b,.05,.52,wheel-.34)
      }
      const a=.9*side,b=.69*side
      face(shade,[a,.29,-2.3],[a,.29,2.3],[a,.85,2.3],[a,.94,-2.3])
      face(glass,[a,.92,-1.96],[b,1.49,-.99],[b,1.49,.78],[a,.94,1.58])
      face(base,[a,.88,-.1],[1.12*side,.94,-.15],[1.12*side,1.05,.12],[a,1.06,.16])
    }
    face(base,[-.9,.94,1.45],[.9,.94,1.45],[.9,.85,2.3],[-.9,.85,2.3])
    face('#577785',[-.69,1.49,.78],[.69,1.49,.78],[.9,.94,1.58],[-.9,.94,1.58])
    face(base,[-.69,1.49,-.99],[.69,1.49,-.99],[.69,1.49,.78],[-.69,1.49,.78])
    face(glass,[-.81,.95,-2.03],[.81,.95,-2.03],[.69,1.49,-.99],[-.69,1.49,-.99])
    face('#345362',[-.72,1,-1.91],[.72,1,-1.91],[.62,1.4,-1.17])
    face(base,[-.9,.94,-2.3],[.9,.94,-2.3],[.82,.99,-1.95],[-.82,.99,-1.95])
    rect(base,-.9,.9,.23,.95,-2.3)
    rect('#142531',-.89,.89,.21,.42,-2.32)
    rect('#263242',-.89,.89,.69,.87,-2.32)
    rect('#de4855',-.83,.83,.752,.79,-2.34)
    for(const side of [-1,1])rect(stopped?'#fff4c4':'#ff4854',side*.54,side*.86,.7,.86,-2.35)
    rect('#eff1de',-.26,.26,.46,.61,-2.34)
    rect('#28404e',-.17,.17,.51,.55,-2.35)
  }
  const objects=[]
  for(let s=end-end%5;s>origin+2;s-=5){
    for(let side of [-1,1]){
      const x=d.road(s)+(side<0?-3.45:7.35)
      const at=(u,y,z=s)=>P(x+side*u,y,z)
      objects.push([s,()=>{
        poly('#dfe5dc',at(-.07,0),at(.07,0),at(.07,.94),at(-.07,.94))
        poly('#354355',at(-.075,.54),at(.075,.54),at(.075,.8),at(-.075,.8))
        if((s/5+side)%3===0)return
        const h=5+2*Math.sin(s*side),a=3.5+Math.sin(s*.37)
        poly('#594938',at(a-.18,0),at(a+.18,0),at(a+.18,h*.55),at(a-.18,h*.55))
        for(let j=0;j<3;j++){
          const base=h*(.17+j*.19),w=h*(.32-j*.045)
          poly(['#214d45','#286056','#387361'][j],at(a-w,base),at(a+w,base),at(a,base+h*.5))
          poly('#1f4846',at(a-w,base),at(a,base),at(a,base+h*.5))
        }
      }])
    }
  }
  for(const o of d.obstacles)if(!o.signal&&o.s>origin+2.7&&o.s<end)
    objects.push([o.s,()=>car(d.road(o.s)+3.9*(o.lane||0),o.s,Math.atan(d.road(o.s+1)-d.road(o.s)),false,!o.v)])
  objects.sort((a,b)=>b[0]-a[0]).forEach(([,draw])=>draw())
  if(fog||wet)for(let i=0;i<46;i++){
    const y=i*12,alpha=(fog?.91:.32)*Math.exp(-Math.abs(y-horizon)/105)
    box('rgba(213,225,231,'+alpha+')',0,y,960,12)
  }
  if(!hood)car(d.x,d.s,d.heading,true,d.acceleration< -2)
  if(wet)for(let i=1;i<=130;i++){
    const x=(i*277+d.time*109)%960,y=(i*173+d.time*650)%540
    poly('rgba(215,237,255,0.45)',[x,y],[x+1,y],[x-3,y+14],[x-4,y+14])
  }
}
if(typeof module!=='undefined')module.exports=scene;
