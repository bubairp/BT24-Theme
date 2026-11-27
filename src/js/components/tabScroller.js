/**
 * Tab scroller: a row of tabs that slides sideways (Swiper, free mode) when it doesn't fit, with ‹ › buttons that
 * appear only when there is more to see. Drag, swipe or use the buttons; picking a tab brings it fully into view.
 *   <div class="tab-scroller" x-data="tabScroller">
 *     <button type="button" class="tab-scroller-btn is-prev" x-ref="prev" aria-label="Show earlier tabs">‹</button>
 *     <div class="swiper" x-ref="swiper"><div class="swiper-wrapper" role="tablist">
 *       <button type="button" class="swiper-slide" role="tab" @click="…; show($el)">…</button> …
 *     </div></div>
 *     <button type="button" class="tab-scroller-btn is-next" x-ref="next" aria-label="Show more tabs">›</button>
 *   </div>
 * Swiper and its modules load on demand (src/js/vendor/swiper.js). The tabs keep their own roles and keyboard focus;
 * focusing a tab with Tab also scrolls it into view.
 */
export default () => ({
  swiper: null,

  async init() {
    const M = await import('../vendor/swiper.js')
    this.swiper = new M.Swiper(this.$refs.swiper, {
      modules: [M.FreeMode, M.Navigation],
      slidesPerView: 'auto',
      spaceBetween: 0,
      freeMode: { enabled: true, momentumRatio: 0.5 },
      watchOverflow: true,
      resistanceRatio: 0.6,
      grabCursor: true,
      navigation: { prevEl: this.$refs.prev, nextEl: this.$refs.next, disabledClass: 'is-off', lockClass: 'is-locked' },
      a11y: { enabled: false },
    })
    // keyboard users: a focused tab scrolls into view
    this.$refs.swiper.addEventListener('focusin', (e) => {
      const slide = e.target.closest('.swiper-slide')
      if (slide) this.show(slide)
    })
    // bring the selected tab into view on start
    this.$nextTick(() => {
      const on = this.$refs.swiper.querySelector('[aria-selected="true"]')
      if (on) this.show(on, 0)
    })
  },

  /** Slide so the given tab is fully visible. */
  show(el, speed = 250) {
    const s = this.swiper
    if (!s || s.isLocked) return
    const i = s.slides.indexOf(el)
    if (i < 0) return
    const box = this.$refs.swiper.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (r.left < box.left || r.right > box.right) s.slideTo(Math.max(0, i - (r.left < box.left ? 0 : 1)), speed)
  },

  destroy() {
    this.swiper?.destroy(true, true)
  },
})
