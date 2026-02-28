/**
 * pdfjs-dist を使用したPDF → ImageData 変換
 */

import type { ProcessedImage } from '~/types/ocr'
import { makeThumbnailDataUrl } from '~/utils/imageLoader'

// postinstall で public/workers/ にコピー済みの静的パスを使用
const WORKER_SRC = '/workers/pdf.worker.min.mjs'

let pdfjsLib: typeof import('pdfjs-dist') | null = null

async function getPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import('pdfjs-dist')
    pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_SRC
  }
  return pdfjsLib
}

function canvasToImageData(canvas: HTMLCanvasElement): Promise<ImageData> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const cx = c.getContext('2d')!
      cx.drawImage(img, 0, 0)
      resolve(cx.getImageData(0, 0, c.width, c.height))
    }
    img.src = canvas.toDataURL('image/png')
  })
}

export async function pdfToProcessedImages(
  file: File,
  scale = 2.0,
  onProgress?: (current: number, total: number) => void
): Promise<ProcessedImage[]> {
  const pdfjs = await getPdfJs()
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
  const totalPages = pdf.numPages

  const images: ProcessedImage[] = []

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    if (onProgress) onProgress(pageNum, totalPages)

    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvas, viewport }).promise

    // pdfjs の描画完了を待つ（render promise 後も内部的に非同期フラッシュが残る場合がある）
    await new Promise(resolve => setTimeout(resolve, 0))

    // canvas → Image round-trip で確実な ImageData を取得
    const imageData = await canvasToImageData(canvas)

    // 診断ログ: ImageData のサイズとピクセルサンプリング
    const cx = Math.floor(imageData.width / 2)
    const cy = Math.floor(imageData.height / 2)
    const centerOffset = (cy * imageData.width + cx) * 4
    const sample = imageData.data.slice(centerOffset, centerOffset + 16) // 中央4ピクセル
    const allZero = imageData.data.every(v => v === 0)
    console.log(`[pdfLoader] page=${pageNum} canvas=${canvas.width}x${canvas.height} imageData=${imageData.width}x${imageData.height} len=${imageData.data.length} allZero=${allZero} centerRGBA=[${Array.from(sample).join(',')}]`)

    const thumbnailDataUrl = makeThumbnailDataUrl(imageData)

    images.push({
      fileName: file.name,
      pageIndex: pageNum,
      imageData,
      thumbnailDataUrl,
    })
  }

  return images
}
