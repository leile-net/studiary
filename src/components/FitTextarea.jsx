import { useLayoutEffect, useRef } from 'react'

function revealTail(el) {
  if (document.activeElement !== el) return
  if ((el.selectionStart ?? 0) !== el.value.length) return
  const rect = el.getBoundingClientRect()
  const scroll = el.closest('.page-scroll, .detail-scroll')
  if (scroll) {
    const box = scroll.getBoundingClientRect()
    if (rect.bottom > box.bottom - 8) scroll.scrollTop += rect.bottom - box.bottom + 16
    return
  }
  if (rect.bottom > window.innerHeight - 12) {
    window.scrollBy({ top: rect.bottom - window.innerHeight + 24 })
  }
}

function fit(el) {
  const width = el.clientWidth
  if (!width) return
  el.style.width = `${width}px`
  el.style.height = 'auto'
  const border = el.offsetHeight - el.clientHeight
  let next = el.scrollHeight + border
  el.style.height = `${next}px`
  if (el.scrollHeight > el.clientHeight) next += el.scrollHeight - el.clientHeight
  el.style.height = `${next}px`
  el.style.width = ''
}

export default function FitTextarea({ value, onChange, fitSignal, ...rest }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    fit(el)
    revealTail(el)
    const observer = new ResizeObserver(() => {
      if (el.scrollHeight > el.clientHeight + 1) {
        fit(el)
        revealTail(el)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [value, fitSignal])

  return <textarea {...rest} ref={ref} rows={1} value={value} onChange={onChange} />
}
