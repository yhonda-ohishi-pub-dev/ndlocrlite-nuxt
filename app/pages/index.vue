<template>
  <UContainer>
    <div class="py-8">
      <div class="flex items-center justify-between mb-4">
        <h1 class="text-2xl font-bold">NDLOCR Lite</h1>
        <UButton size="xs" variant="ghost" @click="toggleLanguage">
          {{ lang === 'ja' ? 'EN' : 'JA' }}
        </UButton>
      </div>
      <p class="text-gray-500 mb-8">
        {{ t('app.description') }}
      </p>

      <UAlert
        v-if="!sharedArrayBufferAvailable"
        color="error"
        title="SharedArrayBuffer が利用できません"
        description="COOP/COEP ヘッダーが正しく設定されていない可能性があります。"
        class="mb-4"
      />

      <ClientOnly>
        <!-- 設定情報 -->
        <UCard class="mb-4">
          <template #header>
            <h2 class="font-semibold">{{ t('settings.title') }}</h2>
          </template>
          <dl class="space-y-2 text-sm">
            <div>
              <dt class="text-gray-500">Model Base URL</dt>
              <dd class="font-mono">{{ config.public.modelBaseUrl || '(未設定)' }}</dd>
            </div>
            <div>
              <dt class="text-gray-500">Worker Status</dt>
              <dd>{{ isReady ? '✓ Ready' : jobState.message || 'Initializing...' }}</dd>
            </div>
            <div v-if="jobState.modelProgress">
              <dt class="text-gray-500">Model Loading</dt>
              <dd class="font-mono text-xs">
                Layout: {{ Math.round((jobState.modelProgress.layout ?? 0) * 100) }}%
                / Rec30: {{ Math.round((jobState.modelProgress.rec30 ?? 0) * 100) }}%
                / Rec50: {{ Math.round((jobState.modelProgress.rec50 ?? 0) * 100) }}%
                / Rec100: {{ Math.round((jobState.modelProgress.rec100 ?? 0) * 100) }}%
              </dd>
            </div>
          </dl>
        </UCard>

        <!-- ファイル選択 -->
        <UCard class="mb-4">
          <template #header>
            <h2 class="font-semibold">{{ t('upload.title') }}</h2>
          </template>
          <div class="space-y-4">
            <input
              type="file"
              accept="image/*,.pdf"
              multiple
              :disabled="isProcessing"
              @change="onFileChange"
            >
            <div v-if="fileLoadingState" class="text-sm text-gray-500">
              {{ fileLoadingState.fileName }}
              <span v-if="fileLoadingState.currentPage">
                ({{ fileLoadingState.currentPage }}/{{ fileLoadingState.totalPages }})
              </span>
            </div>
            <div v-if="isLoadingFiles" class="text-sm text-gray-500">
              ファイル読み込み中...
            </div>
          </div>
        </UCard>

        <!-- 読み込み済み画像一覧 -->
        <UCard v-if="processedImages.length > 0" class="mb-4">
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="font-semibold">
                {{ t('upload.selectedFiles', { count: processedImages.length }) }}
              </h2>
              <UButton
                :disabled="!isReady || isProcessing"
                @click="startOCR"
              >
                {{ t('ocr.startButton') }}
              </UButton>
            </div>
          </template>
          <div class="flex gap-2 flex-wrap">
            <img
              v-for="(img, i) in processedImages"
              :key="i"
              :src="img.thumbnailDataUrl"
              :alt="img.fileName"
              class="h-20 border rounded"
            >
          </div>
        </UCard>

        <!-- OCR 進捗 -->
        <UCard v-if="isProcessing" class="mb-4">
          <template #header>
            <h2 class="font-semibold">{{ t('progress.processing') }}</h2>
          </template>
          <div class="space-y-2 text-sm">
            <div>{{ jobState.currentFile }} ({{ jobState.currentFileIndex }}/{{ jobState.totalFiles }})</div>
            <div>{{ jobState.stage }}: {{ jobState.message }}</div>
            <UProgress :value="Math.round(jobState.stageProgress * 100)" />
          </div>
        </UCard>

        <!-- OCR 結果 -->
        <UCard v-if="sessionResults.length > 0" class="mb-4">
          <template #header>
            <h2 class="font-semibold">{{ t('results.title') }} ({{ sessionResults.length }})</h2>
          </template>
          <div class="space-y-4">
            <div v-for="(result, i) in sessionResults" :key="result.id">
              <h3 class="font-medium text-sm mb-1">{{ result.fileName }} ({{ result.processingTimeMs }}ms)</h3>
              <pre class="text-xs bg-gray-50 dark:bg-gray-800 p-3 rounded overflow-auto max-h-60 whitespace-pre-wrap">{{ result.fullText }}</pre>
            </div>
          </div>
        </UCard>

        <!-- 履歴 -->
        <UCard v-if="runs.length > 0" class="mb-4">
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="font-semibold">{{ t('history.title') }} ({{ runs.length }})</h2>
              <UButton size="xs" variant="ghost" color="error" @click="clearResults">
                {{ t('history.clearAll') }}
              </UButton>
            </div>
          </template>
          <ul class="text-sm space-y-1">
            <li v-for="run in runs" :key="run.id">
              {{ new Date(run.createdAt).toLocaleString() }} — {{ run.files.length }} files
            </li>
          </ul>
        </UCard>
      </ClientOnly>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
import type { OCRResult } from '~/types/ocr'
import type { DBRunEntry, DBRunFile } from '~/types/db'

const config = useRuntimeConfig()

const sharedArrayBufferAvailable = ref(false)
onMounted(() => {
  sharedArrayBufferAvailable.value = typeof SharedArrayBuffer !== 'undefined'
})

// Composables
const { lang, t, toggleLanguage } = useI18n()
const { processedImages, isLoading: isLoadingFiles, processFiles, clearImages, fileLoadingState } = useFileProcessor()
const { isReady, jobState, processImage, resetState } = useOCRWorker()
const { runs, saveRun, clearResults } = useResultCache()

// ローカル状態
const sessionResults = ref<OCRResult[]>([])
const isProcessing = ref(false)

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files?.length) return
  const files = Array.from(input.files)
  await processFiles(files)
}

async function startOCR() {
  if (!isReady.value || processedImages.value.length === 0) return

  isProcessing.value = true
  sessionResults.value = []
  const results: OCRResult[] = []

  try {
    for (let i = 0; i < processedImages.value.length; i++) {
      const result = await processImage(processedImages.value[i]!, i, processedImages.value.length)
      results.push(result)
      sessionResults.value = [...results]
    }

    // IndexedDB に保存
    const runEntry: DBRunEntry = {
      id: `run-${Date.now()}`,
      files: results.map((r): DBRunFile => ({
        fileName: r.fileName,
        imageDataUrl: r.imageDataUrl,
        textBlocks: r.textBlocks,
        fullText: r.fullText,
        processingTimeMs: r.processingTimeMs,
      })),
      createdAt: Date.now(),
    }
    await saveRun(runEntry)
  } catch (err) {
    console.error('OCR failed:', err)
  } finally {
    isProcessing.value = false
    resetState()
  }
}
</script>
