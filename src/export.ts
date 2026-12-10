import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'

/** Turns the receipt into a PNG image. */
export async function makeImage(node: HTMLElement): Promise<Blob> {
  const dataUrl = await toPng(node, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true })
  return (await fetch(dataUrl)).blob()
}

/** Puts the receipt image on an A4 PDF page (extra pages if it is very long). */
export async function makePdf(node: HTMLElement): Promise<Blob> {
  const dataUrl = await toPng(node, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true })
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = 210
  const pageH = 297
  const imgH = (node.offsetHeight / node.offsetWidth) * pageW
  let y = 0
  pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, imgH)
  while (imgH - y > pageH) {
    y += pageH
    pdf.addPage()
    pdf.addImage(dataUrl, 'PNG', 0, -y, pageW, imgH)
  }
  return pdf.output('blob')
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * Phone: opens the share menu with the file attached (choose WhatsApp).
 * Computer: downloads the file and opens WhatsApp with the message, so you can attach it.
 */
export async function share(blob: Blob, name: string, text: string, whatsappNumber: string | null) {
  const file = new File([blob], name, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text })
      return
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return
    }
  }
  download(blob, name)
  window.open(`https://wa.me/${whatsappNumber ?? ''}?text=${encodeURIComponent(text)}`, '_blank')
}
