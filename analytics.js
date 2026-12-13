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
  fetch('https://collect.ankanbhunia.workers.dev/', {
    method: 'POST',
    body: JSON.stringify({ count: true, page }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {})
})()
