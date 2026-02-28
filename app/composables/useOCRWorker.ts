import type { OCRJobState, OCRResult, ProcessedImage, TextBlock, TextRegion } from '~/types/ocr'
import type { WorkerInMessage, WorkerOutMessage } from '~/types/worker'
import type { RecWorkerInMessage, RecWorkerOutMessage } from '~/types/recognition-worker'
import { imageDataToDataUrl } from '~/utils/imageLoader'
import { ReadingOrderProcessor } from '~/workers/reading-order'

const initialJobState: OCRJobState = {
  status: 'idle',
  currentFile: '',
  currentFileIndex: 0,
  totalFiles: 0,
  stageProgress: 0,
  stage: '',
  message: '',
}

export function useOCRWorker() {
  const isReady = ref(false)
  const jobState = ref<OCRJobState>({ ...initialJobState })

  // Worker 参照（リアクティブ不要）
  let ocrWorker: Worker | null = null
  let recWorkers: Worker[] = []
  let readingOrderProcessor: ReadingOrderProcessor | null = null

  // --- 初期化 ---
  onMounted(() => {
    const config = useRuntimeConfig()
    const modelBaseUrl = config.public.modelBaseUrl as string
    const nRecWorkers = Math.min(Math.max(navigator.hardwareConcurrency ?? 4, 2), 8)

    readingOrderProcessor = new ReadingOrderProcessor()

    // OCR Worker 生成
    const worker = new Worker(
      new URL('../workers/ocr.worker.ts', import.meta.url),
      { type: 'module' },
    )
    ocrWorker = worker

    // N 本の認識 Worker 生成
    recWorkers = Array.from({ length: nRecWorkers }, () =>
      new Worker(
        new URL('../workers/recognition.worker.ts', import.meta.url),
        { type: 'module' },
      ),
    )

    // Ready 追跡
    let ocrWorkerReady = false
    let recReadyCount = 0

    const checkBothReady = () => {
      if (ocrWorkerReady && recReadyCount >= nRecWorkers) {
        isReady.value = true
        jobState.value = { ...initialJobState }
      }
    }

    // OCR Worker: CONFIG → INITIALIZE
    worker.postMessage({ type: 'CONFIG', modelBaseUrl } satisfies WorkerInMessage)
    worker.postMessage({ type: 'INITIALIZE' } satisfies WorkerInMessage)

    worker.onmessage = (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data
      if (msg.type === 'OCR_PROGRESS') {
        if (msg.stage === 'initialized') {
          ocrWorkerReady = true
          checkBothReady()
        } else {
          jobState.value = {
            ...jobState.value,
            status: 'loading_model',
            stageProgress: msg.progress,
            stage: msg.stage,
            message: msg.message,
            modelProgress: msg.modelProgress,
          }
        }
      }
    }

    // 認識 Worker: REC_CONFIG → REC_INIT
    recWorkers.forEach((w) => {
      w.postMessage({ type: 'REC_CONFIG', modelBaseUrl } satisfies RecWorkerInMessage)

      w.onmessage = (e: MessageEvent<RecWorkerOutMessage>) => {
        if (e.data.type === 'REC_READY') {
          recReadyCount++
          w.onmessage = null
          checkBothReady()
        }
      }

      w.postMessage({ type: 'REC_INIT' } satisfies RecWorkerInMessage)
    })
  })

  // --- クリーンアップ ---
  onBeforeUnmount(() => {
    if (ocrWorker) {
      ocrWorker.postMessage({ type: 'TERMINATE' } satisfies WorkerInMessage)
      ocrWorker.terminate()
      ocrWorker = null
    }
    recWorkers.forEach((w) => {
      w.postMessage({ type: 'REC_TERMINATE' } satisfies RecWorkerInMessage)
      w.terminate()
    })
    recWorkers = []
    readingOrderProcessor = null
  })

  // --- processImage: バッチ OCR（LAYOUT_DETECT → 並列認識 → 読み順） ---
  function processImage(image: ProcessedImage, fileIndex: number, totalFiles: number): Promise<OCRResult> {
    return new Promise((resolve, reject) => {
      if (!ocrWorker) {
        reject(new Error('Worker not initialized'))
        return
      }

      const id = `${Date.now()}-${fileIndex}`
      const imageDataUrl = imageDataToDataUrl(image.imageData)

      jobState.value = {
        status: 'processing',
        currentFile: image.fileName,
        currentFileIndex: fileIndex + 1,
        totalFiles,
        stageProgress: 0,
        stage: 'starting',
        message: '',
      }

      const handler = (event: MessageEvent<WorkerOutMessage>) => {
        const msg = event.data
        if (msg.id !== undefined && msg.id !== id) return

        if (msg.type === 'OCR_PROGRESS') {
          jobState.value = {
            ...jobState.value,
            stageProgress: msg.progress,
            stage: msg.stage,
            message: msg.message,
            status: 'processing',
            modelProgress: msg.modelProgress,
          }
        } else if (msg.type === 'LAYOUT_DONE') {
          ocrWorker?.removeEventListener('message', handler)
          runRecognition(id, imageDataUrl, image, msg.textRegions, msg.croppedImages, msg.startTime, resolve, reject)
        } else if (msg.type === 'OCR_ERROR') {
          ocrWorker?.removeEventListener('message', handler)
          jobState.value = {
            ...jobState.value,
            status: 'error',
            errorMessage: msg.error,
          }
          reject(new Error(msg.error))
        }
      }

      ocrWorker.addEventListener('message', handler)
      // structured clone（参照を手放さない）
      ocrWorker.postMessage({
        type: 'LAYOUT_DETECT',
        id,
        imageData: image.imageData,
        startTime: Date.now(),
      } satisfies WorkerInMessage)
    })
  }

  // --- LAYOUT_DONE 後の認識フェーズを N 本の認識 Worker に並列委譲 ---
  function runRecognition(
    id: string,
    imageDataUrl: string,
    image: ProcessedImage,
    textRegions: TextRegion[],
    croppedImages: ImageData[],
    startTime: number,
    resolve: (result: OCRResult) => void,
    reject: (error: Error) => void,
  ) {
    if (textRegions.length === 0) {
      const result: OCRResult = {
        id,
        fileName: image.pageIndex ? `${image.fileName} (p.${image.pageIndex})` : image.fileName,
        imageDataUrl,
        textBlocks: [],
        fullText: '',
        processingTimeMs: Date.now() - startTime,
        createdAt: Date.now(),
      }
      jobState.value = { ...jobState.value, status: 'done', stageProgress: 1 }
      resolve(result)
      return
    }

    const activeWorkers = Math.min(recWorkers.length, textRegions.length)
    jobState.value = {
      ...jobState.value,
      stageProgress: 0.4,
      stage: 'text_recognition',
      message: `Recognizing text in ${textRegions.length} regions (${activeWorkers} threads)...`,
    }

    // ラウンドロビン分配
    const N = recWorkers.length
    type Job = { id: number; croppedImageData: ImageData; charCountCategory?: number }
    const chunks: Job[][] = Array.from({ length: N }, () => [])
    textRegions.forEach((region, i) => {
      chunks[i % N]!.push({ id: i, croppedImageData: croppedImages[i]!, charCountCategory: region.charCountCategory })
    })

    const dispatch = (worker: Worker, jobs: Job[]): Promise<Array<{ id: number; text: string; confidence: number }>> =>
      new Promise((res, rej) => {
        if (jobs.length === 0) { res([]); return }
        worker.onmessage = (e: MessageEvent<RecWorkerOutMessage>) => {
          if (e.data.type === 'REC_COMPLETE') {
            worker.onmessage = null
            res(e.data.results)
          } else if (e.data.type === 'REC_ERROR') {
            worker.onmessage = null
            rej(new Error(e.data.error))
          }
        }
        const transferables = jobs.map(j => j.croppedImageData.data.buffer)
        worker.postMessage({ type: 'REC_PROCESS', jobs } satisfies RecWorkerInMessage, transferables)
      })

    Promise.all(recWorkers.map((w, i) => dispatch(w, chunks[i]!)))
      .then((chunkResults) => {
        const allResults = chunkResults.flat()
        const resultMap = new Map(allResults.map(r => [r.id, r]))

        const recognitionResults: TextBlock[] = textRegions.map((region, i) => ({
          ...region,
          text: resultMap.get(i)?.text ?? '',
          readingOrder: i + 1,
        }))

        jobState.value = {
          ...jobState.value,
          stageProgress: 0.8,
          stage: 'reading_order',
          message: 'Processing reading order...',
        }

        const orderedResults = readingOrderProcessor!.process(recognitionResults)
        const txt = orderedResults.filter(b => b.text).map(b => b.text).join('\n')

        const result: OCRResult = {
          id,
          fileName: image.pageIndex ? `${image.fileName} (p.${image.pageIndex})` : image.fileName,
          imageDataUrl,
          textBlocks: orderedResults,
          fullText: txt,
          processingTimeMs: Date.now() - startTime,
          createdAt: Date.now(),
        }

        jobState.value = { ...jobState.value, status: 'done', stageProgress: 1 }
        resolve(result)
      })
      .catch((err: Error) => {
        jobState.value = {
          ...jobState.value,
          status: 'error',
          errorMessage: err.message,
        }
        reject(err)
      })
  }

  // --- processRegion: 領域 OCR（OCR_PROCESS → 逐次認識） ---
  function processRegion(imageData: ImageData): Promise<{ textBlocks: TextBlock[]; fullText: string }> {
    return new Promise((resolve, reject) => {
      if (!ocrWorker) {
        reject(new Error('Worker not initialized'))
        return
      }

      const id = `region-${Date.now()}`

      const handler = (event: MessageEvent<WorkerOutMessage>) => {
        const msg = event.data
        if (msg.id !== id) return

        if (msg.type === 'OCR_COMPLETE') {
          ocrWorker?.removeEventListener('message', handler)
          resolve({ textBlocks: msg.textBlocks, fullText: msg.txt })
        } else if (msg.type === 'OCR_ERROR') {
          ocrWorker?.removeEventListener('message', handler)
          reject(new Error(msg.error))
        }
      }

      ocrWorker.addEventListener('message', handler)
      ocrWorker.postMessage(
        { type: 'OCR_PROCESS', id, imageData, startTime: Date.now() } satisfies WorkerInMessage,
        [imageData.data.buffer],
      )
    })
  }

  function resetState() {
    jobState.value = { ...initialJobState }
  }

  return { isReady, jobState, processImage, processRegion, resetState }
}
