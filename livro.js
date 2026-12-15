/* Paulo & Karina · v3 */
const by = id => document.getElementById(id)
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

/* ---------- Cabeçalho e menu ---------- */
const header = by('topo'), menu = by('menu'), nav = by('nav')
function setNav(open){
 nav.classList.toggle('open', open)
 header.classList.toggle('nav-open', open)
 menu.setAttribute('aria-expanded', String(open))
 menu.querySelector('.sr-only').textContent = open ? 'Fechar menu' : 'Abrir menu'
}
menu.addEventListener('click', e => { e.stopPropagation(); setNav(!nav.classList.contains('open')) })
nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false) })
document.addEventListener('click', e => { if (!nav.contains(e.target)) setNav(false) })
document.addEventListener('keydown', e => {
 if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); menu.focus() }
})
const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8)
addEventListener('scroll', onScroll, { passive: true }); onScroll()

/* Link ativo no menu */
const navLinks = [...nav.querySelectorAll('a')]
if ('IntersectionObserver' in window) {
 const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
   if (!en.isIntersecting) return
   navLinks.forEach(a => {
    if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
   })
  })
 }, { rootMargin: '-45% 0px -50% 0px' })
 document.querySelectorAll('main section[id]').forEach(s => spy.observe(s))
}

/* ---------- Revelar ao rolar ---------- */
window.__revealReady = true
const revealables = document.querySelectorAll('[data-reveal]')
if ('IntersectionObserver' in window && !reduceMotion.matches) {
 const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target) }
 }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
 revealables.forEach(el => io.observe(el))
} else {
 revealables.forEach(el => el.classList.add('is-in'))
}

/* ---------- Filme de fundo no topo (16:9 / 9:16) ---------- */
const film = by('filme'), sound = by('sound'), hero = document.querySelector('.hero')
const FILES = {
 h: { src: 'video/KarinaPaulo_UmAnelSo_16x9.mp4', poster: 'video/poster.jpg' },
 v: { src: 'video/KarinaPaulo_UmAnelSo_16x9.mp4', poster: 'video/poster_9x16.jpg' }
}
const portrait = matchMedia('(orientation: portrait)')
const wanted = () => portrait.matches ? 'v' : 'h'
const fmtOf = url => /9x16/.test(url || '') ? 'v' : 'h'
let current = null, inView = true

function autoplayAllowed(){ return !reduceMotion.matches || !film.muted }
function tryPlay(){
 if (!inView && film.muted) return
 const p = film.play()
 if (p && p.catch) p.catch(() => {
  // sem permissão para tocar com som: volta ao mudo e tenta de novo
  if (!film.muted) { film.muted = true; syncSound(); if (autoplayAllowed()) film.play().catch(() => {}) }
 })
}
function loadFormat(fmt){
 const t = film.currentTime || 0, wasPlaying = !film.paused
 current = fmt
 film.poster = FILES[fmt].poster
 film.querySelectorAll('source').forEach(s => s.remove())
 film.src = FILES[fmt].src
 film.addEventListener('loadedmetadata', () => { try { if (t) film.currentTime = t % (film.duration || Infinity) } catch {} }, { once: true })
 film.load()
 if (wasPlaying || autoplayAllowed()) tryPlay()
}
function syncFormat(){
 const fmt = wanted()
 if (fmt !== current) loadFormat(fmt)
}
film.muted = true
current = fmtOf(film.currentSrc) // fonte escolhida pelo navegador (atributo media)
if (film.currentSrc && current !== wanted()) loadFormat(wanted())
else if (!film.currentSrc) { current = null; film.addEventListener('loadstart', () => { current = fmtOf(film.currentSrc); syncFormat() }, { once: true }) }
film.poster = FILES[wanted()].poster
if (portrait.addEventListener) portrait.addEventListener('change', syncFormat)
else if (portrait.addListener) portrait.addListener(syncFormat)
addEventListener('orientationchange', () => setTimeout(syncFormat, 200))
let resizeTimer
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(syncFormat, 250) })

/* O filme termina com o próprio cartão "Paulo & Karina": o título do topo some nesse trecho */
const CREDITS = 5.8 // segundos finais (cartão de título + escurecimento)
film.addEventListener('timeupdate', () => {
 const d = film.duration
 hero.classList.toggle('is-credits', !!d && film.currentTime >= d - CREDITS)
})

/* Botão de som: o único controle */
function syncSound(){
 const on = !film.muted && !film.paused
 sound.setAttribute('aria-label', on ? 'Desativar som' : 'Ativar som')
 sound.classList.toggle('is-on', on)
}
sound.addEventListener('click', () => {
 if (film.muted || film.paused) {
  film.muted = false
  if (film.paused) tryPlay()
 } else {
  film.muted = true
  if (reduceMotion.matches) film.pause() // sem animação automática: para junto com o som
 }
 syncSound()
})
;['play', 'pause', 'volumechange'].forEach(ev => film.addEventListener(ev, syncSound))
syncSound()
/* O filme começa direto, sem botão: tenta com som; se o navegador bloquear,
   toca na hora sem som e liga o som no primeiro clique, toque ou tecla na página */
const GESTOS = ['click', 'touchend', 'keydown']
function soundOnFirstGesture(e){
 if (e.target && e.target.closest && e.target.closest('#sound')) { stopWaiting(); return } // o próprio botão cuida do som
 if (navigator.userActivation && !navigator.userActivation.isActive) return // rolagem não conta como gesto
 film.muted = false
 const p = film.play()
 const ok = () => { stopWaiting(); syncSound() }
 if (p && p.then) p.then(ok, err => { if (err && err.name === 'AbortError') return ok(); film.muted = true; film.play().catch(() => {}); syncSound() })
 else ok()
}
function stopWaiting(){ GESTOS.forEach(g => removeEventListener(g, soundOnFirstGesture, true)) }
;(function startDirect(){
 const mutedStart = () => {
  film.muted = true
  GESTOS.forEach(g => addEventListener(g, soundOnFirstGesture, true))
  if (!reduceMotion.matches) film.play().catch(() => {})
  syncSound()
 }
 if (reduceMotion.matches) { film.autoplay = false; film.pause(); mutedStart(); return }
 film.muted = false
 const p = film.play()
 if (p && p.then) p.then(syncSound, mutedStart)
 else mutedStart()
})()

/* Economiza bateria: pausa o vídeo mudo quando o topo sai da tela */
if ('IntersectionObserver' in window) {
 new IntersectionObserver(([en]) => {
  inView = en.isIntersecting
  if (!film.muted) return
  if (!inView) film.pause()
  else if (!reduceMotion.matches) tryPlay()
 }, { threshold: 0 }).observe(hero)
}

/* Legendas do filme: só a linha em inglês, com entrada e saída suaves */
const subs = by('legenda'), subLine = subs && subs.querySelector('p')
const CUES = Array.isArray(window.LEGENDAS_FILME) ? window.LEGENDAS_FILME.filter(c => c && c.en) : []
if (subs && CUES.length) {
 let shown = null, swap = 0, loop = 0
 const place = () => { subs.style.top = (hero.offsetTop + hero.offsetHeight) + 'px' }
 place(); addEventListener('resize', place); addEventListener('load', place)
 const setCue = c => {
  if (c === shown) return
  shown = c; clearTimeout(swap)
  const reveal = () => { if (shown) { subLine.textContent = shown.en; subs.classList.add('is-on') } }
  if (subs.classList.contains('is-on')) { subs.classList.remove('is-on'); swap = setTimeout(reveal, 300) }
  else reveal()
 }
 const tick = () => { const t = film.currentTime; setCue(CUES.find(c => t >= c.start && t < c.end) || null) }
 const run = () => { tick(); loop = film.paused ? 0 : requestAnimationFrame(run) }
 film.addEventListener('play', () => { cancelAnimationFrame(loop); run() })
 ;['pause', 'seeked', 'timeupdate'].forEach(ev => film.addEventListener(ev, tick))
 film.addEventListener('emptied', () => setCue(null))
 if (!film.paused) run()
}

/* Cabeçalho transparente sobre o vídeo */
const onHero = () => header.classList.toggle('on-hero', scrollY < hero.offsetHeight - header.offsetHeight)
addEventListener('scroll', onHero, { passive: true }); addEventListener('resize', onHero); onHero()

/* ---------- Mapa da lua de mel ---------- */
const place = by('place')
const places = [
 [place.querySelector('h3').textContent, place.querySelector('p').textContent],
 ['Valfenda · Kaitoke', 'Em meio à mata do Parque Regional de Kaitoke, perto de Wellington, fica a clareira que virou Valfenda nos filmes. A gente já se imagina passeando por ali de mãos dadas.'],
 ['Lothlórien · Glenorchy', 'Na Ilha Sul, a estrada de Glenorchy até Paradise passa entre as faias que deram vida à floresta de Lothlórien. Mais um lugar pra gente se perder entre as árvores e as montanhas.']
]
const pins = document.querySelectorAll('.map button')
pins.forEach(pin => pin.addEventListener('click', () => {
 pins.forEach(p => p.setAttribute('aria-pressed', String(p === pin)))
 const [title, txt] = places[pin.dataset.id]
 place.querySelector('h3').textContent = title
 place.querySelector('p').textContent = txt
 if (!reduceMotion.matches) place.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' })
 const r = place.getBoundingClientRect()
 if (r.bottom > innerHeight || r.top < 0) place.scrollIntoView({ block: 'nearest', behavior: reduceMotion.matches ? 'auto' : 'smooth' })
}))

/* ---------- Cardápio: um item aberto por vez ---------- */
const courses = document.querySelectorAll('.menu-list details')
courses.forEach(el => el.addEventListener('toggle', () => {
 if (el.open) courses.forEach(d => { if (d !== el) d.open = false })
}))

/* ---------- Receitas: livro em tela cheia, páginas que seguem o dedo ---------- */
const book = by('livro')
if (book) {
 const section = book.closest('section'), stage = by('bookStage')
 const pages = [...book.querySelectorAll(':scope > .page')]
 const N = pages.length          // guarda, rosto, 12 × (ilustração, receita), fim, guarda, contracapa
 const BACK = pages[N - 1]        // a contracapa ocupa a tela inteira no fim
 const SPREADS = (N - 1) / 2      // aberturas de duas páginas; a última posição é a contracapa
 const prevBtn = by('bookPrev'), nextBtn = by('bookNext'), count = by('bookCount')
 const endMark = document.createComment('fim das páginas'); BACK.after(endMark)
 const el = (cls, parent) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (parent) parent.append(d); return d }
 const verso = el('page page-verso page-paper', book)
 const cast = el('fold-cast', book), castBand = el('fold-band cast-band', cast)
 const flap = el('flap', book)
 const shadeFront = el('fold-band shade-front'), shadeBack = el('fold-band shade-back')
 el('grip grip-l', book); el('grip grip-r', book)
 let single = false, ready = false, W = 0, H = 0, pos = 0, turn = null, raf = 0, ptr = null, fading = false

 const maxPos = () => single ? N - 1 : SPREADS
 const pair = p => single ? [null, pages[p] || null] : p >= SPREADS ? [BACK, null] : [pages[2 * p], pages[2 * p + 1]]
 const origin = s => single ? (s === 'R' ? 0 : -W) : (s === 'R' ? W : 0)
 const slotMap = (s, w) => s === 'R' ? [1, 0, 0, 1, 0, 0] : [-1, 0, 0, 1, w, 0] // papel -> caixa da página (é a própria inversa)
 const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]
 const apply = (A, p) => ({ x: A[0] * p.x + A[2] * p.y + A[4], y: A[1] * p.x + A[3] * p.y + A[5] })
 const css = A => 'matrix(' + A.map(v => +v.toFixed(5)).join(',') + ')'
 const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
 const reduced = () => reduceMotion.matches

 function setClip(node, pts){
  const v = pts == null ? '' : pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + pts.map(p => p.x.toFixed(1) + 'px ' + p.y.toFixed(1) + 'px').join(',') + ')'
  node.style.clipPath = v; node.style.webkitClipPath = v
 }
 function restore(p){
  if (p.parentNode === book) return
  if (p === verso) return book.append(p)
  const nextIn = pages.slice(pages.indexOf(p) + 1).find(x => x.parentNode === book)
  book.insertBefore(p, nextIn || endMark)
 }
 // volta tudo ao estado de repouso: nenhuma camada de dobra, sombra ou verso fica para trás
 function hideAll(){
  shadeFront.remove(); shadeBack.remove()
  pages.concat(verso).forEach(p => {
   restore(p)
   p.style.visibility = 'hidden'; p.style.transform = ''; p.style.width = ''; p.style.zIndex = ''
   setClip(p, null)
  })
  flap.style.visibility = 'hidden'; cast.style.visibility = 'hidden'; setClip(cast, null)
 }
 function show(p, slot, z, left = origin(slot), width = ''){
  p.dataset.slot = slot; p.style.left = left + 'px'; p.style.width = width; p.style.zIndex = z; p.style.visibility = 'visible'
 }

 function a11y(){
  const shown = pair(pos).filter(Boolean)
  pages.forEach(p => { const on = shown.includes(p); p.inert = !on; if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true') })
  const nums = shown.map(p => pages.indexOf(p) + 1)
  const label = nums.length > 1 ? `Páginas ${nums[0]} e ${nums[1]} de ${N}` : `Página ${nums[0]} de ${N}`
  const title = shown.map(p => p.dataset.title).filter((t, i, a) => t && a.indexOf(t) === i).join(', ')
  const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = ' · ' + title
  count.replaceChildren(label, sr)
  prevBtn.disabled = pos === 0; nextBtn.disabled = pos === maxPos()
  if (document.activeElement && document.activeElement.disabled) book.focus({ preventScroll: true })
 }

 function paint(){
  hideAll()
  const [L, R] = pair(pos), wide = !single && pos === SPREADS
  if (L) show(L, 'L', 2, wide ? 0 : origin('L'), wide ? 2 * W + 'px' : '')
  if (R) show(R, 'R', 2)
  book.classList.toggle('at-end', wide)
  book.classList.remove('is-turning')
  a11y()
 }

 // geometria de cada virada: lado da lombada, origem e largura da folha que gira
 function geom(dir){
  if (single) return { slot: 'R', ox: 0, w: W, fromCover: dir > 0 }
  if (dir > 0 && pos === SPREADS - 1) return { slot: 'L', ox: 0, w: 2 * W, fromCover: false, wide: true } // a contracapa vem cobrir
  if (dir < 0 && pos === SPREADS) return { slot: 'L', ox: 0, w: 2 * W, fromCover: true, wide: true }     // a contracapa se abre
  return dir > 0 ? { slot: 'R', ox: W, w: W, fromCover: true } : { slot: 'L', ox: 0, w: W, fromCover: true }
 }

 /* Uma virada: a frente recortada pela dobra, o verso refletido pela linha da dobra,
    as páginas de baixo aparecendo e sombras que acompanham a dobra. */
 function makeTurn(dir, yc){
  if (dir > 0 ? pos >= maxPos() : pos <= 0) return null
  const p = pos, g = geom(dir), t = Object.assign({ dir, yc, mode: 'peek', other: null, under: [] }, g)
  if (single) {
   t.back = verso
   if (dir > 0) { t.front = pages[p]; t.under = [[pages[p + 1], 'R']] }
   else { t.front = pages[p - 1]; t.under = [[pages[p], 'R']] }
  } else if (g.wide) {
   const s = dir > 0 ? p : p - 1
   t.front = BACK; t.back = verso; t.under = [[pages[2 * s], 'L'], [pages[2 * s + 1], 'R']]
  } else if (dir > 0) {
   t.front = pages[2 * p + 1]; t.back = pages[2 * p + 2]; t.under = [[pages[2 * p + 3], 'R']]; t.other = [pages[2 * p], 'L']
  } else {
   t.front = pages[2 * p]; t.back = pages[2 * p - 1]; t.under = [[pages[2 * p - 2], 'L']]; t.other = [pages[2 * p + 1], 'R']
  }
  t.backSlot = t.slot === 'R' ? 'L' : 'R'
  if (t.back === verso) verso.className = 'page page-verso ' + (t.front.matches('.page-leather, .page-endpaper') ? 'page-endpaper' : 'page-paper')
  t.C = { x: t.w, y: yc }
  const away = { x: -t.w, y: yc }
  t.rest = t.fromCover ? t.C : away; t.done = t.fromCover ? away : t.C
  t.P = { ...t.rest }
  t.hasUnder = t.under.some(([u]) => u)
  hideAll()
  if (t.other) show(t.other[0], t.other[1], 2)
  t.under.forEach(([u, s]) => { if (u) show(u, s, 2) })
  show(t.front, t.slot, 4, t.ox, t.w + 'px')
  flap.style.left = cast.style.left = t.ox + 'px'
  flap.style.width = cast.style.width = t.w + 'px'
  flap.style.visibility = 'visible'
  flap.append(t.back)
  show(t.back, t.backSlot, '', 0, t.w + 'px')
  t.front.append(shadeFront); t.back.append(shadeBack)
  book.classList.add('is-turning')
  turn = t
  draw(t)
  return t
 }

 function constrain(P, yc, w){
  let { x, y } = P
  const D = Math.hypot(w, H)
  let dx = x, dy = y - yc, d = Math.hypot(dx, dy) // o canto fica preso à lombada pela largura da folha
  if (d > w) { x = dx / d * w; y = yc + dy / d * w }
  dx = x; dy = y - (H - yc); d = Math.hypot(dx, dy)
  if (d > D) { x = dx / d * D; y = (H - yc) + dy / d * D }
  return { x, y }
 }
 function clipPoly(poly, n, k, side){
  const out = [], f = p => side * (p.x * n.x + p.y * n.y - k)
  for (let i = 0; i < poly.length; i++) {
   const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b)
   if (fa >= 0) out.push(a)
   if ((fa >= 0) !== (fb >= 0)) { const s = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s }) }
  }
  return out
 }
 function band(node, G, M, d, w){
  const L = 3 * (2 * W + H), q = { x: -d.y, y: d.x }
  node.style.width = w.toFixed(1) + 'px'; node.style.height = L + 'px'
  node.style.transform = css(mul(G, [d.x, d.y, q.x, q.y, M.x - q.x * L / 2, M.y - q.y * L / 2]))
 }
 function draw(t){
  const w = t.w, P = t.P = constrain(t.P, t.yc, w), C = t.C
  const dx = C.x - P.x, dy = C.y - P.y, len = Math.hypot(dx, dy)
  const fm = slotMap(t.slot, w), bm = slotMap(t.backSlot, w)
  if (len < 1) {
   setClip(t.front, null); setClip(t.back, []); cast.style.visibility = 'hidden'
   shadeFront.style.width = shadeBack.style.width = '0px'
   return
  }
  const n = { x: dx / len, y: dy / len }, M = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 }, k = M.x * n.x + M.y * n.y
  const rect = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: H }, { x: 0, y: H }]
  const U = clipPoly(rect, n, k, -1), F = clipPoly(rect, n, k, 1)
  setClip(t.front, U.map(p => apply(fm, p)))
  const refl = [1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.y, 1 - 2 * n.y * n.y, 2 * k * n.x, 2 * k * n.y]
  t.back.style.transform = css(mul(fm, mul(refl, bm)))
  setClip(t.back, F.map(p => apply(bm, p)))
  cast.style.visibility = t.hasUnder ? 'visible' : 'hidden'
  setClip(cast, F.map(p => apply(fm, p)))
  const ref = Math.min(w, W)
  band(shadeFront, fm, M, { x: -n.x, y: -n.y }, clamp(len * .3, 8, ref * .22))
  band(shadeBack, bm, M, n, clamp(len * .35, 10, ref * .3))
  band(castBand, fm, M, n, clamp(len * .5, 12, ref * .35))
 }

 function tween(t, to, ms, arc, done){
  cancelAnimationFrame(raf)
  const from = { ...t.P }, t0 = performance.now(), sgn = t.yc ? -1 : 1
  t.to = to
  const step = now => {
   if (turn !== t) return
   const k = ms > 0 ? Math.min(1, (now - t0) / ms) : 1
   const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
   t.P = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e + sgn * arc * Math.sin(Math.PI * e) }
   draw(t)
   if (k < 1) raf = requestAnimationFrame(step)
   else if (done) done()
  }
  raf = requestAnimationFrame(step)
 }
 function end(t, completed){
  if (!t || turn !== t) return
  cancelAnimationFrame(raf)
  turn = null
  if (completed) pos = clamp(pos + t.dir, 0, maxPos())
  paint()
 }
 const settle = () => { if (turn) end(turn, turn.mode === 'anim' && turn.to === turn.done) }

 function go(dir){
  if (reduced()) return fadeTo(pos + dir)
  let t = turn
  if (t && t.mode === 'anim') { settle(); t = null }
  if (t && (t.dir !== dir || t.mode === 'drag')) { end(t, false); t = null }
  if (!t) t = makeTurn(dir, H)
  if (!t) return
  t.mode = 'anim'
  tween(t, t.done, t.w > W ? 1250 : 1050, H * .14, () => end(t, true))
 }
 function jump(n){
  n = clamp(n, 0, maxPos())
  if (turn) end(turn, false)
  if (n === pos) return
  if (reduced()) return fadeTo(n)
  pos = n; paint()
 }
 function fadeTo(n){
  n = clamp(n, 0, maxPos())
  if (n === pos) return
  if (turn) end(turn, false)
  pos = n
  if (!book.animate) return paint()
  if (fading) return
  fading = true
  const out = book.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' })
  out.finished.then(() => {
   paint(); fading = false; out.cancel()
   book.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' })
  })
 }

 /* Ponteiro: clicar ou tocar na página, arrastar, deslizar */
 const local = e => { const r = book.getBoundingClientRect(), s = r.width / (single ? W : 2 * W) || 1; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s } }
 const paperX = (pt, g) => g.slot === 'R' ? pt.x - g.ox : g.ox + g.w - pt.x
 function zone(pt){
  // a página inteira responde: a da direita avança, a da esquerda volta
  // (no celular, o terço esquerdo volta e o resto avança)
  if (pt.y < 0 || pt.y > H) return 0
  if (pos === 0) return 1
  if (pos === maxPos()) return -1
  return pt.x > (single ? W * .33 : W) ? 1 : -1
 }
 function follow(t, pt, p){
  const x0 = paperX(p.pt0, t), yAbs = t.yc ? Math.min(pt.y, H) : Math.max(pt.y, 0)
  let x = paperX(pt, t), y = yAbs
  if (t.fromCover) {
   // pegou longe da borda: a folha sai do repouso e alcança o dedo aos poucos, sem salto
   const s = Math.max(t.w * .2, t.w + x0), dx = x - x0, yRel = clamp(t.yc + pt.y - p.pt0.y, 0, H)
   x = Math.min(t.w, t.w + dx * 2 * t.w / s)
   y = yRel + (yAbs - yRel) * Math.min(1, Math.abs(dx) / (t.w * .4))
  } else { x = -t.w + (x - x0) * 2 * t.w / Math.max(40, t.w - x0) } // a folha vem de fora da tela
  return { x, y }
 }
 book.addEventListener('pointerdown', e => {
  if (ptr || (e.pointerType === 'mouse' && e.button !== 0)) return
  if (turn && turn.mode === 'anim') settle()
  const pt = local(e), dir = zone(pt)
  if (!dir) return
  if (e.pointerType === 'mouse') { e.preventDefault(); book.focus({ preventScroll: true }) }
  ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, pt0: pt, dir, yc: pt.y > H / 2 ? H : 0, moved: false, hist: [[e.clientX, e.timeStamp]] }
  try { book.setPointerCapture(e.pointerId) } catch {}
 })
 book.addEventListener('pointermove', e => {
  if (!ptr) return hover(e)
  if (e.pointerId !== ptr.id) return
  ptr.hist.push([e.clientX, e.timeStamp]); if (ptr.hist.length > 6) ptr.hist.shift()
  if (!ptr.moved) {
   if (Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0) < 6) return
   ptr.moved = true
   if (reduced()) return
   if (turn && (turn.dir !== ptr.dir || turn.yc !== ptr.yc)) end(turn, false)
   if (!turn && !makeTurn(ptr.dir, ptr.yc)) { ptr = null; return }
   turn.mode = 'drag'; book.classList.add('is-dragging')
  }
  if (!turn || turn.mode !== 'drag') return
  cancelAnimationFrame(raf)
  turn.P = follow(turn, local(e), ptr); draw(turn)
 })
 function release(e, cancelled){
  if (!ptr || (e && e.pointerId !== ptr.id)) return
  const p = ptr; ptr = null
  book.classList.remove('is-dragging')
  if (e) try { book.releasePointerCapture(e.pointerId) } catch {}
  if (!p.moved) { if (!cancelled) go(p.dir); return }
  const t = turn, dxs = e ? e.clientX - p.x0 : 0
  if (e && !cancelled && Math.hypot(dxs, e.clientY - p.y0) < 14) return go(p.dir) // toque um pouco tremido ainda é toque
  if (reduced() || !t || t.mode !== 'drag') {
   if (!cancelled && Math.abs(dxs) > 30) go(dxs < 0 ? 1 : -1)
   return
  }
  const h = p.hist, dt = Math.max(1, h[h.length - 1][1] - h[0][1]), v = (h[h.length - 1][0] - h[0][0]) / dt
  const span = t.done.x - t.rest.x, prog = (t.P.x - t.rest.x) / span
  const sign = Math.sign(span) * (t.slot === 'R' ? 1 : -1)
  let complete = prog > .28
  if (v * sign > .45) complete = true
  if (v * sign < -.45) complete = false
  if (cancelled) complete = false
  t.mode = 'anim'
  const to = complete ? t.done : t.rest
  tween(t, to, clamp(Math.abs(to.x - t.P.x) / (2 * t.w) * 950, 220, 800), complete ? H * .05 : 0, () => end(t, complete))
 }
 book.addEventListener('pointerup', e => release(e, false))
 book.addEventListener('pointercancel', e => release(e, true))
 book.addEventListener('lostpointercapture', e => { if (ptr && e.pointerId === ptr.id) release(e, true) })
 // segurança: nenhuma virada fica parada no meio (janela perde o foco, aba escondida)
 addEventListener('blur', () => { if (ptr) release(null, true); else if (turn && turn.mode !== 'anim') end(turn, false) })
 document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ptr) release(null, true); settle() } })

 // ao passar o mouse perto de um canto, ele se levanta um pouco
 function hover(e){
  if (e.pointerType !== 'mouse' || reduced()) return
  if (turn && turn.mode !== 'peek') return
  const pt = local(e), dir = zone(pt)
  book.style.cursor = dir ? 'pointer' : ''
  let want = null
  if (dir) {
   const g = geom(dir), yc = pt.y > H / 2 ? H : 0
   if (g.fromCover && g.w - paperX(pt, g) < W * .16 + 30 && Math.abs(pt.y - yc) < H * .12 + 30) want = { dir, yc }
  }
  if (want) {
   if (turn && (turn.dir !== want.dir || turn.yc !== want.yc)) end(turn, false)
   if (!turn && !makeTurn(want.dir, want.yc)) return
   if (!turn.peeking) { turn.peeking = true; const d = Math.min(W * .12, 58); tween(turn, { x: turn.w - d, y: want.yc ? H - d * .75 : d * .75 }, 300, 0) }
  } else unpeek()
 }
 function unpeek(){
  const t = turn
  if (!t || t.mode !== 'peek') return
  t.peeking = false
  tween(t, t.rest, 240, 0, () => end(t, false))
 }
 book.addEventListener('pointerleave', () => { if (!ptr) { unpeek(); book.style.cursor = '' } })
 document.addEventListener('pointermove', e => { if (!ptr && turn && turn.mode === 'peek' && !book.contains(e.target)) unpeek() }, { passive: true })

 prevBtn.addEventListener('click', () => go(-1))
 nextBtn.addEventListener('click', () => go(1))
 section.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || !e.target.closest('.book')) return
  const k = { ArrowRight: () => go(1), ArrowLeft: () => go(-1), PageDown: () => go(1), PageUp: () => go(-1), Home: () => jump(0), End: () => jump(maxPos()) }[e.key]
  if (k) { e.preventDefault(); k() }
 })

 /* Tamanho: o livro ocupa a seção inteira; no computador, cada página é metade da tela;
    no celular, uma página na tela toda. Começa aberto (guarda + folha de rosto; no celular, a folha de rosto). */
 function measure(){
  const sw = stage.clientWidth, sh = stage.clientHeight
  const one = innerWidth <= 820 || sw < sh * 1.1
  const w = one ? sw : sw / 2, h = sh
  if (ready && w === W && h === H && one === single) return false
  if (turn) end(turn, false)
  if (!ready) pos = one ? 1 : 0
  else if (one !== single) pos = one ? (pos >= SPREADS ? N - 1 : 2 * pos + 1) : Math.min(Math.floor(pos / 2), SPREADS)
  single = one; W = w; H = h; ready = true
  book.classList.toggle('single', single)
  book.style.setProperty('--pw', W + 'px'); book.style.setProperty('--ph', H + 'px')
  return true
 }
 // receitas longas: a letra diminui um pouco até caber
 function fit(){
  book.querySelectorAll('.page-recipe .page-inner').forEach(n => {
   n.style.removeProperty('--fit')
   for (let f = 1; n.scrollHeight > n.clientHeight + 1 && f > .8;) { f -= .025; n.style.setProperty('--fit', f.toFixed(3)) }
  })
 }
 // as ilustrações já carregadas antes de virar a página
 const preload = () => book.querySelectorAll('img').forEach(img => { img.loading = 'eager'; if (img.decode) img.decode().catch(() => {}) })
 if ('IntersectionObserver' in window) {
  const near = new IntersectionObserver(([en]) => { if (en.isIntersecting) { preload(); near.disconnect() } }, { rootMargin: '1200px 0px' })
  near.observe(section)
 } else preload()

 section.classList.add('is-live')
 book.classList.add('is-ready')
 by('bookNav').hidden = false
 measure(); paint(); fit()
 if ('ResizeObserver' in window) new ResizeObserver(() => { if (measure()) { paint(); fit() } }).observe(stage)
 else addEventListener('resize', () => { if (measure()) { paint(); fit() } })
 if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit)
}

/* ---------- Presente ---------- */
const box = by('giftBox')
by('giftOpen').addEventListener('click', () => { by('copied').textContent = ''; box.showModal() })
document.querySelectorAll('dialog').forEach(d => {
 d.querySelector('.close').addEventListener('click', () => d.close())
 if (d.classList.contains('modal')) d.addEventListener('click', e => { if (e.target === d) d.close() })
})
by('copy').addEventListener('click', async () => {
 const msg = box.querySelector('blockquote')
 try {
  await navigator.clipboard.writeText(msg.textContent)
  by('copied').textContent = 'Mensagem copiada.'
 } catch {
  const range = document.createRange()
  range.selectNodeContents(msg)
  getSelection().removeAllRanges(); getSelection().addRange(range)
  by('copied').textContent = 'A mensagem está selecionada. Use a opção Copiar.'
 }
})

/* ---------- Álbum: apresentação ---------- */
const pics = [
 ['beijo', 'Um beijo à mesa'],
 ['sol', 'O sol no rosto, a gente bem perto'],
 ['colo', 'Um abraço pra descansar'],
 ['cachoeira', 'Um beijo ao som da cachoeira'],
 ['rio', 'Nós dois à beira do rio'],
 ['sorvete', 'Um sorvete pra cada um'],
 ['porta', 'Condado de Prata, em Nova Prata'],
 ['casinha', 'É aqui que vamos dizer “sim”!']
]
const player = by('viewer'), photo = by('still'), toggle = by('toggle'), last = pics.length
let index = 0, timer = null, running = false
function play(on){
 clearTimeout(timer); running = on && index < last && player.open
 toggle.textContent = index === last ? 'Rever' : running ? 'Pausar' : 'Continuar'
 if (running) timer = setTimeout(() => show(index + 1, true), 4900)
}
function show(i, go){
 index = (i + last + 1) % (last + 1)
 photo.hidden = index === last; by('end').hidden = index !== last
 if (index < last) {
  const [name, alt] = pics[index]; photo.alt = alt; photo.src = 'fotos/' + name + '.jpg'
  if (!reduceMotion.matches) photo.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 450 })
  by('caption').textContent = (index + 1) + ' / ' + last + '  ·  ' + alt
 } else by('caption').textContent = ''
 play(go)
}
let filmWasPlaying = false
function start(i = 0, go = true){ filmWasPlaying = !film.paused; if (filmWasPlaying) film.pause(); player.showModal(); show(i, go) }
by('play').addEventListener('click', () => start())
document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => start(+b.dataset.photo, false)))
by('restart').addEventListener('click', () => show(0, true))
by('prev').addEventListener('click', () => show(index - 1, false))
by('next').addEventListener('click', () => show(index + 1, false))
toggle.addEventListener('click', () => index === last ? show(0, true) : play(!running))
player.addEventListener('close', () => { play(false); if (document.fullscreenElement) document.exitFullscreen(); if (filmWasPlaying) tryPlay() })
by('full').hidden = !document.fullscreenEnabled
by('full').addEventListener('click', async () => {
 try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() }
 catch { by('full').hidden = true }
})
player.addEventListener('keydown', e => {
 if (e.key === 'ArrowRight') by('next').click()
 if (e.key === 'ArrowLeft') by('prev').click()
 if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle.click() }
})
let touchX
player.addEventListener('touchstart', e => touchX = e.touches[0].clientX, { passive: true })
player.addEventListener('touchend', e => { const diff = e.changedTouches[0].clientX - touchX; if (Math.abs(diff) > 70) show(index - Math.sign(diff), false) })
document.addEventListener('visibilitychange', () => { if (document.hidden && player.open) play(false) })
if (location.hash === '#apresentacao') start()
