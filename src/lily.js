import { lights } from './lights'
const { sin, cos, PI } = Math
const letters = 'SorayaSaoirse'
const colors = ['#fffdf2','#f7eddd','#d4c5ce','#b7d796','#8bb987','#527f70','#ffcf79']

function bouquet() {
  const points = []
  function add(x,y,z,color,dx=0,dz=0) {
    const phase = points.length * 2.4
    points.push({x,y,z,dx,dz,color,phase,char:letters[points.length % letters.length]})
  }

  // Revolve a rounded bell profile with a flared, six-lobed lip.
  function bell(x,y,z,size) {
    const profile = [4,11,15,18,19,19,18,17,16,17,21]
    profile.forEach((radius,row) => {
      const count = Math.ceil(2*PI*radius*size/5)
      for(let i=0;i<count;i++) {
        const angle = 2*PI*i/count
        const scallop = cos(6*angle)
        const rim = row === 10
        const r = size*(radius + (rim ? 2*scallop : 0))
        const drop = size*(4*row + (rim ? 3*scallop : 0))
        add(x,y+drop,z,rim || row<3 ? 0 : row>7 ? 2 : 1,
          r*cos(angle),r*sin(angle))
      }
    })
    for(let i=-1;i<=1;i++) add(x,y+42*size,z,6,i*4,0)
  }

  for(const side of [-1,0,1]) {
    const top = side === 0 ? -224 : side<0 ? -155 : -135
    const direction = side || -1
    const z = side*26
    const stem = y => {
      const u = (266-y)/(266-top)
      return side*(14+103*u)+direction*(35*u**8-13*sin(PI*u))
    }
    for(let y=266;y>=top;y-=3) {
      add(stem(y),y,z,4)
      add(stem(y)-3,y,z,5)
    }
    for(let i=0;i<5;i++) {
      const y = top+i*48
      const reach = i ? 39 : 27
      for(let j=0;j<=12;j++) {
        const u = j/12
        add(stem(y)+direction*reach*u,y+9*u-10*sin(PI*u),z,3)
      }
      bell(stem(y)+direction*reach,y+9,z,.68+i*.10)
    }
  }

  // Broad tapered leaves with a raised central vein.
  for(const [tip,height,depth] of [[-202,237,16],[196,213,42],[-74,281,-45],[82,246,-26]]) {
    for(let j=0;j<=72;j++) {
      const u = j/72
      const width = 34*sin(PI*u)**.86
      const n = Math.ceil(width/4)
      for(let k=-n;k<=n;k++) {
        const v = k/(n||1)
        const x = tip*(.08+.92*u**1.35)
        const y = 268-height*u-29*sin(PI*u)
        add(x+v*width,y+v*width*tip/height,depth+width*(1-Math.abs(v)),
          !k ? 3 : k<0 || Math.abs(k)===n ? 4 : 5)
      }
    }
  }
  return points
}

export function animate(canvas, paused) {
  const ctx = canvas.getContext('2d')
  const points = bouquet()
  const fx = lights(ctx)
  // Model depth stays within +/- 128 units. Reuse quarter-unit buckets.
  const heads = new Int32Array(1024)
  const next = new Int32Array(points.length)
  for (const p of points) {
    p.sine = sin(p.phase)
    p.cosine = cos(p.phase)
  }
  let last, frame, elapsed = 0
  let w, h, s, size, ratio

  function trace(event) {
    if (frame !== undefined) fx.add(event, elapsed)
  }

  function draw() {
    const t = elapsed
    ctx.clearRect(0,0,w,h)
    ctx.fillStyle = '#ffe0b3'
    ctx.font = Math.max(8,11*s)+'px monospace'
    for (let i=1;i<240;i++) {
      const x=w*(i*.618%1), y=h*(i*i*.37317%1)
      ctx.globalAlpha=.34+.23*sin(i+t)
      ctx.fillRect(x,y,1.4,1.4)
      if(i%13===0) ctx.fillText('+',x,y)
    }
    const a=t*.264
    const pulse=.5+.5*sin(t*.95)
    const center=h*.44+s*7*sin(t*1.15)
    fx.sky(t,w,h)
    fx.bloom(w/2,center,s,pulse)

    const sa = sin(a), ca = cos(a)
    const turn = .38*sa
    const st = sin(turn), ct = cos(turn)
    const sd = sin(t*1.6), cd = cos(t*1.6)
    heads.fill(-1)
    for (let i=points.length-1; i>=0; i--) {
      const p = points[i]
      p.depth = p.x*st + p.z*ct + p.dx*sa + p.dz*ca
      p.left = p.x*ct - p.z*st + p.dx*ca - p.dz*sa
      const bin = Math.max(0,Math.min(1023,Math.floor(p.depth*4)+512))
      next[i] = heads[bin]
      heads[bin] = i
    }

    ctx.font = size+'px monospace'
    for (let bin=0; bin<heads.length; bin++) {
      for (let i=heads[bin]; i>=0; i=next[i]) {
        const p = points[i]
        const driftY = p.sine*cd + p.cosine*sd
        const driftX = p.cosine*cd - p.sine*sd
        const x = w/2 + s*(p.left + 1.15*driftX) - size*.3
        const y = center + s*(p.y + .08*p.depth + 1.15*driftY)
        ctx.globalAlpha = Math.min(1,.72+.1*pulse+p.depth*.00125+.09*driftY)
        ctx.fillStyle = colors[p.color]
        ctx.fillText(p.char,x,y)
      }
    }
    fx.pollen(t,w/2,center,s,t*.22)
    fx.drawTrail(t)
  }

  function tick(now) {
    // Skip excess refreshes on high-refresh screens without slowing motion.
    if (now-last >= 15) {
      elapsed += Math.min(100,now-last)/1000
      last = now
      draw()
    }
    frame = requestAnimationFrame(tick)
  }

  function resize() {
    ratio = Math.min(devicePixelRatio,2)
    w = canvas.clientWidth
    h = canvas.clientHeight
    s = Math.min(w/475,h/760)
    size = Math.max(5.5,8*s)
    canvas.width = w*ratio
    canvas.height = h*ratio
    ctx.scale(ratio,ratio)
    draw()
  }

  function sync() {
    if (paused || document.hidden) {
      cancelAnimationFrame(frame)
      frame = undefined
    } else if (frame === undefined) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function setPaused(nextPaused) {
    paused = nextPaused
    sync()
  }
  resize()
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',sync)
  canvas.addEventListener('pointerdown',trace)
  canvas.addEventListener('pointermove',trace)
  sync()
  return {
    setPaused,
    destroy() {
      window.removeEventListener('resize',resize)
      document.removeEventListener('visibilitychange',sync)
      canvas.removeEventListener('pointerdown',trace)
      canvas.removeEventListener('pointermove',trace)
      setPaused(true)
    },
  }
}
