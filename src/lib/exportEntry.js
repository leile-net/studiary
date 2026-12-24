import { domToCanvas, waitUntilLoad } from 'modern-screenshot'
import { pagesForSpread, sortAsc, spreadIndexFor } from './format.js'

export const PAGE_WIDTH = 527
export const PAGE_HEIGHT = 460

export function edgeForSession(sessions, sessionId) {
  const ascending = sortAsc(sessions)
  const index = ascending.findIndex((session) => session.id === sessionId)
  if (index < 0) return 'right'
  const pages = pagesForSpread(ascending, spreadIndexFor(ascending.length, index))
  return pages.left?.id === sessionId ? 'left' : 'right'
}

export function exportFilename(session, format) {
  return `studiary-${session.session_date}.${format}`
}

export async function captureEntryPage(sheet) {
  if (!sheet) throw new Error('Could not find the entry preview.')
  await document.fonts.ready
  await waitUntilLoad(sheet)
  const page = await waitForPage(sheet)
  const width = Math.max(PAGE_WIDTH, Math.ceil(page.scrollWidth), Math.ceil(page.offsetWidth))
  const height = Math.max(PAGE_HEIGHT, Math.ceil(page.scrollHeight), Math.ceil(page.offsetHeight))
  return domToCanvas(page, {
    scale: 2,
    width,
    height,
    backgroundColor: '#fbebd0',
  })
}

async function waitForPage(sheet) {
  for (let i = 0; i < 30; i += 1) {
    const page = sheet.querySelector('.page')
    if (page && page.offsetWidth > 40 && page.offsetHeight > 40) return page
    await frames(1)
  }
  throw new Error('The entry preview is not ready yet.')
}

export async function downloadEntry(canvas, session, format) {
  const name = exportFilename(session, format)
  if (format === 'png') {
    const blob = await canvasBlob(canvas, 'image/png')
    saveBlob(blob, name)
    return
  }
  const jpeg = await canvasBytes(canvas, 'image/jpeg', 0.92)
  const pdf = jpegPdf(jpeg, canvas.width, canvas.height)
  saveBlob(new Blob([pdf], { type: 'application/pdf' }), name)
}

function frames(count) {
  return new Promise((resolve) => {
    function next(left) {
      if (left <= 0) resolve()
      else requestAnimationFrame(() => next(left - 1))
    }
    next(count)
  })
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Could not make the export file.'))
    }, type, quality)
  })
}

async function canvasBytes(canvas, type, quality) {
  const blob = await canvasBlob(canvas, type, quality)
  return new Uint8Array(await blob.arrayBuffer())
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function jpegPdf(jpeg, width, height) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = [0]
  let offset = 0

  function add(part) {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part
    chunks.push(bytes)
    offset += bytes.length
  }

  function obj(n, body, stream) {
    offsets[n] = offset
    add(`${n} 0 obj\n${body}\n`)
    if (stream) {
      add('stream\n')
      add(stream)
      add('\nendstream\n')
    }
    add('endobj\n')
  }

  add('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>`)
  const content = `q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`
  obj(4, `<< /Length ${content.length} >>`, encoder.encode(content))
  offsets[5] = offset
  add(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`)
  add(jpeg)
  add('\nendstream\nendobj\n')

  const xref = offset
  add('xref\n0 6\n0000000000 65535 f \n')
  for (let i = 1; i <= 5; i += 1) {
    add(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`)

  const out = new Uint8Array(offset)
  let cursor = 0
  for (const chunk of chunks) {
    out.set(chunk, cursor)
    cursor += chunk.length
  }
  return out
}
