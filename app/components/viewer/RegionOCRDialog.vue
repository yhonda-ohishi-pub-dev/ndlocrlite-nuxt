<template>
  <UModal :open="true" :dismissible="true" @update:open="val => { if (!val) $emit('close') }">
    <template #header>
      <span class="font-semibold">{{ t('results.regionTitle') }}</span>
    </template>

    <template #body>
      <div class="flex justify-center bg-gray-50 dark:bg-gray-800 rounded-md p-3 mb-4">
        <img :src="cropDataUrl" alt="selected region" class="max-h-[200px] max-w-full object-contain rounded">
      </div>

      <div v-if="isProcessing" class="flex items-center gap-3 text-gray-500 dark:text-gray-400 py-2">
        <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-primary shrink-0" />
        <span>{{ t('results.recognizing') }}</span>
      </div>
      <textarea
        v-else-if="result && result.fullText"
        readonly
        :value="result.fullText"
        class="w-full min-h-[100px] resize-y p-2 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm leading-relaxed font-[inherit]"
      />
      <p v-else class="text-gray-500 dark:text-gray-400 py-2">
        {{ t('results.noTextFound') }}
      </p>
    </template>

    <template #footer>
      <div class="flex items-center justify-between w-full">
        <label class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 cursor-pointer select-none">
          <input v-model="ignoreNewlines" type="checkbox" class="cursor-pointer">
          {{ t('results.ignoreNewlines') }}
        </label>
        <UButton color="primary" :disabled="isProcessing || !result?.fullText" @click="handleCopy">
          {{ copied ? t('results.copied') : t('results.copy') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { TextBlock } from '~/types/ocr'

const props = defineProps<{
  cropDataUrl: string
  isProcessing: boolean
  result: { textBlocks: TextBlock[]; fullText: string } | null
}>()

defineEmits<{
  close: []
}>()

const { t } = useI18n()
const copied = ref(false)
const ignoreNewlines = ref(false)

async function handleCopy() {
  if (!props.result?.fullText) return
  const text = ignoreNewlines.value ? props.result.fullText.replace(/\n/g, '') : props.result.fullText
  await navigator.clipboard.writeText(text)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}
</script>
