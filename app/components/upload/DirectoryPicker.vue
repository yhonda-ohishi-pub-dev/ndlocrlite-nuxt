<template>
  <div>
    <UButton variant="outline" :disabled="disabled" @click="handleClick">
      📂 {{ t('upload.directoryButton') }}
    </UButton>
    <input
      ref="inputRef"
      type="file"
      multiple
      webkitdirectory
      class="hidden"
      @change="handleChange"
    >
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  disabled?: boolean
}>()

const emit = defineEmits<{
  filesSelected: [files: File[]]
}>()

const { t } = useI18n()
const inputRef = ref<HTMLInputElement>()

function handleClick() {
  if (!props.disabled) inputRef.value?.click()
}

function handleChange() {
  const files = inputRef.value?.files
  if (!files) return
  const accepted = Array.from(files).filter(
    f => f.type === 'application/pdf' || f.type.startsWith('image/'),
  )
  if (accepted.length > 0) emit('filesSelected', accepted)
}
</script>
