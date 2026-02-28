# ndlocrlite-nuxt

NDLOCR-Lite のブラウザ版 OCR ツールを Nuxt 4 + Cloudflare Workers で再実装するプロジェクト。

## 参照元

- `/home/yhonda/js/ndlocrlite-web/` — React + Vite 版（元実装）
- OCR 処理はすべてブラウザ側（ONNX Runtime WASM + Web Workers）で実行

## 技術スタック

- **フレームワーク**: Nuxt 4 (compatibilityDate 設定済み)
- **UI**: @nuxt/ui v4
- **デプロイ先**: Cloudflare Workers (`cloudflare_module` preset)
- **OCR**: onnxruntime-web (WASM CPU backend) — ブラウザ内実行
- **パッケージマネージャ**: npm

## 開発ルール

- Nuxt 4 の規約に従う（`app/` ディレクトリ構成）
- デプロイは Cloudflare Workers（Pages ではない）
- COOP/COEP ヘッダーが必須（SharedArrayBuffer のため）
- ONNX モデルファイル（~147MB）は `public/models/` に配置せず、Cloudflare R2 から配信
- Web Worker ファイルは `public/workers/` または Nuxt のビルドで適切にバンドル

## ディレクトリ構成（予定）

```
app/
  components/     # Vue コンポーネント
  composables/    # useOCR, useFileProcessor 等
  pages/          # index.vue
  types/          # OCR 型定義
  workers/        # Web Worker ソース
  utils/          # imageLoader, textExport 等
public/
  config/         # 文字セット設定等
server/           # Nitro サーバールート（必要に応じて）
```

## コマンド

```bash
npm run dev      # 開発サーバー起動
npm run build    # ビルド
npx wrangler deploy  # CF Workers デプロイ
```
