import { useEffect, useRef } from 'react'

const HIDE_MS = 700

export default function InkScroll({ className = '', children, scrollerRef }) {
  const frameRef = useRef(null)
  const localRef = useRef(null)

  useEffect(() => {
    const frame = frameRef.current
    const el = localRef.current
    if (!frame || !el) return

    const yBar = frame.querySelector('.ink-bar.y')
    const xBar = frame.querySelector('.ink-bar.x')
    const yThumb = yBar.querySelector('.ink-thumb')
    const xThumb = xBar.querySelector('.ink-thumb')
    let timer = 0
    let dragging = false
    let touch = null

    function layout() {
      const yOver = el.scrollHeight > el.clientHeight + 1
      const xOver = el.scrollWidth > el.clientWidth + 1
      yBar.classList.toggle('on', yOver)
      xBar.classList.toggle('on', xOver)
      if (yOver) {
        const track = yBar.clientHeight
        const thumbH = Math.max(32, track * (el.clientHeight / el.scrollHeight))
        const max = el.scrollHeight - el.clientHeight
        const travel = Math.max(0, track - thumbH)
        yThumb.style.height = `${thumbH}px`
        yThumb.style.transform = `translateY(${max ? (el.scrollTop / max) * travel : 0}px)`
      }
      if (xOver) {
        const track = xBar.clientWidth
        const thumbW = Math.max(32, track * (el.clientWidth / el.scrollWidth))
        const max = el.scrollWidth - el.clientWidth
        const travel = Math.max(0, track - thumbW)
        xThumb.style.width = `${thumbW}px`
        xThumb.style.transform = `translateX(${max ? (el.scrollLeft / max) * travel : 0}px)`
      }
    }

    function poke(axes) {
      layout()
      let shown = false
      if (axes.y && yBar.classList.contains('on')) {
        yBar.classList.add('show')
        shown = true
      }
      if (axes.x && xBar.classList.contains('on')) {
        xBar.classList.add('show')
        shown = true
      }
      if (!shown) return
      clearTimeout(timer)
      if (!dragging) {
        timer = window.setTimeout(() => {
          yBar.classList.remove('show')
          xBar.classList.remove('show')
        }, HIDE_MS)
      }
    }

    function onWheel(event) {
      const absX = Math.abs(event.deltaX)
      const absY = Math.abs(event.deltaY)
      if (event.shiftKey && absY > 0) poke({ x: true, y: false })
      else if (absX > absY) poke({ x: true, y: false })
      else poke({ x: false, y: true })
    }

    function onTouchStart(event) {
      const point = event.touches[0]
      if (!point) return
      touch = { x: point.clientX, y: point.clientY }
    }

    function onTouchMove(event) {
      const point = event.touches[0]
      if (!point || !touch) return
      const dx = point.clientX - touch.x
      const dy = point.clientY - touch.y
      touch = { x: point.clientX, y: point.clientY }
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return
      if (Math.abs(dx) > Math.abs(dy)) poke({ x: true, y: false })
      else poke({ x: false, y: true })
    }

    function onKey(event) {
      if (!frame.contains(event.target)) return
      if (event.target.closest('input, textarea, select')) return
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageUp' || event.key === 'PageDown') {
        poke({ x: false, y: true })
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        poke({ x: true, y: false })
      } else if (event.key === 'Home' || event.key === 'End') {
        poke({ x: true, y: true })
      }
    }

    function dragThumb(thumb, axis, event) {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()
      dragging = true
      poke(axis === 'y' ? { x: false, y: true } : { x: true, y: false })
      const start = axis === 'y' ? event.clientY : event.clientX
      const startScroll = axis === 'y' ? el.scrollTop : el.scrollLeft
      const bar = axis === 'y' ? yBar : xBar
      const track = axis === 'y' ? bar.clientHeight : bar.clientWidth
      const thumbSize = axis === 'y' ? thumb.offsetHeight : thumb.offsetWidth
      const max = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
      const travel = Math.max(1, track - thumbSize)
      function move(ev) {
        const delta = (axis === 'y' ? ev.clientY : ev.clientX) - start
        if (axis === 'y') el.scrollTop = startScroll + (delta / travel) * max
        else el.scrollLeft = startScroll + (delta / travel) * max
      }
      function up() {
        dragging = false
        poke(axis === 'y' ? { x: false, y: true } : { x: true, y: false })
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    }

    function jump(axis, event) {
      const bar = axis === 'y' ? yBar : xBar
      if (event.target !== bar) return
      const rect = bar.getBoundingClientRect()
      const ratio = axis === 'y' ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width
      const max = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth
      if (axis === 'y') el.scrollTop = ratio * max
      else el.scrollLeft = ratio * max
      poke(axis === 'y' ? { x: false, y: true } : { x: true, y: false })
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    el.addEventListener('scroll', layout, { passive: true })
    el.addEventListener('wheel', onWheel, { passive: true })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    yThumb.addEventListener('pointerdown', (event) => dragThumb(yThumb, 'y', event))
    xThumb.addEventListener('pointerdown', (event) => dragThumb(xThumb, 'x', event))
    yBar.addEventListener('pointerdown', (event) => jump('y', event))
    xBar.addEventListener('pointerdown', (event) => jump('x', event))
    document.addEventListener('keydown', onKey)

    return () => {
      clearTimeout(timer)
      observer.disconnect()
      el.removeEventListener('scroll', layout)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className={`ink-frame ${className}`} ref={frameRef}>
      <div
        className="ink-scroll"
        ref={(node) => {
          localRef.current = node
          if (scrollerRef) scrollerRef.current = node
        }}
      >
        {children}
      </div>
      <div className="ink-bar y" aria-hidden="true"><div className="ink-thumb" /></div>
      <div className="ink-bar x" aria-hidden="true"><div className="ink-thumb" /></div>
    </div>
  )
}
