<template>
  <header class="sticky top-0 z-100 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm px-4 py-3 flex items-center justify-between">
    <button class="flex items-center gap-2 bg-transparent border-none cursor-pointer rounded-md hover:opacity-75 transition-opacity" @click="$emit('logoClick')">
      <h1 class="text-xl font-bold text-blue-600 dark:text-blue-400">NDLOCR-Lite Web</h1>
      <span class="text-sm text-gray-500 dark:text-gray-400">{{ t('app.subtitle') }}</span>
    </button>
    <div class="flex items-center gap-2">
      <UButton v-if="canStartOCR" color="primary" @click="$emit('startOCR')">
        {{ t('page.startRecognition') }}
      </UButton>
      <UButton variant="ghost" size="lg" :title="t('history.title')" @click="$emit('openHistory')">
        📋
      </UButton>
      <UButton variant="ghost" size="lg" :title="t('settings.title')" @click="$emit('openSettings')">
        ⚙️
      </UButton>
      <UButton variant="outline" size="sm" @click="toggleLanguage">
        {{ t('language.switchTo') }}
      </UButton>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  canStartOCR?: boolean
}>()

defineEmits<{
  openHistory: []
  openSettings: []
  logoClick: []
  startOCR: []
}>()

const { t, toggleLanguage } = useI18n()
</script>
