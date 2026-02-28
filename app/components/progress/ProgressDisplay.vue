<template>
  <div v-if="jobState.status !== 'idle'" class="max-w-2xl mx-auto">
    <!-- Model download mode -->
    <template v-if="isDownloading">
      <div class="text-sm font-semibold mb-4">{{ t('progress.downloading') }}...</div>
      <div class="flex flex-col gap-3">
        <div v-for="[key, labelKey] in modelKeys" :key="key" class="flex flex-col gap-1">
          <div class="text-sm text-gray-500 dark:text-gray-400">{{ t(labelKey) }}</div>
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
    </template>

    <!-- OCR processing mode -->
    <template v-else>
      <div v-if="jobState.totalFiles > 1" class="text-sm text-gray-500 dark:text-gray-400 mb-2">
        {{ t('progress.fileCount', { current: String(jobState.currentFileIndex), total: String(jobState.totalFiles) }) }}
      </div>
      <div class="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-300"
          :class="isError ? 'bg-red-500' : isDone ? 'bg-green-500' : 'bg-primary'"
          :style="{ width: `${Math.min(100, overallProgress)}%` }"
        />
      </div>
      <div class="text-sm text-gray-500 dark:text-gray-400 mt-2 min-h-[1.2em]">
        {{ isError ? jobState.errorMessage : jobState.message }}
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { OCRJobState, ModelProgress } from '~/types/ocr'

const props = defineProps<{
  jobState: OCRJobState
}>()

const { t } = useI18n()

const modelKeys: [keyof ModelProgress, string][] = [
  ['layout', 'progress.modelLayout'],
  ['rec30', 'progress.modelRec30'],
  ['rec50', 'progress.modelRec50'],
  ['rec100', 'progress.modelRec100'],
]

const isDownloading = computed(() =>
  props.jobState.stage === 'loading_models' && props.jobState.modelProgress != null,
)
const isError = computed(() => props.jobState.status === 'error')
const isDone = computed(() => props.jobState.status === 'done')

const overallProgress = computed(() => {
  const { totalFiles, currentFileIndex, stageProgress } = props.jobState
  return totalFiles > 0
    ? ((currentFileIndex - 1 + stageProgress) / totalFiles) * 100
    : stageProgress * 100
})
</script>
