// Animated classroom example. Only the current language is loaded.
function mountAulaViewTour() {
  const hero = document.querySelector('.hero')
  const frame = hero?.querySelector('.hero-frame')
  const chips = hero?.querySelector('.chips')
  if (!frame || !chips || !('IntersectionObserver' in window)) return
  const chapters = [
    [0, 'Sala', 'Classroom', 'grid'],
    [5, 'Mensagem', 'Message', 'message'],
    [11, 'Apresentar', 'Present', 'present'],
    [18, 'Ficheiros', 'Files', 'folder'],
    [24, 'Entregas', 'Submissions', 'inbox']
  ]
  const section = document.createElement('figure')
  section.id = 'demonstracao'
  section.className = 'hero-frame'
  const nav = document.createElement('div')
  nav.className = 'tour-chapters wrap'
  nav.setAttribute('role','group')
  nav.innerHTML = chapters.map(([t,,,icon]) => `
    <button type="button" data-at="${t}">
      <svg class="icon" aria-hidden="true"><use href="#i-${icon}"></use></svg>
      <span></span><small>0:${String(t).padStart(2,'0')}</small>
    </button>`).join('')
  const svg = path => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>'
  section.innerHTML = `
    <figcaption class="frame-bar"><img src="/assets/brand/icon.svg" alt="">
      <strong>AulaView</strong><span class="tour-title"></span><b>30 s</b>
    </figcaption>
    <div class="tour-player">
        <video id="aulaview-film" width="1280" height="800" autoplay muted playsinline loop preload="none"></video>
        <div class="tour-controls">
          <button type="button" class="tour-play">${svg('M6 4v16l13-8Z')}</button>
          <span class="tour-time">0:00</span>
          <input type="range" min="0" max="1000" value="0">
          <span>0:30</span>
          <button type="button" class="tour-full">${svg('M4 9V4h5M15 4h5v5M4 15v5h5m6 0h5v-5')}</button>
        </div>
      </div>
    `
  const get = selector => section.querySelector(selector)
  const film = get('video')
  if (!film.canPlayType('video/mp4')) return
  const player = get('.tour-player'), toggle = get('.tour-play'), seek = get('input'), full = get('.tour-full')
  const steps = [...nav.querySelectorAll('[data-at]')]
  frame.replaceWith(section)
  chips.replaceWith(nav)
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const clock = t => '0:' + String(Math.floor(t)).padStart(2,'0')
  const label = (button, name) => { button.title = name; button.setAttribute('aria-label', name) }
  let visible = false, paused = reduced.matches, blocked = false, lang, target = null
  const tr = (pt,en) => lang === 'pt' ? pt : en

  function timeline() {
    const t = target ?? film.currentTime
    const active = steps.filter(step => Number(step.dataset.at) <= t).pop()
    for (const step of steps) {
      if (active === step) step.setAttribute('aria-current','true')
      else step.removeAttribute('aria-current')
    }
    get('.tour-time').textContent = clock(t)
    seek.value = Math.round(1000 * t / (film.duration || 30))
    seek.setAttribute('aria-valuetext', clock(t) + ' / 0:30')
    seek.style.setProperty('--pos', Number(seek.value) / 10 + '%')
  }
  function buttons() {
    label(toggle, film.paused ? tr('Reproduzir vídeo','Play video') : tr('Pausar vídeo','Pause video'))
    toggle.querySelector('path').setAttribute('d',film.paused ? 'M6 4v16l13-8Z' : 'M5 4h5v16H5zM14 4h5v16h-5z')
    label(full,document.fullscreenElement ? tr('Sair do ecrã inteiro','Exit full screen') : tr('Ecrã inteiro','Full screen'))
  }
  function sync() {
    const shown = (visible || document.fullscreenElement === player || film.webkitDisplayingFullscreen) &&
      !document.hidden && !document.querySelector('dialog[open], [data-lightbox].open') && !section.hidden
    const run = !!shown && !paused && !blocked
    film.autoplay = run
    if (!run) film.pause()
    if (shown && (run || target !== null) && !film.hasAttribute('src')) {
      film.preload = 'metadata'
      film.src = 'https://github.com/danielcodemoz/aulaview-site/releases/download/site-tour-140/aulaview-' + lang + '.mp4'
    }
    if (run && film.paused) film.play().catch(e => {
      if (e.name === 'NotAllowedError') blocked = true
      buttons()
    })
    buttons()
  }
  function jump(time) {
    target = time
    if (film.readyState >= 1) {
      film.currentTime = Math.min(time, film.duration)
      target = null
    }
    timeline()
  }
  function translate() {
    const next = document.documentElement.lang.startsWith('en') ? 'en' : 'pt'
    if (lang === next) return
    lang = next
    get('.tour-title').textContent = tr('Aula simulada','Simulated lesson')
    nav.setAttribute('aria-label',tr('Capítulos do vídeo','Video chapters'))
    steps.forEach((b,i) => { b.querySelector('span').textContent = tr(chapters[i][1],chapters[i][2]) })
    seek.setAttribute('aria-label',tr('Posição no vídeo','Video position'))
    film.setAttribute('aria-label',tr('Demonstração da consola do professor com uma turma fictícia','Teacher console demo with a simulated class'))
    film.poster = '/assets/tour-' + lang + '.webp'
    if (film.hasAttribute('src')) {
      target = target ?? film.currentTime
      film.pause()
      film.removeAttribute('src')
      film.load()
    }
    blocked = false
    sync()
  }
  film.muted = true
  film.onloadedmetadata = () => { if (target !== null) jump(target); timeline() }
  film.onplay = film.onpause = buttons
  film.ontimeupdate = timeline
  film.onerror = () => { section.hidden = true; section.replaceWith(frame); nav.replaceWith(chips) }
  toggle.onclick = film.onclick = () => { paused = !film.paused; blocked = false; sync() }
  seek.oninput = () => { jump(Number(seek.value) * (film.duration || 30) / 1000); sync() }
  for (const step of steps) step.onclick = () => {
    jump(Number(step.dataset.at))
    paused = blocked = false
    if (player.getBoundingClientRect().top < 64 || !visible) section.scrollIntoView({block:'center',behavior:'instant'})
    sync()
  }
  full.hidden = !player.requestFullscreen && !film.webkitEnterFullscreen
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (player.requestFullscreen) await player.requestFullscreen()
    else film.webkitEnterFullscreen()
  }
  reduced.addEventListener('change', () => { paused = reduced.matches; sync() })
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('fullscreenchange', sync)
  new MutationObserver(translate).observe(document.documentElement, {attributes:true,attributeFilter:['lang']})
  new MutationObserver(sync).observe(document.body, {attributes:true,attributeFilter:['open'],subtree:true})
  const lightbox = document.querySelector('[data-lightbox]')
  if (lightbox) new MutationObserver(sync).observe(lightbox,{attributes:true,attributeFilter:['class']})
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .15
    sync()
  }, {threshold:[0,.15]}).observe(player)
  translate()
  timeline()
  if (location.hash === '#demonstracao') section.scrollIntoView({behavior:'instant'})
}
document.addEventListener('DOMContentLoaded',mountAulaViewTour,{once:true})
