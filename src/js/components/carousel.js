/**
 * Carousel / slider, powered by Swiper (https://swiperjs.com).
 * Swiper and only the modules a carousel needs are loaded on demand.
 *
 *   {{#> components/carousel label="Announcements" perView=1 loop=true}}
 *     <div class="swiper-slide">…</div>
 *   {{/components/carousel}}
 *
 * Config
 *   perView      slides visible (1)            breakpoints  { 640: { slidesPerView: 2 }, … }
 *   gap          px between slides (16)        loop         wrap around
 *   centered     centre the active slide       effect       'fade' (cross-fade, one slide)
 *   autoplay     ms per slide; pauses on hover and focus; a Pause button is always shown;
 *                off when the user prefers reduced motion (WCAG 2.2.2)
 *   pagination   'bullets' (default) | 'fraction' | 'progressbar'
 *   freeMode     momentum scrolling, no snapping     scrollbar  draggable scrollbar
 *   thumbs       true → syncs with the thumbnail strip at x-ref="thumbs"
 * Keyboard: arrow keys when the carousel is in view; Swiper's a11y module labels slides
 * ("2 of 5") and the controls.
 */
export default (cfg = {}) => ({
  swiper: null,
  playing: false,
  index: 0,

  async init() {
    const M = await import('../vendor/swiper.js')
    const { Swiper } = M
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const modules = [M.A11y, M.Keyboard, M.Navigation, M.Pagination]
    if (cfg.autoplay) modules.push(M.Autoplay)
    if (cfg.effect === 'fade') modules.push(M.EffectFade)
    if (cfg.scrollbar) modules.push(M.Scrollbar)
    if (cfg.freeMode) modules.push(M.FreeMode)

    let thumbs
    if (cfg.thumbs && this.$refs.thumbs) {
      modules.push(M.Thumbs)
      thumbs = new Swiper(this.$refs.thumbs, {
        modules: [M.FreeMode, M.A11y],
        spaceBetween: 8,
        slidesPerView: 2.4,
        freeMode: true,
        watchSlidesProgress: true,
        breakpoints: { 640: { slidesPerView: 4 }, 1024: { slidesPerView: 5 } },
      })
    }

    this.swiper = new Swiper(this.$refs.swiper, {
      modules,
      speed: reduce ? 0 : 450,
      spaceBetween: cfg.gap ?? 16,
      slidesPerView: cfg.perView ?? 1,
      breakpoints: cfg.breakpoints,
      loop: !!cfg.loop,
      centeredSlides: !!cfg.centered,
      grabCursor: true,
      watchOverflow: true,
      ...(cfg.effect === 'fade' && { effect: 'fade', fadeEffect: { crossFade: true } }),
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: {
        enabled: true,
        prevSlideMessage: 'Previous slide',
        nextSlideMessage: 'Next slide',
        firstSlideMessage: 'This is the first slide',
        lastSlideMessage: 'This is the last slide',
        paginationBulletMessage: 'Go to slide {{index}}',
        slideLabelMessage: '{{index}} of {{slidesLength}}',
      },
      navigation: this.$refs.next ? { nextEl: this.$refs.next, prevEl: this.$refs.prev } : false,
      pagination: this.$refs.pagination ? { el: this.$refs.pagination, clickable: true, type: cfg.pagination ?? 'bullets' } : false,
      scrollbar: cfg.scrollbar && this.$refs.scrollbar ? { el: this.$refs.scrollbar, draggable: true } : false,
      freeMode: cfg.freeMode ? { enabled: true, sticky: false } : false,
      autoplay: cfg.autoplay && !reduce ? { delay: cfg.autoplay, pauseOnMouseEnter: true, disableOnInteraction: false } : false,
      thumbs: thumbs ? { swiper: thumbs } : undefined,
      on: {
        slideChange: (s) => (this.index = s.realIndex),
        autoplayStart: () => (this.playing = true),
        autoplayStop: () => (this.playing = false),
      },
    })
    this.playing = !!this.swiper.autoplay?.running

    // Pause while keyboard focus is inside, so people can read and operate a slide.
    if (cfg.autoplay) {
      this.$root.addEventListener('focusin', () => this.swiper.autoplay?.running && this.swiper.autoplay.pause())
      this.$root.addEventListener('focusout', () => this.playing && this.swiper.autoplay?.resume())
    }
  },

  toggleAutoplay() {
    const ap = this.swiper?.autoplay
    if (!ap) return
    if (ap.running) {
      ap.stop()
    } else {
      // Autoplay was disabled for reduced motion: start it only on an explicit request.
      if (!this.swiper.params.autoplay) this.swiper.params.autoplay = { delay: cfg.autoplay ?? 5000, disableOnInteraction: false }
      ap.start()
    }
  },

  destroy() {
    this.swiper?.destroy(true, true)
  },
})
