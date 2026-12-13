;(() => {
  const key = 'portfolio-analytics-v1'
  const control = document.querySelector('[data-analytics] select')
  let mode
  try {
    const blocked =
      navigator.globalPrivacyControl || navigator.doNotTrack === '1'
    mode = blocked ? 'off' : (localStorage.getItem(key) ?? 'count')
    if (control) {
      control.disabled = !!blocked
      control.value = mode
      control.addEventListener('change', () => {
        mode = control.value
        localStorage.setItem(key, mode)
        sessionStorage.removeItem(key)
        location.reload()
      })
    }
  } catch {
    return
  }
  if (window.portfolioTracking || mode === 'off') return
  window.portfolioTracking = true
  const page = location.pathname
    .replace(/^\/project_pages\//, '/')
    .replace(/index\.html$/, '')
  if (mode === 'count') {
    fetch('https://collect.ankanbhunia.workers.dev/', {
      method: 'POST',
      body: JSON.stringify({ count: true, page }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {})
    return
  }
  function allowed() {
    try {
      return (
        ['session', 'page'].includes(mode) &&
        localStorage.getItem(key) === mode &&
        !navigator.globalPrivacyControl &&
        navigator.doNotTrack !== '1'
      )
    } catch {
      return false
    }
  }
  if (!allowed() || !crypto.randomUUID) return
  const id = crypto.randomUUID()
  let sid = id,
    navigated = false
  function session() {
    if (localStorage.getItem(key) !== 'session') return
    try {
      const last = JSON.parse(sessionStorage.getItem(key) || 'null')
      if (last && Date.now() - last.start < 1800000) {
        sid = last.sid
        navigated = last.page !== page && page !== '/'
      }
      sessionStorage.setItem(
        key,
        JSON.stringify({
          sid,
          page,
          start: sid === id ? Date.now() : last.start,
        }),
      )
    } catch {}
  }
  session()
  let ref = ''
  try {
    ref = new URL(document.referrer).hostname.slice(0, 128)
  } catch {}
  const utm = {}
  for (const field of ['source', 'medium', 'campaign']) {
    const value = new URLSearchParams(location.search).get('utm_' + field)
    if (/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(value || '')) utm[field] = value
  }
  const start = performance.now()
  let tick = start,
    interaction = start,
    active = 0,
    depth = 0,
    seq = 0
  let visible = !document.hidden,
    sent = '',
    ended = false
  const events = []
  function record(type) {
    if (events.length < 64)
      events.push([type, Math.floor((performance.now() - start) / 1000)])
  }
  if (navigated) record('navigation')
  function advance() {
    const now = performance.now()
    if (visible)
      active += Math.max(0, Math.min(now, interaction + 60000) - tick)
    tick = now
  }
  function flush() {
    if (ended || performance.now() - start > 86400000) return
    if (!allowed()) {
      ended = true
      return
    }
    advance()
    const state = [
      Math.floor(active / 1000),
      depth,
      visible,
      events.length,
    ].join()
    if (sent === state) return
    sent = state
    const body = JSON.stringify({
      page,
      id,
      sid,
      ref,
      utm,
      seq: ++seq,
      active: Math.floor(active / 1000),
      depth,
      visible,
      events,
      lang: navigator.language.slice(0, 16),
      auto: navigator.webdriver,
      screen:
        screen.width < 600
          ? 'S'
          : screen.width < 1024
            ? 'M'
            : screen.width < 1600
              ? 'L'
              : 'XL',
    })
    fetch('https://collect.ankanbhunia.workers.dev/', {
      method: 'POST',
      body,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {
      sent = ''
    })
  }
  for (const name of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
    addEventListener(
      name,
      () => {
        advance()
        interaction = tick
        if (name === 'scroll') {
          const distance = document.documentElement.scrollHeight - innerHeight
          if (distance > 0)
            depth = Math.min(
              100,
              Math.max(depth, Math.round((100 * scrollY) / distance)),
            )
        }
      },
      { passive: true },
    )
  }
  let videoIntent = -Infinity
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(
      type,
      (e) => {
        if (e.target instanceof HTMLVideoElement)
          videoIntent = performance.now()
      },
      true,
    )
  }
  document.addEventListener(
    'change',
    (e) => {
      if (e.target.matches?.('#dataset-filter,#type-filter')) record('project')
    },
    true,
  )
  document.addEventListener(
    'play',
    (e) => {
      if (
        e.target instanceof HTMLVideoElement &&
        performance.now() - videoIntent < 1500
      )
        record('video')
    },
    true,
  )
  function click(e) {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    if (a.protocol === 'mailto:') return record('email')
    if (!/^https?:$/.test(a.protocol)) return
    const host = a.hostname
    const cv = /resume|\bcv\b/i.test(a.pathname + ' ' + a.textContent.trim())
    if (a.closest('[data-analytics]')) return
    if (host !== location.hostname) record('outbound')
    if (/\.pdf$/i.test(a.pathname)) record('pdf')
    if (cv) record('cv')
    else if (
      /paper|arxiv/i.test(a.textContent + ' ' + a.getAttribute('aria-label')) ||
      host === 'arxiv.org' ||
      /\.pdf$/i.test(a.pathname)
    )
      record('paper')
    if (/(^|\.)github\.com$/.test(host)) record('github')
    if (/^scholar\.google\./.test(host)) record('scholar')
    if (
      a.closest('.publication-links,.publication-thumbnail,.publication-card')
    )
      record('publication')
    if (
      a.closest('.research-links,.project-link') ||
      (host === location.hostname && a.pathname !== '/')
    )
      record('project')
  }
  document.addEventListener('click', click, true)
  document.addEventListener(
    'auxclick',
    (e) => {
      if (e.button === 1) click(e)
    },
    true,
  )
  function visibility(next) {
    if (visible === next) return
    advance()
    visible = next
    if (next) interaction = tick
    record(next ? 'visible' : 'hidden')
    flush()
  }
  document.addEventListener('visibilitychange', () =>
    visibility(!document.hidden),
  )
  addEventListener('pagehide', () => visibility(false))
  addEventListener('pageshow', () => visibility(!document.hidden))
  addEventListener('storage', (e) => {
    if (!e.key || e.key === key) ended = true
  })
  flush()
  setTimeout(flush, 11000)
  setInterval(() => {
    if (visible) flush()
  }, 60000)
})()
