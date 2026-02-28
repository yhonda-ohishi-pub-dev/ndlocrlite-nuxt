import type { ProcessedImage } from '~/types/ocr'
import { fileToProcessedImage } from '~/utils/imageLoader'
import { pdfToProcessedImages } from '~/utils/pdfLoader'

export interface FileLoadingState {
  fileName: string
  currentPage: number | null
  totalPages: number | null
}

export function useFileProcessor() {
  const processedImages = shallowRef<ProcessedImage[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const fileLoadingState = ref<FileLoadingState | null>(null)

  async function processFiles(files: File[]) {
    isLoading.value = true
    error.value = null

    const images: ProcessedImage[] = []

    try {
      for (const file of files) {
        if (file.type === 'application/pdf') {
          fileLoadingState.value = { fileName: file.name, currentPage: null, totalPages: null }
          const pages = await pdfToProcessedImages(file, 2.0, (current, total) => {
            fileLoadingState.value = { fileName: file.name, currentPage: current, totalPages: total }
          })
          images.push(...pages)
        } else if (file.type.startsWith('image/')) {
          fileLoadingState.value = { fileName: file.name, currentPage: null, totalPages: null }
          const img = await fileToProcessedImage(file)
          images.push(img)
        }
      }
      processedImages.value = images
    } catch (err) {
      error.value = (err as Error).message
    } finally {
      isLoading.value = false
      fileLoadingState.value = null
    }
  }

  function clearImages() {
    processedImages.value = []
    error.value = null
  }

  return { processedImages, isLoading, error, processFiles, clearImages, fileLoadingState }
}
