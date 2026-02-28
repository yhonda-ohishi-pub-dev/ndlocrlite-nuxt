<template>
  <div class="flex flex-col gap-2 px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-t-0 rounded-b-md">
    <label class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 cursor-pointer select-none">
      <input v-model="includeFileName" type="checkbox" class="cursor-pointer">
      {{ t('results.includeFileName') }}
    </label>
    <label class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 cursor-pointer select-none">
      <input v-model="ignoreNewlines" type="checkbox" class="cursor-pointer">
      {{ t('results.ignoreNewlines') }}
    </label>
    <div class="flex gap-2 flex-wrap">
      <UButton color="primary" :disabled="!currentResult" @click="handleCopy">
        {{ copied ? t('results.copied') : t('results.copy') }}
      </UButton>
      <UButton variant="outline" :disabled="!currentResult" @click="handleDownload">
        {{ t('results.download') }}
      </UButton>
      <UButton v-if="results.length > 1" variant="outline" @click="handleDownloadAll">
        {{ t('results.downloadAll') }}
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { OCRResult } from '~/types/ocr'
import { downloadText, copyToClipboard } from '~/utils/textExport'

const props = defineProps<{
  results: OCRResult[]
  currentResult: OCRResult | null
}>()

const { t } = useI18n()
const copied = ref(false)
const includeFileName = ref(false)
const ignoreNewlines = ref(false)

function applyOptions(text: string) {
  return ignoreNewlines.value ? text.replace(/\n/g, '') : text
}

function buildText(result: OCRResult) {
  return applyOptions(includeFileName.value ? `=== ${result.fileName} ===\n${result.fullText}` : result.fullText)
}

async function handleCopy() {
  const text = props.currentResult ? buildText(props.currentResult) : ''
  try {
    await copyToClipboard(text)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // silently fail
  }
}

function handleDownload() {
  if (!props.currentResult) return
  downloadText(buildText(props.currentResult), props.currentResult.fileName)
}

function handleDownloadAll() {
  if (props.results.length === 0) return
  const allText = props.results.map(r => buildText(r)).join('\n\n')
  downloadText(allText, 'ocr_results')
}
</script>
