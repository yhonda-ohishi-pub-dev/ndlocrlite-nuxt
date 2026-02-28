<template>
  <div class="flex flex-col min-h-screen">
    <LayoutAppHeader
      :can-start-o-c-r="hasPendingImages"
      @logo-click="handleClear"
      @open-history="showHistory = true"
      @open-settings="showSettings = true"
      @start-o-c-r="isReadyToProcess = true"
    />

    <ClientOnly>
      <UAlert
        v-if="!sharedArrayBufferAvailable"
        color="error"
        title="SharedArrayBuffer が利用できません"
        description="COOP/COEP ヘッダーが正しく設定されていない可能性があります。"
        class="mx-4 mt-4"
      />

      <main class="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6">
        <!-- Model loading spinner -->
        <section v-if="!isReady && !hasPendingImages && !hasResults && !isWorking" class="flex flex-col items-center justify-center gap-4 py-16">
          <UIcon name="i-lucide-loader-circle" class="size-10 animate-spin text-primary" />
          <p class="text-sm text-gray-500 dark:text-gray-400">
            {{ t('progress.initializingModel') }}
          </p>
          <!-- Inline model download progress -->
          <div v-if="jobState.status !== 'idle'" class="w-full max-w-md">
            <!-- Overall stage progress bar -->
            <div class="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
              <div
                class="h-full bg-primary rounded-full transition-all duration-300"
                :style="{ width: `${Math.round(jobState.stageProgress * 100)}%` }"
              />
            </div>
            <div class="text-sm text-gray-500 dark:text-gray-400 mb-3 min-h-[1.2em]">
              {{ jobState.message }}
            </div>
          </div>
          <div v-if="jobState.stage === 'loading_models' && jobState.modelProgress" class="w-full max-w-md">
            <div class="text-sm font-semibold mb-3">{{ t('progress.downloading') }}...</div>
            <div class="flex flex-col gap-2">
              <div v-for="[key, labelKey] in [['layout', 'progress.modelLayout'], ['rec30', 'progress.modelRec30'], ['rec50', 'progress.modelRec50'], ['rec100', 'progress.modelRec100']] as const" :key="key" class="flex flex-col gap-1">
                <div class="text-xs text-gray-500 dark:text-gray-400">{{ t(labelKey) }}</div>
                <div class="flex items-center gap-2">
                  <div class="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      class="h-full bg-primary rounded-full transition-all duration-300"
                      :style="{ width: `${Math.round((jobState.modelProgress?.[key] ?? 0) * 100)}%` }"
                    />
                  </div>
                  <span class="text-xs text-gray-500 dark:text-gray-400 min-w-[3ch] text-right">
                    {{ Math.round((jobState.modelProgress?.[key] ?? 0) * 100) }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          <p v-if="jobState.status === 'idle'" class="text-sm text-gray-500 dark:text-gray-400 max-w-md text-center p-3 bg-amber-50 dark:bg-amber-900/30 rounded-md border-l-3 border-amber-500">
            {{ t('progress.firstRunNote') }}
          </p>
        </section>

        <!-- Upload state -->
        <section v-if="isReady && !hasResults && !isWorking && !hasPendingImages" class="flex flex-col items-center gap-4 py-8">
          <UploadFileDropZone :disabled="isWorking" @files-selected="handleFilesSelected" />
          <div class="flex gap-3">
            <UploadDirectoryPicker :disabled="isWorking" @files-selected="handleFilesSelected" />
            <UButton variant="outline" :disabled="isWorking" @click="handlePasteFromClipboard">
              {{ t('upload.pasteFromClipboard') }}
            </UButton>
            <UButton variant="outline" :disabled="isWorking" @click="handleSampleLoad">
              {{ t('upload.trySample') }}
            </UButton>
          </div>
        </section>

        <!-- Pending state: files loaded, not yet processing -->
        <section v-if="hasPendingImages" class="grid gap-4 items-start" :class="processedImages.length > 1 ? 'grid-cols-1 md:grid-cols-[160px_1fr]' : 'grid-cols-1'">
          <!-- Sidebar -->
          <div v-if="processedImages.length > 1" class="sidebar">
            <button
              v-for="(img, i) in processedImages"
              :key="i"
              :class="['sidebar-item', { active: i === pendingImageIndex }]"
              :title="imageLabel(img)"
              @click="pendingImageIndex = i"
            >
              <img :src="img.thumbnailDataUrl" :alt="img.fileName">
              <span class="sidebar-label">{{ imageLabel(img) }}</span>
            </button>
          </div>

          <div class="flex flex-col gap-4 min-w-0">
            <!-- Page nav -->
            <div v-if="processedImages.length > 1" class="flex items-center gap-2">
              <UButton variant="outline" size="sm" :disabled="pendingImageIndex === 0" :title="t('viewer.previousFile')" @click="pendingImageIndex--">
                ←
              </UButton>
              <select v-model.number="pendingImageIndex" class="flex-1 min-w-0 text-sm p-1.5 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 cursor-pointer">
                <option v-for="(img, i) in processedImages" :key="i" :value="i">
                  {{ i + 1 }} / {{ processedImages.length }} {{ imageLabel(img) }}
                </option>
              </select>
              <UButton variant="outline" size="sm" :disabled="pendingImageIndex === processedImages.length - 1" :title="t('viewer.nextFile')" @click="pendingImageIndex++">
                →
              </UButton>
            </div>

            <div>
              <ViewerImageViewer
                :image-data-url="pendingDataUrls[pendingImageIndex] ?? ''"
                :text-blocks="[]"
                :selected-block="null"
                @region-select="({ blocks, bbox }) => handleRegionOCR(blocks, bbox, pendingDataUrls[pendingImageIndex] ?? '')"
              />
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400 text-center">
                {{ t('viewer.regionSelectHint') }}
              </p>
            </div>
          </div>
        </section>

        <!-- File loading state -->
        <div v-if="isLoadingFiles" class="py-8">
          <div v-if="fileLoadingState" class="flex items-center gap-3 max-w-2xl mx-auto mb-6">
            <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-primary shrink-0" />
            <span class="text-sm text-gray-500 dark:text-gray-400 break-all">
              <template v-if="fileLoadingState.currentPage != null && fileLoadingState.totalPages != null">
                {{ lang === 'ja'
                  ? `${fileLoadingState.fileName} をレンダリング中... (${fileLoadingState.currentPage} / ${fileLoadingState.totalPages} ページ)`
                  : `Rendering ${fileLoadingState.fileName}... (page ${fileLoadingState.currentPage} / ${fileLoadingState.totalPages})`
                }}
              </template>
              <template v-else>
                {{ lang === 'ja' ? `${fileLoadingState.fileName} を読み込み中...` : `Loading ${fileLoadingState.fileName}...` }}
              </template>
            </span>
          </div>
        </div>

        <!-- Results state -->
        <section
          v-if="(hasResults || isProcessing) && processedImages.length > 0"
          class="grid gap-4 items-start"
          :class="processedImages.length > 1 ? 'grid-cols-1 md:grid-cols-[160px_1fr]' : 'grid-cols-1'"
        >
          <!-- Sidebar -->
          <div v-if="processedImages.length > 1" class="sidebar">
            <button
              v-for="(img, i) in processedImages"
              :key="i"
              :class="[
                'sidebar-item',
                { active: sessionResults[i] && i === selectedResultIndex },
                { 'sidebar-pending': !sessionResults[i] },
              ]"
              :disabled="!sessionResults[i]"
              :title="imageLabel(img)"
              @click="selectResult(i)"
            >
              <div class="relative w-full flex justify-center">
                <img :src="sessionResults[i]?.imageDataUrl ?? img.thumbnailDataUrl" :alt="img.fileName">
                <div v-if="!sessionResults[i] && isProcessing && i === sessionResults.length" class="absolute inset-0 flex items-center justify-center bg-white/60 rounded-[3px]">
                  <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-primary" />
                </div>
              </div>
              <span class="sidebar-label">{{ imageLabel(img) }}</span>
            </button>
          </div>

          <div class="flex flex-col gap-4 min-w-0">
            <!-- Inline progress bar -->
            <div v-if="isProcessing && jobState.status !== 'idle'" class="max-w-2xl mx-auto w-full">
              <div v-if="jobState.totalFiles > 1" class="text-sm text-gray-500 dark:text-gray-400 mb-2">
                {{ t('progress.fileCount', { current: String(jobState.currentFileIndex), total: String(jobState.totalFiles) }) }}
              </div>
              <div class="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-300 bg-primary"
                  :style="{ width: `${Math.min(100, jobState.totalFiles > 0 ? ((jobState.currentFileIndex - 1 + jobState.stageProgress) / jobState.totalFiles) * 100 : jobState.stageProgress * 100)}%` }"
                />
              </div>
              <div class="text-sm text-gray-500 dark:text-gray-400 mt-2 min-h-[1.2em]">
                {{ jobState.message }}
              </div>
            </div>

            <!-- Page nav -->
            <div class="flex items-center gap-2">
              <UButton variant="outline" size="sm" :disabled="selectedResultIndex === 0" :title="t('viewer.previousFile')" @click="selectResult(selectedResultIndex - 1)">
                ←
              </UButton>
              <select
                :value="selectedResultIndex"
                class="flex-1 min-w-0 text-sm p-1.5 border border-gray-200 dark:border-gray-700 rounded-md bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 cursor-pointer"
                @change="selectResult(Number(($event.target as HTMLSelectElement).value))"
              >
                <option v-for="(img, i) in processedImages" :key="i" :value="i" :disabled="i >= sessionResults.length">
                  {{ i + 1 }} / {{ processedImages.length }} {{ imageLabel(img) }}
                </option>
              </select>
              <UButton variant="outline" size="sm" :disabled="selectedResultIndex >= sessionResults.length - 1" :title="t('viewer.nextFile')" @click="selectResult(selectedResultIndex + 1)">
                →
              </UButton>
            </div>

            <div class="grid gap-4 items-start" :class="currentResult ? 'grid-cols-1 lg:grid-cols-[1fr_400px]' : 'grid-cols-1'">
              <div class="min-w-0">
                <ViewerImageViewer
                  v-if="currentResult"
                  :image-data-url="currentResult.imageDataUrl"
                  :text-blocks="currentResult.textBlocks"
                  :selected-block="selectedBlock"
                  @block-select="selectedBlock = $event"
                  @region-select="({ blocks, bbox }) => currentResult ? handleRegionOCR(blocks, bbox, currentResult.imageDataUrl) : undefined"
                />
                <p class="mt-1 text-xs text-gray-500 dark:text-gray-400 text-center">
                  {{ t('viewer.regionSelectHint') }}
                </p>
              </div>
              <div class="min-w-0">
                <ResultsResultPanel :result="currentResult" :selected-block="selectedBlock" />
                <ResultsResultActions :results="sessionResults" :current-result="currentResult" />
              </div>
            </div>

            <div class="text-center mt-2">
              <UButton color="primary" @click="handleClear">
                {{ t('page.processNewFiles') }}
              </UButton>
            </div>
          </div>
        </section>
      </main>
    </ClientOnly>

    <LayoutAppFooter />

    <!-- Modals -->
    <ClientOnly>
      <ResultsHistoryPanel
        v-if="showHistory"
        :runs="historyRuns"
        @select="handleHistorySelect"
        @clear="clearResults"
        @close="showHistory = false"
      />
      <SettingsSettingsModal
        v-if="showSettings"
        @close="showSettings = false"
      />
      <ViewerRegionOCRDialog
        v-if="regionOCRDialog"
        :crop-data-url="regionOCRDialog.cropDataUrl"
        :is-processing="regionOCRDialog.isProcessing"
        :result="regionOCRDialog.result"
        @close="regionOCRDialog = null"
      />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import type { OCRResult, TextBlock, BoundingBox } from '~/types/ocr'
import type { DBRunEntry, DBRunFile } from '~/types/db'
import { imageDataToDataUrl } from '~/utils/imageLoader'

// Composables
const { lang, t } = useI18n()
const { processedImages, isLoading: isLoadingFiles, processFiles, clearImages, fileLoadingState } = useFileProcessor()
const { isReady, jobState, processImage, processRegion, resetState } = useOCRWorker()
const { runs: historyRuns, saveRun, clearResults } = useResultCache()

// Local state
const sessionResults = ref<OCRResult[]>([])
const selectedResultIndex = ref(0)
const selectedBlock = ref<TextBlock | null>(null)
const showHistory = ref(false)
const showSettings = ref(false)
const isProcessing = ref(false)
const isReadyToProcess = ref(false)
const pendingImageIndex = ref(0)
const sharedArrayBufferAvailable = ref(false)
const regionOCRDialog = ref<{
  cropDataUrl: string
  isProcessing: boolean
  result: { textBlocks: TextBlock[]; fullText: string } | null
} | null>(null)

// Computed
const pendingDataUrls = computed(() =>
  processedImages.value.map(img => imageDataToDataUrl(img.imageData)),
)
const currentResult = computed(() => sessionResults.value[selectedResultIndex.value] ?? null)
const isModelLoading = computed(() => jobState.value.status === 'loading_model')
const isWorking = computed(() => isLoadingFiles.value || isProcessing.value)
const hasResults = computed(() => sessionResults.value.length > 0)
const hasPendingImages = computed(() =>
  processedImages.value.length > 0 && !isWorking.value && !hasResults.value,
)

// Reset pending index when images change
watch(processedImages, () => { pendingImageIndex.value = 0 })

// Trigger OCR when ready
watch(isReadyToProcess, async (val) => {
  if (!val || processedImages.value.length === 0 || isProcessing.value) return

  isProcessing.value = true
  sessionResults.value = []
  selectedResultIndex.value = 0
  resetState()

  const runId = `run-${Date.now()}`
  const runCreatedAt = Date.now()
  const results: OCRResult[] = []

  for (let i = 0; i < processedImages.value.length; i++) {
    const image = processedImages.value[i]!
    try {
      const result = await processImage(image, i, processedImages.value.length)
      results.push(result)
      sessionResults.value = [...results]
      selectedResultIndex.value = results.length - 1
    } catch (err) {
      console.error(`OCR failed for ${image.fileName}:`, err)
    }
  }

  if (results.length > 0) {
    const runEntry: DBRunEntry = {
      id: runId,
      files: results.map((r): DBRunFile => ({
        fileName: r.fileName,
        imageDataUrl: r.imageDataUrl,
        textBlocks: r.textBlocks,
        fullText: r.fullText,
        processingTimeMs: r.processingTimeMs,
      })),
      createdAt: runCreatedAt,
    }
    await saveRun(runEntry)
  }

  isProcessing.value = false
  isReadyToProcess.value = false
})

onMounted(() => {
  sharedArrayBufferAvailable.value = typeof SharedArrayBuffer !== 'undefined'
  document.addEventListener('paste', handleGlobalPaste)
})

onBeforeUnmount(() => {
  document.removeEventListener('paste', handleGlobalPaste)
})

// Handlers
async function handleFilesSelected(files: File[]) {
  await processFiles(files)
}

function handleGlobalPaste(e: ClipboardEvent) {
  if (sessionResults.value.length > 0 || isLoadingFiles.value || isProcessing.value) return
  const items = e.clipboardData?.items
  if (!items) return
  const files: File[] = []
  for (const item of Array.from(items)) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  if (files.length > 0) handleFilesSelected(files)
}

async function handleSampleLoad() {
  const res = await fetch('/kumonoito.png')
  const blob = await res.blob()
  const file = new File([blob], 'kumonoito.png', { type: 'image/png' })
  await processFiles([file])
}

async function handlePasteFromClipboard() {
  try {
    const items = await navigator.clipboard.read()
    const files: File[] = []
    for (const item of items) {
      for (const type of item.types) {
        if (type.startsWith('image/')) {
          const blob = await item.getType(type)
          const ext = type.split('/')[1] || 'png'
          files.push(new File([blob], `clipboard.${ext}`, { type }))
        }
      }
    }
    if (files.length > 0) await processFiles(files)
  } catch {
    // permission denied or no image — ignore
  }
}

function handleClear() {
  clearImages()
  sessionResults.value = []
  selectedResultIndex.value = 0
  selectedBlock.value = null
  resetState()
  isProcessing.value = false
  isReadyToProcess.value = false
  pendingImageIndex.value = 0
}

function selectResult(index: number) {
  if (sessionResults.value[index]) {
    selectedResultIndex.value = index
    selectedBlock.value = null
  }
}

async function handleRegionOCR(blocks: TextBlock[], bbox: BoundingBox, srcDataUrl: string) {
  if (blocks.length > 0) selectedBlock.value = blocks[0]!
  const { previewDataUrl, imageData } = await cropRegion(srcDataUrl, bbox)
  regionOCRDialog.value = { cropDataUrl: previewDataUrl, isProcessing: true, result: null }
  try {
    const result = await processRegion(imageData)
    if (regionOCRDialog.value) {
      regionOCRDialog.value = { ...regionOCRDialog.value, isProcessing: false, result }
    }
  } catch {
    if (regionOCRDialog.value) {
      regionOCRDialog.value = { ...regionOCRDialog.value, isProcessing: false, result: { textBlocks: [], fullText: '' } }
    }
  }
}

function handleHistorySelect(run: DBRunEntry) {
  const restoredResults: OCRResult[] = run.files.map((file, i) => ({
    id: `${run.id}-${i}`,
    fileName: file.fileName,
    imageDataUrl: file.imageDataUrl,
    textBlocks: file.textBlocks,
    fullText: file.fullText,
    processingTimeMs: file.processingTimeMs,
    createdAt: run.createdAt,
  }))
  sessionResults.value = restoredResults
  selectedResultIndex.value = 0
  selectedBlock.value = null
  showHistory.value = false
}

function cropRegion(srcDataUrl: string, bbox: BoundingBox) {
  return new Promise<{ previewDataUrl: string; imageData: ImageData }>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const w = Math.max(1, Math.round(bbox.width))
      const h = Math.max(1, Math.round(bbox.height))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, bbox.x, bbox.y, bbox.width, bbox.height, 0, 0, w, h)
      resolve({
        previewDataUrl: canvas.toDataURL('image/jpeg', 0.9),
        imageData: ctx.getImageData(0, 0, w, h),
      })
    }
    img.src = srcDataUrl
  })
}

function imageLabel(img: { fileName: string; pageIndex?: number }) {
  return img.pageIndex ? `${img.fileName} (p.${img.pageIndex})` : img.fileName
}
</script>

<style scoped>
.sidebar {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 0.375rem;
  overflow-y: auto;
  max-height: calc(100vh - 100px);
  position: sticky;
  top: 68px;
}

:root.dark .sidebar {
  background: #111827;
  border-color: #374151;
}

@media (max-width: 768px) {
  .sidebar {
    position: static;
    display: flex;
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    max-height: none;
  }
  .sidebar-item {
    flex-shrink: 0;
    width: 80px !important;
    border-bottom: none !important;
    border-right: 1px solid #e5e7eb;
  }
  .sidebar-item:last-child {
    border-right: none !important;
  }
  .sidebar-item img {
    height: 60px !important;
  }
}

.sidebar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 0.5rem;
  background: none;
  border: none;
  border-bottom: 1px solid #e5e7eb;
  border-radius: 0;
  cursor: pointer;
  transition: background 0.1s;
  gap: 0.3rem;
}

:root.dark .sidebar-item {
  border-bottom-color: #374151;
}

.sidebar-item:last-child {
  border-bottom: none;
}

.sidebar-item:hover {
  background: #f9fafb;
}

:root.dark .sidebar-item:hover {
  background: #1f2937;
}

.sidebar-item.active {
  background: #e3f2fd;
}

:root.dark .sidebar-item.active {
  background: #1e3a5f;
}

.sidebar-item img {
  width: 100%;
  max-width: 120px;
  height: 90px;
  object-fit: contain;
  border-radius: 3px;
}

.sidebar-label {
  font-size: 0.65rem;
  color: #6b7280;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
  text-align: center;
}

.sidebar-item.active .sidebar-label {
  color: #2563eb;
}

.sidebar-pending {
  opacity: 0.45;
  cursor: default;
}

.sidebar-pending:hover {
  background: transparent !important;
}
</style>
