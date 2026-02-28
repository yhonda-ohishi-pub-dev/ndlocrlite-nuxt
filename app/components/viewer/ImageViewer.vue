<template>
  <div
    ref="containerRef"
    class="image-viewer"
    @mousedown="handleMouseDown"
    @mousemove="handleMouseMove"
    @mouseup="handleMouseUp"
    @mouseleave="handleMouseUp"
  >
    <img
      ref="imgRef"
      :src="imageDataUrl"
      alt="OCR target image"
      class="viewer-image"
      draggable="false"
      @load="updateSize"
    >
    <div class="viewer-overlay" :style="{ width: imgSize.width + 'px', height: imgSize.height + 'px' }">
      <div
        v-for="(block, i) in textBlocks"
        :key="i"
        :class="['region-box', { selected: selectedBlock === block }]"
        :style="{
          left: block.x * scaleX + 'px',
          top: block.y * scaleY + 'px',
          width: block.width * scaleX + 'px',
          height: block.height * scaleY + 'px',
        }"
        :title="block.text"
        @click="$emit('blockSelect', block)"
      />
      <div
        v-if="selectionRect"
        class="drag-selection"
        :style="{
          left: selectionRect.left + 'px',
          top: selectionRect.top + 'px',
          width: selectionRect.width + 'px',
          height: selectionRect.height + 'px',
        }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { TextBlock, BoundingBox } from '~/types/ocr'

const props = defineProps<{
  imageDataUrl: string
  textBlocks: TextBlock[]
  selectedBlock: TextBlock | null
}>()

const emit = defineEmits<{
  blockSelect: [block: TextBlock]
  regionSelect: [payload: { blocks: TextBlock[]; bbox: BoundingBox }]
}>()

const containerRef = ref<HTMLDivElement>()
const imgRef = ref<HTMLImageElement>()
const imgSize = ref({ width: 0, height: 0 })
const naturalSize = ref({ width: 0, height: 0 })
const dragStart = ref<{ x: number; y: number } | null>(null)
const dragCurrent = ref<{ x: number; y: number } | null>(null)

const scaleX = computed(() => naturalSize.value.width > 0 ? imgSize.value.width / naturalSize.value.width : 1)
const scaleY = computed(() => naturalSize.value.height > 0 ? imgSize.value.height / naturalSize.value.height : 1)

const selectionRect = computed(() => {
  if (!dragStart.value || !dragCurrent.value) return null
  return {
    left: Math.min(dragStart.value.x, dragCurrent.value.x),
    top: Math.min(dragStart.value.y, dragCurrent.value.y),
    width: Math.abs(dragCurrent.value.x - dragStart.value.x),
    height: Math.abs(dragCurrent.value.y - dragStart.value.y),
  }
})

function updateSize() {
  if (imgRef.value) {
    imgSize.value = { width: imgRef.value.clientWidth, height: imgRef.value.clientHeight }
    naturalSize.value = { width: imgRef.value.naturalWidth, height: imgRef.value.naturalHeight }
  }
}

function getRelativePos(e: MouseEvent) {
  const rect = imgRef.value?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function handleMouseDown(e: MouseEvent) {
  const pos = getRelativePos(e)
  dragStart.value = pos
  dragCurrent.value = pos
}

function handleMouseMove(e: MouseEvent) {
  if (!dragStart.value) return
  dragCurrent.value = getRelativePos(e)
}

function handleMouseUp() {
  if (!dragStart.value || !dragCurrent.value) {
    dragStart.value = null
    dragCurrent.value = null
    return
  }

  const x1 = Math.min(dragStart.value.x, dragCurrent.value.x) / scaleX.value
  const y1 = Math.min(dragStart.value.y, dragCurrent.value.y) / scaleY.value
  const x2 = Math.max(dragStart.value.x, dragCurrent.value.x) / scaleX.value
  const y2 = Math.max(dragStart.value.y, dragCurrent.value.y) / scaleY.value

  const bbox: BoundingBox = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }

  const selected = props.textBlocks.filter(b =>
    b.x < x2 && b.x + b.width > x1 && b.y < y2 && b.y + b.height > y1,
  )

  const MIN_DRAG = 15
  if (bbox.width >= MIN_DRAG && bbox.height >= MIN_DRAG) {
    emit('regionSelect', { blocks: selected, bbox })
  }

  dragStart.value = null
  dragCurrent.value = null
}

let resizeHandler: (() => void) | null = null

onMounted(() => {
  resizeHandler = updateSize
  window.addEventListener('resize', resizeHandler)
  updateSize()
})

onBeforeUnmount(() => {
  if (resizeHandler) window.removeEventListener('resize', resizeHandler)
})
</script>

<style scoped>
.image-viewer {
  position: relative;
  display: inline-block;
  width: 100%;
  user-select: none;
}

.viewer-image {
  width: 100%;
  display: block;
  border-radius: 0.375rem;
  border: 1px solid #e5e7eb;
}

:root.dark .viewer-image {
  border-color: #374151;
}

.viewer-overlay {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
}

.region-box {
  position: absolute;
  border: 2px solid rgb(37, 99, 235);
  background: var(--region-color);
  cursor: pointer;
  pointer-events: all;
  transition: background 0.1s;
}

.region-box:hover {
  background: var(--region-hover-color);
}

.region-box.selected {
  border-color: var(--region-selected-border);
  background: var(--region-selected-bg);
}

.drag-selection {
  position: absolute;
  border: 2px dashed rgb(37, 99, 235);
  background: rgba(37, 99, 235, 0.15);
  pointer-events: none;
}
</style>
