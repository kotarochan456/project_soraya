const { sin, cos, PI } = Math

// Reuse a soft light texture instead of blurring thousands of glyphs.
function halo(rgb) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const brush = tile.getContext('2d')
  const fade = brush.createRadialGradient(64,64,0,64,64,64)
  fade.addColorStop(0, 'rgba('+rgb+',1)')
  fade.addColorStop(.45, 'rgba('+rgb+',.42)')
  fade.addColorStop(1, 'rgba('+rgb+',0)')
  brush.fillStyle = fade
  brush.fillRect(0,0,128,128)
  return tile
}

export function lights(ctx) {
  const rose = halo('255,116,161')
  const gold = halo('255,190,83')
  const trail = []

  function sparkle(x,y,r,opacity) {
    ctx.globalAlpha = opacity * .48
    ctx.drawImage(gold,x-r*3,y-r*3,r*6,r*6)
    ctx.globalAlpha = opacity
    ctx.fillStyle = '#ffe4ac'
    ctx.fillRect(x-.6,y-r,1.2,r*2)
    ctx.fillRect(x-r,y-.6,r*2,1.2)
  }

  let nextStar = 1 + Math.random() * 2
  let star
  function sky(t,w,h) {
    if (t >= nextStar) {
      const direction = Math.random() < .5 ? -1 : 1
      const start = .03 + Math.random() * .62 + (direction < 0 ? .32 : 0)
      star = { start, direction, born: nextStar }
      nextStar += 3 + Math.random() * 2
    }
    if (!star) return
    const progress = (t - star.born) / 2.1
    if (progress >= 1.15) return

    // Let the head cross the bottom before fading the trailing light.
    const travelX = star.direction * .32 * w
    const x = star.start * w + travelX * progress
    const y = h * progress
    const length = Math.min(.14, 110 / Math.hypot(travelX,h))
    const endX = x - travelX * length
    const endY = y - h * length
    const tail = ctx.createLinearGradient(x,y,endX,endY)
    tail.addColorStop(0,'#fff2cd')
    tail.addColorStop(1,'#ffcf9100')
    ctx.globalAlpha = Math.min(1, progress * 10, (1.15 - progress) / .15)
    ctx.strokeStyle = tail
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(endX,endY)
    ctx.stroke()
    sparkle(x,y,3,ctx.globalAlpha)
  }
  function bloom(x,y,s,pulse) {
    for (const side of [-1,0,1]) {
      const cx = x+s*(side ? side*146 : -43)
      const cy = y+s*(side ? -48 : -115)
      ctx.globalAlpha = .13+.12*pulse
      ctx.drawImage(rose,cx-91*s,cy-160*s,182*s,320*s)
      ctx.globalAlpha = .06+.09*pulse
      ctx.drawImage(gold,cx-55*s,cy-113*s,110*s,226*s)
    }
  }
  function pollen(t,x,y,s,angle) {
    ctx.font = Math.max(8,11*s)+'px monospace'
    ctx.fillStyle = '#ffdc91'
    for(let i=0;i<32;i++) {
      const age = (t/5+i*.618)%1
      const a = angle+i*2.4
      const px = x+s*((115+75*age)*cos(a)+10*sin(i+t*2))
      const py = y+s*(45+74*sin(a)-225*age)
      ctx.globalAlpha = sin(age*PI)*.85
      ctx.fillText(i%4 ? '.' : '+',px,py)
    }
  }

  function add(event,t) {
    const last = trail.at(-1)
    if (last && last.t === t && event.type === 'pointermove') {
      last.x = event.offsetX
      last.y = event.offsetY
      return
    }
    if (trail.length >= 48) trail.shift()
    trail.push({x:event.offsetX,y:event.offsetY,t})
  }

  function drawTrail(t) {
    while (trail.length && t-trail[0].t >= .8) trail.shift()
    for (const p of trail) {
      const age = (t-p.t)/.8
      sparkle(p.x+9*sin(p.t*34)*age,p.y-23*age,4-3*age,(1-age)**2)
    }
  }
  return { sky, bloom, pollen, add, drawTrail }
}





