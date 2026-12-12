/**
 * The share card. One canvas, drawn by hand, no libraries: paper, ink, the
 * snail, the time, the heat number.
 */

const PAPER = '#f2ede3'
const INK = '#17140f'
const VERMILION = '#c8452b'

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number): void {
  let cursor = x
  for (const ch of text) {
    ctx.fillText(ch, cursor, y)
    cursor += ctx.measureText(ch).width + gap
  }
}

function snail(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, shell: string): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  // foot
  ctx.fillStyle = '#8a7a63'
  ctx.beginPath()
  ctx.ellipse(0, 26, 62, 15, 0, 0, Math.PI * 2)
  ctx.fill()
  // head
  ctx.beginPath()
  ctx.ellipse(52, 14, 20, 14, -0.5, 0, Math.PI * 2)
  ctx.fill()
  // stalks
  ctx.strokeStyle = '#8a7a63'
  ctx.lineWidth = 3.4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(58, 4)
  ctx.lineTo(64, -26)
  ctx.moveTo(48, 6)
  ctx.lineTo(40, -20)
  ctx.stroke()
  ctx.fillStyle = '#8a7a63'
  ctx.beginPath()
  ctx.arc(64, -27, 5, 0, Math.PI * 2)
  ctx.arc(40, -21, 4, 0, Math.PI * 2)
  ctx.fill()
  // shell
  ctx.fillStyle = shell
  ctx.beginPath()
  ctx.arc(-8, -6, 40, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(23,20,15,0.28)'
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.strokeStyle = 'rgba(242,237,227,0.92)'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  for (let i = 0; i <= 90; i++) {
    const u = i / 90
    const a = u * Math.PI * 2 * 2.15 - Math.PI / 2
    const r = u * 30
    const px = -8 + Math.cos(a) * r
    const py = -6 + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.stroke()
  ctx.restore()
}

const SHELL_COLOURS: Record<string, string> = {
  vermilion: VERMILION,
  ink: INK,
  muted: '#6b6357',
}

export async function drawShareCard({
  name,
  time,
  heatNumber,
  lane,
  serial,
  shell,
}: {
  name: string
  time: string
  heatNumber: number
  lane: number
  serial: string
  shell: string
}): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')

  try {
    await document.fonts?.ready
  } catch {
    /* fonts are a nicety */
  }

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, 1200, 630)

  // A little tooth, so the card reads as stock and not as a screenshot.
  ctx.fillStyle = 'rgba(23,20,15,0.05)'
  for (let i = 0; i < 900; i++) {
    const x = (i * 733) % 1200
    const y = (i * 271) % 630
    ctx.fillRect(x, y, 1, 1)
  }

  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(64, 82)
  ctx.lineTo(1136, 82)
  ctx.stroke()

  ctx.fillStyle = INK
  ctx.font = '600 22px "Inter Variable", Inter, system-ui, sans-serif'
  spaced(ctx, 'THE SLOW LEAGUE', 64, 62, 5)

  ctx.fillStyle = 'rgba(23,20,15,0.62)'
  ctx.font = '500 20px "Inter Variable", Inter, system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(`HEAT ${String(heatNumber).padStart(4, '0')} · LANE ${String(lane).padStart(2, '0')}`, 1136, 62)
  ctx.textAlign = 'left'

  // Headline
  ctx.fillStyle = INK
  ctx.font = '600 104px "Fraunces Variable", Fraunces, Georgia, serif'
  const words = name.split(' ')
  let line = ''
  let y = 216
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > 760 && line) {
      ctx.fillText(line, 64, y)
      y += 110
      line = word
    } else {
      line = next
    }
  }
  ctx.fillText(line, 64, y)

  // Time
  ctx.fillStyle = VERMILION
  ctx.fillRect(64, 300, 96, 6)
  ctx.fillStyle = INK
  ctx.font = '600 150px "Fraunces Variable", Fraunces, Georgia, serif'
  ctx.fillText(time, 62, 444)

  ctx.fillStyle = 'rgba(23,20,15,0.62)'
  ctx.font = '500 22px "Inter Variable", Inter, system-ui, sans-serif'
  spaced(ctx, 'ONE HUNDRED CENTIMETRES · GARDEN WALL, ENGLAND', 66, 492, 2.2)

  ctx.fillStyle = 'rgba(23,20,15,0.45)'
  ctx.font = '500 20px "Inter Variable", Inter, system-ui, sans-serif'
  ctx.fillText(serial, 66, 556)

  ctx.strokeStyle = 'rgba(23,20,15,0.18)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(64, 576)
  ctx.lineTo(1136, 576)
  ctx.stroke()

  snail(ctx, 950, 400, 1.9, SHELL_COLOURS[shell] ?? VERMILION)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no blob'))), 'image/png')
  })
}

/** Download the card, or hand it to the share sheet when the browser has one. */
export async function shareOrDownload(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' })
  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
  }
  if (nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], title, text: title })
      return 'shared'
    } catch {
      /* the visitor changed their mind: fall through to a download */
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}
