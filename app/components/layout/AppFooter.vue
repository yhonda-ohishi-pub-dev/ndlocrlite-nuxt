<template>
  <footer class="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-6 py-4">
    <div class="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400 mb-2">
      <span class="shrink-0">🔒</span>
      <span v-if="lang === 'ja'">
        このシステムは
        <a href="https://www.npmjs.com/package/onnxruntime-web" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">ONNX Web Runtime</a>
        技術を使用しており、Webブラウザで完結して動作します。選択した画像とOCR結果はあなたのPCの外部には送信されません。
      </span>
      <span v-else>
        This system uses
        <a href="https://www.npmjs.com/package/onnxruntime-web" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">ONNX Web Runtime</a>
        and runs entirely in your browser. Selected images and OCR results are never sent to any external server.
      </span>
    </div>
    <div class="text-xs text-gray-500 dark:text-gray-400 mb-1 leading-relaxed">
      <span v-if="lang === 'ja'">
        本ツールは国立国会図書館（NDL Lab）が開発した
        <a href="https://github.com/ndl-lab/ndlocr-lite" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">NDLOCR-Lite</a>
        のWebブラウザ版です。OCRモデルはNDLOCR-Liteのものを使用しています。
      </span>
      <span v-else>
        This tool is a web browser port of
        <a href="https://github.com/ndl-lab/ndlocr-lite" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">NDLOCR-Lite</a>
        developed by the National Diet Library of Japan (NDL Lab). OCR models are from NDLOCR-Lite.
      </span>
    </div>
    <div class="flex items-center gap-4 flex-wrap">
      <span class="text-xs text-gray-500 dark:text-gray-400">
        <template v-if="lang === 'ja'">
          作成者:
          <a href="https://x.com/yuta1984" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">橋本雄太</a>
          （国立歴史民俗博物館、国立国会図書館 非常勤調査員）
        </template>
        <template v-else>
          Created by
          <a href="https://x.com/yuta1984" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 hover:underline">Yuta Hashimoto</a>
          (National Museum of Japanese History / NDL)
        </template>
      </span>
      <a href="https://github.com/yuta1984/ndlocrlite-web" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 dark:text-blue-400 hover:underline">
        {{ t('info.githubLink') }} ↗
      </a>
    </div>
  </footer>
</template>

<script setup lang="ts">
const { lang, t } = useI18n()
</script>
