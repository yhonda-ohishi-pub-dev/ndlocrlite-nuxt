<template>
  <div v-if="!result" class="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md p-8 text-center text-gray-500 dark:text-gray-400">
    <p>{{ t('results.noResult') }}</p>
  </div>
  <div v-else class="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md overflow-hidden">
    <div class="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <span class="text-sm font-medium truncate max-w-[200px]">{{ result.fileName }}</span>
      <span class="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
        {{ result.textBlocks.length }} {{ lang === 'ja' ? '領域' : 'regions' }}
        · {{ (result.processingTimeMs / 1000).toFixed(1) }}s
      </span>
    </div>
    <div class="p-4 max-h-[60vh] overflow-y-auto">
      <p v-if="result.textBlocks.length === 0" class="text-gray-500 dark:text-gray-400 italic">
        {{ t('results.noTextDetected') }}
      </p>
      <div v-else-if="selectedBlock">
        <div class="text-xs text-gray-500 dark:text-gray-400 mb-1">{{ t('results.selectedRegion') }}</div>
        <div class="text-lg font-medium p-2 bg-amber-50 dark:bg-amber-900/30 rounded-md mb-3">
          {{ selectedBlock.text || '(空)' }}
        </div>
        <hr class="my-3 border-gray-200 dark:border-gray-700">
        <div class="text-sm leading-relaxed whitespace-pre-wrap break-all">{{ result.fullText }}</div>
      </div>
      <pre v-else class="text-sm leading-relaxed whitespace-pre-wrap break-all">{{ result.fullText }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { OCRResult, TextBlock } from '~/types/ocr'

defineProps<{
  result: OCRResult | null
  selectedBlock: TextBlock | null
}>()

const { lang, t } = useI18n()
</script>
