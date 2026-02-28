<template>
  <UModal :open="true" :dismissible="true" @update:open="val => { if (!val) $emit('close') }">
    <template #header>
      <span class="font-semibold">{{ t('settings.title') }}</span>
    </template>

    <template #body>
      <section>
        <h3 class="text-sm font-medium mb-2">{{ t('settings.modelCache') }}</h3>
        <p class="text-sm text-gray-500 dark:text-gray-400 mb-3 leading-relaxed">
          {{ t('settings.clearModelCacheDescription') }}
        </p>
        <UButton variant="outline" :disabled="clearing" @click="handleClearModels">
          {{ cleared
            ? `✓ ${t('settings.clearDone')}`
            : clearing
              ? t('settings.clearing')
              : t('settings.clearModelCache')
          }}
        </UButton>
      </section>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { clearModels } from '~/utils/db'

defineEmits<{
  close: []
}>()

const { t } = useI18n()
const clearing = ref(false)
const cleared = ref(false)

async function handleClearModels() {
  if (!window.confirm(t('settings.confirmClearModel'))) return

  clearing.value = true
  try {
    await clearModels()
    cleared.value = true
    setTimeout(() => { cleared.value = false }, 2000)
  } catch (err) {
    alert((err as Error).message)
  } finally {
    clearing.value = false
  }
}
</script>
