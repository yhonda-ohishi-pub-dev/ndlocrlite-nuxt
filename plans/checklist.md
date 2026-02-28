# ndlocrlite-nuxt 実装チェックリスト

参照元: `/home/yhonda/js/ndlocrlite-web/` (React + Vite 版)

---

## Phase 1: インフラ設定 ✅

- [x] 依存追加 (`onnxruntime-web`, `pdfjs-dist`, `js-yaml`, `@types/js-yaml`)
- [x] `nuxt.config.ts` 更新
  - [x] `nitro.preset: 'cloudflare_module'`
  - [x] `runtimeConfig.public.modelBaseUrl`
  - [x] `vite.optimizeDeps.exclude` (onnxruntime-web)
  - [x] `vite.worker.format: 'es'`
  - [x] `routeRules['/**'].headers` (COOP/COEP)
- [x] `wrangler.toml` 作成
- [x] 静的アセット配置
  - [x] `public/config/NDLmoji.yaml` コピー
  - [x] `public/wasm/ort-wasm-simd-threaded.wasm` コピー
  - [x] `public/workers/pdf.worker.min.mjs` コピー
  - [x] `package.json` に postinstall スクリプト追加
- [x] `app/app.vue` 更新 (NuxtWelcome → NuxtPage)
- [x] `app/pages/index.vue` スケルトン作成
- [x] **検証**: `npm run dev` → ページ表示 + COOP/COEP ヘッダー確認

---

## Phase 2: 型定義 + フレームワーク非依存モジュール ✅

- [x] 型定義
  - [x] `app/types/ocr.ts`
  - [x] `app/types/worker.ts` (+ CONFIG メッセージ型)
  - [x] `app/types/recognition-worker.ts` (+ CONFIG メッセージ型)
  - [x] `app/types/db.ts`
- [x] ユーティリティ
  - [x] `app/utils/imageLoader.ts`
  - [x] `app/utils/pdfLoader.ts` (PDF.js worker パス変更)
  - [x] `app/utils/textExport.ts`
  - [x] `app/utils/db.ts`
- [x] i18n
  - [x] `app/i18n/ja.ts`
  - [x] `app/i18n/en.ts`
  - [x] `app/i18n/index.ts`
- [x] **検証**: `npx nuxi typecheck` で型エラーなし

---

## Phase 3: OCR Worker パイプライン ✅

- [x] `app/workers/onnx-config.ts` (WASM パス `/wasm/` に変更)
- [x] `app/workers/model-loader.ts` (`setModelBaseUrl()` 追加)
- [x] `app/workers/layout-detector.ts`
- [x] `app/workers/text-recognizer.ts`
- [x] `app/workers/reading-order.ts`
- [x] `app/workers/ocr.worker.ts` (CONFIG ハンドラ追加)
- [x] `app/workers/recognition.worker.ts` (CONFIG ハンドラ追加)
- [x] **検証**: Worker 生成 → CONFIG → INITIALIZE → モデルダウンロード進捗確認

---

## Phase 4: Composables ✅

- [x] `app/composables/useI18n.ts`
- [x] `app/composables/useFileProcessor.ts` (shallowRef 使用)
- [x] `app/composables/useResultCache.ts`
- [x] `app/composables/useOCRWorker.ts` (~260行、CONFIG メッセージ対応)
- [x] `app/pages/index.vue` テストページ更新
- [x] **検証**: `npx nuxi typecheck` 型エラーなし

---

## Phase 5: UI コンポーネント ✅

- [x] レイアウト
  - [x] `app/components/layout/AppHeader.vue`
  - [x] `app/components/layout/AppFooter.vue`
- [x] アップロード
  - [x] `app/components/upload/FileDropZone.vue`
  - [x] `app/components/upload/DirectoryPicker.vue`
- [x] 進捗
  - [x] `app/components/progress/ProgressDisplay.vue`
- [x] ビューア
  - [x] `app/components/viewer/ImageViewer.vue`
  - [x] `app/components/viewer/RegionOCRDialog.vue`
- [x] 結果
  - [x] `app/components/results/ResultPanel.vue`
  - [x] `app/components/results/ResultActions.vue`
  - [x] `app/components/results/HistoryPanel.vue`
- [x] 設定
  - [x] `app/components/settings/SettingsModal.vue`
- [x] `app/pages/index.vue` 本実装 (App.tsx 分解)
- [x] `app/assets/css/main.css`
- [x] **検証**: typecheck + build 成功

---

## Phase 6: 仕上げ・デプロイ

- [x] `<ClientOnly>` で SSR エラー防止 (Phase 5 で対応済み)
- [x] SharedArrayBuffer 未対応時のエラーメッセージ (Phase 5 で対応済み)
- [x] `npm run build` 成功 (Phase 5 で検証済み)
- [ ] `npx wrangler deploy` 成功
- [ ] 本番で COOP/COEP・R2 モデル配信・OCR 動作検証
