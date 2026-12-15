import { useEffect, useRef, useState } from 'react'
import { animate } from './lily'

export default function App() {
  const [opened, setOpened] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const audio = useRef(null)
  const mixer = useRef(null)

  useEffect(() => () => {
    mixer.current?.context.close()
    mixer.current = null
  }, [])

  function playMusic() {
    const song = audio.current
    setFailed(false)
    try {
      if (!mixer.current && window.AudioContext) {
        const context = new AudioContext()
        const gain = context.createGain()
        gain.gain.value = 0
        gain.connect(context.destination)
        context.createMediaElementSource(song).connect(gain)
        mixer.current = { context, gain }
      }
      // Start both operations during the tap, before any asynchronous work.
      const resume = mixer.current?.context.resume()
      Promise.all([resume, song.play()]).catch(error => {
        if (error.name !== 'AbortError') {
          song.pause()
          setFailed(true)
        }
      })
    } catch {
      song.play().catch(() => setFailed(true))
    }
  }

  function fadeIn() {
    setPlaying(true)
    if (!mixer.current) return
    const { context, gain } = mixer.current
    const now = context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(.65, now + 3)
  }

  const canvas = useRef(null)
  const player = useRef(null)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const initiallyPaused = useRef(paused)
  useEffect(() => {
    if (!opened) return
    const animation = animate(canvas.current, initiallyPaused.current)
    player.current = animation
    return () => animation.destroy()
  }, [opened])

  function togglePlayback() {
    player.current.setPaused(!paused)
    setPaused(!paused)
  }
  return <main data-paused={paused}>
    <audio ref={audio} loop preload="metadata"
      src={import.meta.env.BASE_URL + 'audio/Sagip Jan Roberts Lyric Visualizer.mp3'}
      onPlaying={fadeIn} onPause={() => setPlaying(false)} />
    {!opened ? <section className="intro">
      <div aria-hidden="true">&#10023; &#9790; &#10023;</div>
      <h1>Soraya Saoirse</h1>
      <button onClick={() => { playMusic(); setOpened(true) }}>Open</button>
    </section> : <>
    <button className="music" aria-label={playing ? 'Pause music' : 'Play music'}
      onClick={() => playing ? audio.current.pause() : playMusic()}>
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        <path d={playing ? 'M15 8Q19 12 15 16M18 5Q25 12 18 19' : 'M16 9l6 6m0-6-6 6'} />
      </svg>
    </button>
    {failed && <small role="status">Music unavailable. Tap the speaker to retry.</small>}
    <canvas ref={canvas} role="img" aria-label="Three sprigs of lily of the valley formed from the letters of Soraya Saoirse" />
    <div className="moon" aria-hidden="true">&#10023; &#9790; &#10023;</div>
    <h1><span>Soraya Saoirse</span></h1>
    <button aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={togglePlayback}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d={paused ? 'M4 2L14 8L4 14Z' : 'M4 3h2v10H4zM10 3h2v10h-2z'} />
      </svg>
    </button>
    </>}
  </main>
}





