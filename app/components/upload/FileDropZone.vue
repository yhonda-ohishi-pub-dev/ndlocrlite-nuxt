<template>
  <div
    :class="[
      'w-full max-w-2xl border-2 border-dashed rounded-md py-12 px-8 text-center cursor-pointer transition-all',
      isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900',
      disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950',
    ]"
    @click="handleClick"
    @dragover.prevent="handleDragOver"
    @dragleave="isDragging = false"
    @drop.prevent="handleDrop"
  >
    <div class="text-4xl mb-3">📁</div>
    <p class="text-base text-gray-800 dark:text-gray-200 mb-2">{{ t('upload.dropzone') }}</p>
    <p class="text-sm text-gray-500 dark:text-gray-400">{{ t('upload.acceptedFormats') }}</p>
    <input
      ref="inputRef"
      type="file"
      multiple
      accept="image/jpeg,image/png,application/pdf"
      class="hidden"
      @change="handleInputChange"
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
const isDragging = ref(false)

function filterFiles(files: FileList | null): File[] {
  if (!files) return []
  return Array.from(files).filter(
    f => f.type === 'application/pdf' || f.type.startsWith('image/'),
  )
}

function handleClick() {
  if (!props.disabled) inputRef.value?.click()
}

function handleDragOver() {
  if (!props.disabled) isDragging.value = true
}

function handleDrop(e: DragEvent) {
  isDragging.value = false
  if (props.disabled) return
  const accepted = filterFiles(e.dataTransfer?.files ?? null)
  if (accepted.length > 0) emit('filesSelected', accepted)
}

function handleInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const accepted = filterFiles(input.files)
  if (accepted.length > 0) emit('filesSelected', accepted)
  input.value = ''
}
</script>
