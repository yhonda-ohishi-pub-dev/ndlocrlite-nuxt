<template>
  <UModal :open="true" :dismissible="true" @update:open="val => { if (!val) $emit('close') }">
    <template #header>
      <span class="font-semibold">{{ t('history.title') }}</span>
    </template>

    <template #body>
      <div v-if="runs.length === 0" class="text-gray-500 dark:text-gray-400 text-center py-8">
        {{ t('history.empty') }}
      </div>
      <ul v-else class="flex flex-col gap-2">
        <li
          v-for="run in runs"
          :key="run.id"
          class="flex gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-md cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          @click="$emit('select', run)"
        >
          <img
            v-if="run.files[0]"
            :src="run.files[0].imageDataUrl"
            :alt="run.files[0].fileName"
            class="w-12 h-15 object-cover rounded shrink-0"
          >
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="text-sm font-medium truncate">
              {{ run.files.length === 1
                ? run.files[0]?.fileName
                : lang === 'ja'
                  ? `${run.files[0]?.fileName} 他${run.files.length - 1}件`
                  : `${run.files[0]?.fileName} +${run.files.length - 1} more`
              }}
            </span>
            <span class="text-xs text-gray-500 dark:text-gray-400">{{ formatDate(run.createdAt) }}</span>
            <span class="text-xs text-gray-500 dark:text-gray-400 truncate">
              {{ previewText(run) }}
            </span>
          </div>
        </li>
      </ul>
    </template>

    <template #footer>
      <UButton
        :color="confirmClear ? 'error' : 'neutral'"
        :variant="confirmClear ? 'solid' : 'outline'"
        :disabled="runs.length === 0"
        @click="handleClear"
      >
        {{ confirmClear ? t('history.confirmDelete') : t('history.clearCache') }}
      </UButton>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { DBRunEntry } from '~/types/db'

defineProps<{
  runs: DBRunEntry[]
}>()

const emit = defineEmits<{
  select: [run: DBRunEntry]
  clear: []
  close: []
}>()

const { lang, t } = useI18n()
const confirmClear = ref(false)

function handleClear() {
  if (confirmClear.value) {
    emit('clear')
    confirmClear.value = false
  } else {
    confirmClear.value = true
    setTimeout(() => { confirmClear.value = false }, 3000)
  }
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleString(lang.value === 'ja' ? 'ja-JP' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function previewText(run: DBRunEntry) {
  const text = run.files.map(f => f.fullText).join(' ').slice(0, 60)
  return text ? text + '...' : t('history.noText')
}
</script>
