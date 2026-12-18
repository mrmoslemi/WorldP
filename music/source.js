// The local project server serves whole MP3s without byte ranges.
// A local object URL lets the browser seek and loop through a loaded file.
window.musicSource = audio => {
  let request, url, pending = false, position = 0
  function load(path, start) {
    request?.abort()
    if (url) URL.revokeObjectURL(url)
    url = null
    position = 0
    pending = !!start
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    const controller = request = new AbortController()
    function ready(src) {
      audio.src = src
      if (position) audio.currentTime = position
      if (pending) play()
    }
    function play() {
      pending = false
      audio.play().catch(e => {
        if (e.name !== 'AbortError' && !controller.signal.aborted) audio.dispatchEvent(new Event('playfailed'))
      })
    }
    if (location.protocol === 'file:') return ready(path)
    fetch(path, {signal: controller.signal}).then(response => {
      if (!response.ok) throw Error(response.status)
      return response.blob()
    }).then(blob => {
      if (!controller.signal.aborted) ready(url = URL.createObjectURL(blob))
    }).catch(() => { if (!controller.signal.aborted) ready(path) })
  }
  return {
    load,
    play() { if (audio.hasAttribute('src')) return audio.play(); pending = true },
    pause() { pending = false; audio.pause() },
    active() { return pending || !audio.paused },
    seek(seconds) { position=seconds; if (audio.hasAttribute('src')) audio.currentTime=seconds }
  }
}
