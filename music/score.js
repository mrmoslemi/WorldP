(() => {
  const {tracks, lists} = window.flamesMusic
  const panel = document.querySelector('#score')
  const get = id => panel.querySelector('#score-' + id)
  const audio = panel.querySelector('audio')
  const source = window.musicSource(audio)
  const [elapsed, duration] = panel.querySelectorAll('time')
  const select = get('list'), seek = get('seek'), volume = get('volume')
  const clock = n => Math.floor(n/60) + ':' + String(Math.floor(n%60)).padStart(2,'0')
  let current = -1
  for (const [label, ids] of Object.entries(lists)) select.add(new Option(label+' · '+ids.length,label))
  let queue = lists.Master
  const saved = key => { try { return localStorage.getItem('flames.music.'+key) } catch { return null } }
  function save(key,value) { try { localStorage.setItem('flames.music.'+key,value) } catch {} }
  const follow = get('follow')
  follow.checked = saved('follow') !== 'off'
  let enabled = saved('paused') !== 'yes'
  let automatic = false
  function setEnabled(on) {
    enabled = on
    save('paused', on ? 'no' : 'yes')
  }
  volume.value = saved('volume') ?? .28
  audio.volume = +volume.value
  volume.oninput = () => { audio.volume = +volume.value; save('volume',volume.value) }
  function update() {
    const playing = !audio.paused
    document.querySelector('#score-toggle').classList.toggle('playing',playing)
    get('play').textContent = playing ? 'Ⅱ' : '▶'
    get('play').setAttribute('aria-label',playing ? 'Pause music' : 'Play music')
  }
  async function play() {
    get('error').textContent = ''
    try { await source.play() } catch (e) {
      if (e.name !== 'AbortError') blocked()
    }
  }
  function load(i,start) {
    current=i
    const [name,title,seconds]=tracks[i]
    const cover=lists.Realms.includes(i)?name:'Trinara'
    panel.querySelector('.score-cover').style.backgroundImage='linear-gradient(transparent,#09171bf5),url("music/covers/'+cover+'.jpg")'
    get('place').textContent=i===0?'Main theme':name
    get('title').textContent=title
    get('error').textContent=''
    source.load('music/album/'+name+'.mp3',start)
    seek.max=seconds
    seek.value=0
    elapsed.textContent='0:00'
    duration.textContent=clock(seconds)
    draw()

  }
  function draw() {
    const box=get('queue')
    box.replaceChildren()
    for (const id of queue) {
      const [name,title,seconds]=tracks[id]
      const item=document.createElement('button')
      item.innerHTML='<span><small>'+name+'</small>'+title+'</span><time>'+clock(seconds)+'</time>'
      item.setAttribute('aria-current',id===current)
      item.onclick=()=>manual(id)
      box.append(item)
    }
    const active=box.querySelector('[aria-current=true]')
    active?.scrollIntoView({block:'nearest'})
  }
  function manual(id) {
    automatic = false
    setEnabled(true)
    load(id,true)
  }
  function followPage() {
    if (!follow.checked || !panel.dataset.theme) return
    const id = tracks.findIndex(([name]) => name === panel.dataset.theme)
    if (id < 0) return
    automatic = true
    if (!queue.includes(id)) {
      select.value = 'Master'
      queue = lists.Master
    }
    if (id !== current) load(id,enabled)
    else draw()
  }
  follow.onchange=()=>{
    save('follow',follow.checked ? 'on' : 'off')
    if (follow.checked) followPage()
    else automatic = false
  }
  select.onchange=()=>{
    automatic = false
    queue=lists[select.value]
    if(queue.includes(current)) draw()
    else load(queue[0],source.active())
  }
  function step(n){manual(queue[(queue.indexOf(current)+n+queue.length)%queue.length])}
  get('play').onclick=()=>{
    setEnabled(!source.active())
    if (enabled) play()
    else {
      source.pause()
      get('error').textContent=''
    }
  }
  get('next').onclick=()=>step(1)
  get('back').onclick=()=>step(-1)
  get('loop').onclick=()=>{audio.loop=!audio.loop;get('loop').setAttribute('aria-pressed',audio.loop)}
  audio.onended=()=>{
    if (!enabled) return
    if (automatic) play()
    else step(1)
  }
  audio.onplay=()=>{get('error').textContent=''; update()}
  audio.onpause=update
  audio.onloadedmetadata=()=>{if(Number.isFinite(audio.duration))seek.max=audio.duration}
  audio.ontimeupdate=()=>{seek.value=audio.currentTime;elapsed.textContent=clock(audio.currentTime)}
  seek.oninput=()=>{source.seek(+seek.value)}
  function blocked() {
    get('error').textContent='Press play to start music.'
    update()
  }
  audio.addEventListener('playfailed',blocked)
  // Browsers can deny the first play until a trusted interaction.
  function unlock(e) {
    if (!e.isTrusted || !enabled || current < 0 || source.active() || panel.contains(e.target)) return
    if (e.type==='keydown' && (e.repeat || e.metaKey || e.ctrlKey || e.altKey)) return
    play()
  }
  document.addEventListener('click',unlock,true)
  document.addEventListener('keydown',unlock,true)
  panel.addEventListener('themechange',followPage)
  if (follow.checked) followPage()
  else load(0,enabled)
})()
