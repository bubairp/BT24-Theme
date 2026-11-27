/**
 * Scrollspy: highlights the link for the section in view.
 *   <nav class="toc" x-data="scrollspy({ root: '#log' })" aria-label="On this page">
 *     <a href="#overview" x-bind="link">Overview</a> …
 *   </nav>
 * root     selector of a scrolling container (default: the page)
 * offset   IntersectionObserver rootMargin; the band where a section counts as "current"
 */
export default ({ root = null, offset = '-15% 0px -70% 0px' } = {}) => ({
  active: '',
  io: null,

  init() {
    const links = [...this.$el.querySelectorAll('a[href^="#"]')]
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean)
    this.active = targets[0]?.id ?? ''
    this.io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (this.active = e.target.id)),
      { root: root ? document.querySelector(root) : null, rootMargin: offset },
    )
    targets.forEach((t) => this.io.observe(t))
    // The last section is often too short to reach the band: at the very bottom, mark it.
    const scroller = root ? document.querySelector(root) : window
    this.onScroll = () => {
      const el = root ? scroller : document.documentElement
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2 && targets.length) this.active = targets.at(-1).id
    }
    scroller.addEventListener('scroll', this.onScroll, { passive: true })
    this.scroller = scroller
  },

  destroy() {
    this.io?.disconnect()
    this.scroller?.removeEventListener('scroll', this.onScroll)
  },

  link: {
    ':aria-current'() {
      return this.$el.hash.slice(1) === this.active ? 'true' : null
    },
  },
})
