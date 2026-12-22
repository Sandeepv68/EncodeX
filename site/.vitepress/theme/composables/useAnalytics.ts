declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
    ENCODEX_ADS?: { id: string; conversions?: Record<string, string> }
  }
}

function gtag(...args: unknown[]) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag(...args)
  }
}

// ── Basic event tracking ─────────────────────────────────────

/**
 * Sends a generic analytics event to gtag when available.
 *
 * No-ops when the gtag runtime is not present, making it safe to call during SSR
 * or when analytics is not loaded.
 * @param {string} eventName - GA4 event name.
 * @param {Record<string, string | number | boolean>} [params] - Optional event parameters.
 * @returns {void}
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
) {
  gtag('event', eventName, params)
}

/**
 * Tracks a download button click with platform and asset context.
 *
 * @param {string} platform - Platform/asset key selected by the user.
 * @param {string} fileName - Downloaded file name.
 * @param {string} version - Release version associated with the download.
 * @returns {void}
 */
export function trackDownload(platform: string, fileName: string, version: string) {
  trackEvent('download_click', {
    platform,
    file_name: fileName,
    version,
    page_location: window.location.href,
  })
}

/**
 * Tracks a click on a homepage feature card.
 *
 * @param {string} featureTitle - Visible feature title that was clicked.
 * @returns {void}
 */
export function trackFeatureClick(featureTitle: string) {
  trackEvent('feature_card_click', {
    feature_title: featureTitle,
    page_location: window.location.href,
  })
}

/**
 * Tracks a click on a blog post entry.
 *
 * @param {string} postTitle - Blog post title that was clicked.
 * @returns {void}
 */
export function trackBlogClick(postTitle: string) {
  trackEvent('blog_post_click', {
    post_title: postTitle,
    page_location: window.location.href,
  })
}

/**
 * Tracks an outbound link click with destination and label context.
 *
 * @param {string} url - Destination URL.
 * @param {string} linkText - Visible link text.
 * @returns {void}
 */
export function trackExternalLink(url: string, linkText: string) {
  trackEvent('external_link_click', {
    outbound_url: url,
    link_text: linkText,
    page_location: window.location.href,
  })
}

/**
 * Tracks a locale/language switch on the site.
 *
 * @param {string} newLocale - Locale code the user switched to.
 * @returns {void}
 */
export function trackLocaleSwitch(newLocale: string) {
  trackEvent('locale_switch', {
    new_locale: newLocale,
    page_location: window.location.href,
  })
}

/**
 * Tracks navigation clicks within the docs.
 *
 * @param {string} docTitle - Doc title or label that was clicked.
 * @returns {void}
 */
export function trackDocNavClick(docTitle: string) {
  trackEvent('docs_nav_click', {
    doc_title: docTitle,
    page_location: window.location.href,
  })
}

// ── Conversion tracking ──────────────────────────────────────

/**
 * Tracks a download as a lead/conversion event.
 *
 * Sends a GA4 `generate_lead` event and, when configured, also emits a Google Ads
 * conversion event using the build-time conversion id mapping.
 * @param {string} platform - Platform/asset key selected by the user.
 * @param {string} fileName - Downloaded file name.
 * @param {string} version - Release version associated with the download.
 * @returns {void}
 */
export function trackDownloadConversion(platform: string, fileName: string, version: string) {
  gtag('event', 'generate_lead', {
    currency: 'USD',
    value: 0,
    platform,
    file_name: fileName,
    version,
    page_location: typeof window !== 'undefined' ? window.location.href : '',
  })

  // Google Ads conversion tag — fires only when GOOGLE_ADS_CONVERSION_ID is
  // set at build time (see site/.vitepress/config.mts head). Nothing is sent
  // from the site until the Ads account + conversion action exist.
  const ads = typeof window !== 'undefined' ? window.ENCODEX_ADS : undefined
  if (ads?.id) {
    const label = ads.conversions?.download || 'undefined'
    gtag('event', 'conversion', {
      send_to: `${ads.id}/${label}`,
      value: 0,
      currency: 'USD',
    })
  }
}

// ── Scroll depth tracking ────────────────────────────────────

/**
 * Initializes one-time scroll depth tracking for the current page lifecycle.
 *
 * Emits `scroll_depth` events at configured thresholds and resets fired markers on
 * VitePress SPA navigation events.
 * @returns {void}
 */
export function initScrollDepthTracking() {
  if (typeof window === 'undefined') return

  const thresholds = [25, 50, 75, 90, 100]
  const fired = new Set<number>()

  function checkScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight
    if (docHeight <= 0) return
    const percent = Math.round((scrollTop / docHeight) * 100)

    for (const t of thresholds) {
      if (percent >= t && !fired.has(t)) {
        fired.add(t)
        trackEvent('scroll_depth', {
          percent_scrolled: t,
          page_path: window.location.pathname,
        })
      }
    }
  }

  let ticking = false
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        checkScroll()
        ticking = false
      })
      ticking = true
    }
  }, { passive: true })

  // Reset on navigation (VitePress SPA)
  window.addEventListener('vitepress:page-change', () => {
    fired.clear()
  })
}

// ── Site search tracking ─────────────────────────────────────

/**
 * Tracks a site search query event.
 *
 * @param {string} query - Search term entered by the user.
 * @param {number} [resultsCount] - Optional number of results returned.
 * @returns {void}
 */
export function trackSiteSearch(query: string, resultsCount?: number) {
  trackEvent('search', {
    search_term: query,
    ...(resultsCount != null ? { results_count: resultsCount } : {}),
  })
}

/**
 * Initializes listeners that capture VitePress local-search input.
 *
 * Observes search dialog insertion and reports non-trivial query changes as
 * `search` analytics events.
 * @returns {void}
 */
export function initSearchTracking() {
  if (typeof window === 'undefined') return

  // VitePress local search fires on the input; observe the search dialog
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (!(node instanceof HTMLElement)) continue
        const dialog = node.closest?.('.VPSearch') || node.querySelector?.('.VPSearch')
        if (!dialog) continue

        const input = dialog.querySelector('input[type="search"], input:not([type])') as HTMLInputElement | null
        if (!input) continue

        let lastValue = input.value
        input.addEventListener('input', () => {
          const val = input.value.trim()
          if (val && val !== lastValue && val.length >= 3) {
            trackSiteSearch(val)
          }
          lastValue = val
        })
      }
    }
  })

  observer.observe(document.body, { childList: true, subtree: true })
}

// ── 404 error tracking ───────────────────────────────────────

/**
 * Tracks a 404 page view event.
 *
 * @param {string} url - Missing page path.
 * @param {string} [referrer] - Referrer URL, if available.
 * @returns {void}
 */
export function track404(url: string, referrer?: string) {
  trackEvent('page_not_found', {
    page_path: url,
    referrer: referrer || document.referrer || '',
  })
}

/**
 * Initializes 404 detection for the VitePress not-found page.
 *
 * Checks on load and after SPA navigation, emitting a tracking event when the
 * not-found view is present.
 * @returns {void}
 */
export function init404Tracking() {
  if (typeof window === 'undefined') return

  // Check if the VitePress 404 page is displayed
  const check404 = () => {
    const vp404 = document.querySelector('.VPNotFound')
    if (vp404) {
      track404(window.location.pathname)
    }
  }

  check404()
  window.addEventListener('vitepress:page-change', check404)
}

// ── Email (mailto) click tracking ────────────────────────────

/**
 * Tracks clicks on mailto links.
 *
 * @param {string} email - Email address extracted from the mailto link.
 * @returns {void}
 */
export function trackMailtoClick(email: string) {
  trackEvent('email_click', {
    email_address: email,
    page_location: window.location.href,
  })
}

/**
 * Initializes delegated click tracking for mailto links.
 *
 * Listens at the document level and records the target email when a mailto anchor
 * is activated.
 * @returns {void}
 */
export function initMailtoTracking() {
  if (typeof window === 'undefined') return

  document.addEventListener('click', (e) => {
    const anchor = (e.target as HTMLElement).closest('a[href^="mailto:"]')
    if (!anchor) return
    const href = anchor.getAttribute('href') || ''
    const email = href.replace('mailto:', '').split('?')[0]
    if (email) trackMailtoClick(email)
  })
}

// ── Outbound download tracking (GitHub release links) ────────

/**
 * Tracks clicks on GitHub release download URLs.
 *
 * @param {string} url - Full download URL.
 * @param {string} fileName - File name derived from the URL.
 * @returns {void}
 */
export function trackOutboundDownload(url: string, fileName: string) {
  trackEvent('outbound_download', {
    download_url: url,
    file_name: fileName,
    page_location: window.location.href,
  })
}

/**
 * Initializes delegated tracking for outbound GitHub release download links.
 *
 * Captures clicks on release asset links and records the destination URL and filename.
 * @returns {void}
 */
export function initOutboundDownloadTracking() {
  if (typeof window === 'undefined') return

  document.addEventListener('click', (e) => {
    const anchor = (e.target as HTMLElement).closest('a[href]')
    if (!anchor) return
    const href = anchor.getAttribute('href') || ''
    if (href.includes('github.com') && href.includes('/releases/download/')) {
      const fileName = href.split('/').pop() || ''
      trackOutboundDownload(href, fileName)
    }
  })
}

// ── Engagement timing ────────────────────────────────────────

/**
 * Initializes engagement-time milestone tracking.
 *
 * Fires one-time events at fixed time thresholds and clears pending timers on SPA
 * navigation to avoid stale page attribution.
 * @returns {void}
 */
export function initEngagementTiming() {
  if (typeof window === 'undefined') return

  const milestones = [30, 60, 120]
  const fired = new Set<number>()

  const timers = milestones.map((seconds) => {
    return setTimeout(() => {
      if (!fired.has(seconds)) {
        fired.add(seconds)
        trackEvent('engagement_time', {
          seconds,
          page_path: window.location.pathname,
        })
      }
    }, seconds * 1000)
  })

  window.addEventListener('vitepress:page-change', () => {
    timers.forEach(clearTimeout)
    fired.clear()
    // Re-init on next page would require re-calling this function,
    // but for SPA we just clear old timers
  })
}

// ── SHA copy / expand tracking ───────────────────────────────

/**
 * Tracks when a release checksum is copied.
 *
 * @param {string} version - Release version whose checksum was copied.
 * @returns {void}
 */
export function trackShaCopy(version: string) {
  trackEvent('sha_copy', { version })
}

/**
 * Tracks when a release checksum section is expanded.
 *
 * @param {string} version - Release version whose checksum was expanded.
 * @returns {void}
 */
export function trackShaExpand(version: string) {
  trackEvent('sha_expand', { version })
}

// ── Feature card click tracking (homepage card grids) ────────

/**
 * Initializes delegated click tracking for homepage feature cards.
 *
 * Detects clicks on card links and reports the card title as a feature interaction.
 * @returns {void}
 */
export function initFeatureCardTracking() {
  if (typeof window === 'undefined') return

  document.addEventListener('click', (e) => {
    const anchor = (e.target as HTMLElement).closest('a')
    if (!anchor) return
    const card = anchor.closest('.card')
    if (!card) return
    const title = card.querySelector('.card-head')?.textContent?.trim().replace(/\s+/g, ' ')
    if (title) trackFeatureClick(title)
  })
}

// ── Hero CTA tracking ────────────────────────────────────────

/**
 * Initializes delegated tracking for hero call-to-action clicks.
 *
 * Classifies hero CTA clicks (download, GitHub, or generic) and emits a `cta_click` event.
 * @returns {void}
 */
export function initHeroCtaTracking() {
  if (typeof window === 'undefined') return

  document.addEventListener('click', (e) => {
    const anchor = (e.target as HTMLElement).closest('a')
    if (!anchor) return
    if (!anchor.closest('.VPHero')) return
    const href = anchor.getAttribute('href') || ''
    const cta = /\/download$/.test(href)
      ? 'hero-download'
      : href.includes('github.com')
        ? 'hero-github'
        : 'hero-cta'
    trackEvent('cta_click', { cta, page_location: window.location.href })
  })
}

// ── Custom dimensions & user properties ──────────────────────

/**
 * Sets GA4 user properties and custom dimension mappings for the current visitor.
 *
 * Derives locale and coarse device/OS-architecture context from the URL and user agent
 * without collecting personal identifiers.
 * @returns {void}
 */
export function initUserProperties() {
  if (typeof window === 'undefined') return

  // Detect locale from URL
  const path = window.location.pathname
  let locale = 'en'
  if (path.startsWith('/es/')) locale = 'es'
  else if (path.startsWith('/fr/')) locale = 'fr'
  else if (path.startsWith('/de/')) locale = 'de'
  else if (path.startsWith('/pt/')) locale = 'pt-BR'
  else if (path.startsWith('/zh/')) locale = 'zh-CN'
  else if (path.startsWith('/hi/')) locale = 'hi'

  const osArch = detectOsArch()

  gtag('set', 'user_properties', {
    locale,
    platform: navigator.platform,
    device_type: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
    os_arch: osArch,
  })

  gtag('set', {
    custom_map: {
      dimension1: 'locale',
      dimension2: 'platform',
      dimension3: 'device_type',
      dimension4: 'os_arch',
    },
  })
}

/**
 * Best-effort OS + CPU-architecture string for GA4 (e.g. "windows-x64",
 * "windows-arm64", "macos-arm64", "linux-x86_64"). Categorical only — no
 * device identifiers or personal data. Falls back to "unknown" when the
 * client hints API is unavailable.
 * @returns {string}
 */
function detectOsArch(): string {
  const ua = navigator.userAgent || ''
  let os: string
  if (/Windows/i.test(ua)) os = 'windows'
  else if (/Macintosh|Mac OS X|iPad|iPhone/i.test(ua)) os = 'macos'
  else if (/Android/i.test(ua)) os = 'android'
  else if (/Linux/i.test(ua)) os = 'linux'
  else os = 'other'

  let arch: string
  if (/ARM64|aarch64/i.test(ua)) arch = 'arm64'
  else if (/WOW64|x86_64/.test(ua)) arch = 'x64'
  else arch = 'unknown'

  return `${os}-${arch}`
}

// ── Core Web Vitals ──────────────────────────────────────────

/**
 * Initializes Core Web Vitals reporting (LCP, CLS, INP) to analytics.
 *
 * Uses PerformanceObserver where supported and safely no-ops in unsupported browsers.
 * @returns {void}
 */
export function initCoreWebVitals() {
  if (typeof window === 'undefined') return

  // LCP
  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      const last = entries[entries.length - 1] as PerformanceEntry & { startTime: number; size: number; url?: string }
      if (last) {
        trackEvent('core_web_vital', {
          metric_name: 'LCP',
          metric_value: Math.round(last.startTime),
          metric_delta: last.size || 0,
          page_path: window.location.pathname,
        })
      }
    })
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true })
  } catch { /* not supported */ }

  // CLS
  try {
    let clsValue = 0
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!(entry as { hadRecentInput?: boolean }).hadRecentInput) {
          clsValue += (entry as { value: number }).value
        }
      }
    })
    clsObserver.observe({ type: 'layout-shift', buffered: true })

    // Report CLS on page hide
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && clsValue > 0) {
        trackEvent('core_web_vital', {
          metric_name: 'CLS',
          metric_value: Math.round(clsValue * 1000) / 1000,
          page_path: window.location.pathname,
        })
      }
    })
  } catch { /* not supported */ }

  // INP (Interaction to Next Paint)
  try {
    const inpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      const worst = entries.reduce((max, entry) => {
        const duration = (entry as { duration: number }).duration
        return duration > max ? duration : max
      }, 0)
      if (worst > 0) {
        trackEvent('core_web_vital', {
          metric_name: 'INP',
          metric_value: Math.round(worst),
          page_path: window.location.pathname,
        })
      }
    })
    inpObserver.observe({ type: 'event', buffered: true })
  } catch { /* not supported */ }
}
