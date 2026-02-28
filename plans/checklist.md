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

## Phase 5: UI コンポーネント

- [ ] レイアウト
  - [ ] `app/components/layout/AppHeader.vue`
  - [ ] `app/components/layout/AppFooter.vue`
- [ ] アップロード
  - [ ] `app/components/upload/FileDropZone.vue`
  - [ ] `app/components/upload/DirectoryPicker.vue`
- [ ] 進捗
  - [ ] `app/components/progress/ProgressDisplay.vue`
- [ ] ビューア
  - [ ] `app/components/viewer/ImageViewer.vue`
  - [ ] `app/components/viewer/RegionOCRDialog.vue`
- [ ] 結果
  - [ ] `app/components/results/ResultPanel.vue`
  - [ ] `app/components/results/ResultActions.vue`
  - [ ] `app/components/results/HistoryPanel.vue`
- [ ] 設定
  - [ ] `app/components/settings/SettingsModal.vue`
- [ ] `app/pages/index.vue` 本実装 (App.tsx 分解)
- [ ] `app/assets/css/main.css`
- [ ] **検証**: 全機能テスト

---

## Phase 6: 仕上げ・デプロイ

- [ ] `<ClientOnly>` で SSR エラー防止
- [ ] SharedArrayBuffer 未対応時のエラーメッセージ
- [ ] `npm run build` 成功
- [ ] `npx wrangler deploy` 成功
- [ ] 本番で COOP/COEP・R2 モデル配信・OCR 動作検証
