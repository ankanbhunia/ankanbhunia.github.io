;(() => {
  const page = document.currentScript?.dataset.page
  if (!page || window.portfolioTracking) return
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return
  try {
    // Continue honoring declines saved before the switch to page totals.
    if (localStorage.getItem('portfolio-analytics-v1') === 'off') return
  } catch {
    return
  }
  window.portfolioTracking = true
  function send(values) {
    fetch('https://collect.ankanbhunia.workers.dev/', {
      method: 'POST',
      body: JSON.stringify({ page, ...values }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    }).catch(() => {})
  }

  let ref = ''
  try {
    const url = new URL(document.referrer)
    if (/^https?:$/.test(url.protocol) && !/^[\d.]+$|:/.test(url.hostname))
      ref = url.hostname
  } catch {}
  send({ count: true, ref })

  // One sample per load, ending at the first hide. No page or user identifier.
  let last = performance.now()
  let active = 0
  let depth = 0
  let sampled = false
  const activity = new AbortController()
  function advance() {
    const now = performance.now()
    active += Math.min(now - last, 60000)
    last = now
  }
  function start() {
    if (sampled || document.hidden) return
    last = performance.now()
    for (const type of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
      addEventListener(
        type,
        () => {
          advance()
          if (type === 'scroll') {
            const range = document.documentElement.scrollHeight - innerHeight
            if (range > 0)
              depth = Math.max(depth, Math.min(100, (100 * scrollY) / range))
          }
        },
        { passive: true, signal: activity.signal },
      )
    }
    function finish() {
      if (sampled) return
      sampled = true
      advance()
      activity.abort()
      send({
        seconds: Math.min(1800, Math.floor(active / 1000)),
        quartile: Math.floor(depth / 25),
      })
    }
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) finish()
      },
      { signal: activity.signal },
    )
    addEventListener('pagehide', finish, { signal: activity.signal })
  }
  if (document.hidden)
    document.addEventListener('visibilitychange', start, { once: true })
  else start()

  function click(e) {
    const link = e.target.closest?.('a[href]')
    if (!link || !/^https?:$/.test(link.protocol)) return
    const host = link.hostname
    const label =
      link.textContent.trim() + ' ' + (link.getAttribute('aria-label') || '')
    if (/resume|\bcv\b/i.test(link.pathname + ' ' + label))
      send({ click: 'CV' })
    else if (/(^|\.)github\.com$/.test(host)) send({ click: 'GitHub' })
    else if (
      /\bpaper\b|arxiv/i.test(label) ||
      host === 'arxiv.org' ||
      /\.pdf$/i.test(link.pathname)
    )
      send({ click: 'Paper' })
  }
  document.addEventListener('click', click, true)
  document.addEventListener(
    'auxclick',
    (e) => {
      if (e.button === 1) click(e)
    },
    true,
  )
})()
