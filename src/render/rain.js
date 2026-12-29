import {config} from '../config.js'
const opt=config.weather
export const weatherNames=['Clear','Rain','Heavy rain']
export const bladeNames=['Auto','Slow','Fast','Off']
// The rain layer never reads back the WebGL framebuffer. Its own clock
// follows simulated time so neither streaks nor blades move while paused.
export function rainLayer(canvas){
  let mode=-1
  let c,stamp=-1,phase=0,lastAngle=.149,oldInside=false
  const drops=[],streaks=[],beads=new Float32Array(opt.drops*3)
  for(let i=0;i<opt.drops;i++){
    drops.push({x:Math.random(),y:Math.random(),r:.9+Math.random()*2.2,delay:0})
    streaks.push({x:Math.random(),y:Math.random(),v:.58+Math.random()})
  }
  return (s,d,inside,tunnel,time,low,glass)=>{
    const falling=tunnel?0:d.rain
    const rate=d.wiper===3?0:d.wiper===0?falling:d.wiper
    const run=inside&&(rate||phase>0)
    if(!falling&&!run&&(!inside||!d.rain)){
      if(!canvas.hidden)canvas.hidden=true
      stamp=-1;phase=0;lastAngle=.149;return
    }
    if(time<stamp)stamp=-1
    const dt=stamp<0?0:Math.min(.12,Math.max(0,time-stamp))
    if(mode===d.wiper*3+d.rain&&stamp>=0&&dt<1/(low?opt.lowHz:opt.hz)&&inside===oldInside)return
    mode=d.wiper*3+d.rain;oldInside=inside;stamp=time
    if(canvas.hidden)canvas.hidden=false
    c??=canvas.getContext('2d')
    const ratio=canvas.clientHeight/Math.max(1,canvas.clientWidth)
    const limit=low?opt.lowWidth:opt.width,w=Math.round(limit/Math.max(1,ratio)),h=Math.round(w*ratio)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    c.clearRect(0,0,w,h)
    const count=low?opt.lowDrops:opt.drops
    const speed=Math.min(1,Math.abs(s.speed)/25)
    c.save()
    // Sweep, beads and streaks share a fixed local glass coordinate system.
    // Project after camera motion, including roll and side glances.
    const bottom=h*.46
    const width=inside?bottom*2:w,height=inside?bottom:h
    function px(x,y){
      if(!inside||!glass)return x
      const u=x/width,v=y/height
      return w*((1-v)*((1-u)*glass[0].x+u*glass[1].x)+v*((1-u)*glass[2].x+u*glass[3].x))
    }
    function py(x,y){
      if(!inside||!glass)return y
      const u=x/width,v=y/height
      return h*((1-v)*((1-u)*glass[0].y+u*glass[1].y)+v*((1-u)*glass[2].y+u*glass[3].y))
    }
    const line=(x,y)=>c.lineTo(px(x,y),py(x,y))
    if(inside){
      c.beginPath();c.moveTo(px(0,0),py(0,0))
      line(width,0);line(width,height*.973);line(width*.51,height*.973);line(width*.45,height*.915);line(0,height*.915);c.closePath();c.clip()
    }
    if(falling){
      c.fillStyle=falling===1?'rgba(31,53,73,.055)':'rgba(29,50,71,.12)'
      c.fillRect(-w*.1,0,w*1.2,h)
      c.strokeStyle=falling===1?'rgba(206,230,248,.28)':'rgba(219,239,255,.44)'
      c.lineWidth=low?.85:1.2;c.beginPath()
      for(let i=0;i<count*falling/2;i++){
        const p=streaks[i],x=p.x*width,y=p.y*height
        const drift=(p.x-.5)*speed*.116-.008
        c.moveTo(px(x,y),py(x,y));line(x+width*drift*p.v,y+height*(.015+speed*.012)*p.v)
        p.x+=dt*drift*9;p.y+=dt*1.42*p.v
        if(p.y>=1||p.x<0||p.x>1){p.x=Math.random();p.y=p.y>=1?p.y-1:Math.random()*.1}
      }
      c.stroke()
    }
    if(inside){
      const cycle=phase+dt*(rate===2?1.46:.78)
      phase=rate?cycle%1:phase>0&&cycle<1?cycle:0
      const angle=.149+.828*(1-Math.cos(phase*Math.PI*2))
      const len=bottom*.86,base=bottom*.987
      const left=width*.12,right=width*.565,scale=h/570
      const lo=Math.min(lastAngle,angle)-.035,hi=Math.max(lastAngle,angle)+.035
      let used=0
      c.beginPath()
      for(let i=0;i<count;i++){
        const p=drops[i]
        if(!d.rain)break
        if(p.delay>0){
          if(!falling)continue
          p.delay-=dt*falling
          if(p.delay>0)continue
          p.x=Math.random();p.y=Math.random()
        }
        p.y+=dt*(p.r**3*.0024+speed*.014)
        if(p.y>1){p.delay=.25;p.y=0;continue}
        const x=p.x*width,y=p.y*bottom,r=p.r*scale
        if(y>bottom*.95)continue
        let wipe=false
        if(run)for(const anchor of [left,right]){
          const dx=x-anchor,dy=base-y,dist=dx*dx+dy*dy
          if(dist>len*len||dist<.01*len*len)continue
          const a=Math.atan2(dy,dx)
          if(a>=lo&&a<=hi){wipe=true;break}
        }
        if(wipe){p.delay=.6+Math.random()*2.3;continue}
        const rx=px(x,y),ry=py(x,y)
        beads[used++]=rx;beads[used++]=ry;beads[used++]=r
        c.moveTo(rx+r,ry);c.ellipse(rx,ry,r,r*1.28,0,0,6.284)
      }
      // Batch the three glass layers instead of swapping canvas state per bead.
      c.fillStyle='rgba(11,32,52,.44)';c.fill()
      c.fillStyle='rgba(223,246,255,.76)'
      for(let i=0;i<used;i+=3){
        const r=beads[i+2]
        c.fillRect(beads[i]-r*.55,beads[i+1]-r*.83,r*.91,r*.66)
      }
      c.fillStyle='rgba(149,207,237,.6)'
      for(let i=0;i<used;i+=3){
        const r=beads[i+2]
        c.fillRect(beads[i]-r*.57,beads[i+1]+r*.49,r*1.12,r*.52)
      }
      for(const anchor of [left,right]){
        const x=anchor+Math.cos(angle)*len,y=base-Math.sin(angle)*len
        const dx=px(x,y)-px(anchor,base),dy=py(x,y)-py(anchor,base),size=Math.hypot(dx,dy)
        c.save();c.translate(px(anchor,base),py(anchor,base));c.rotate(Math.atan2(dy,dx))
        c.fillStyle='#10171f';c.fillRect(0,-2.4*scale,size*.68,4.8*scale)
        c.fillRect(size*.14,-6*scale,size*.86,5*scale)
        c.fillStyle='#596874';c.fillRect(size*.15,-5*scale,size*.82,1.1*scale)
        c.restore()
      }
      lastAngle=angle
    }
    c.restore()
  }
}
