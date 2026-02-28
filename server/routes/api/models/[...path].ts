/**
 * モデルファイルのプロキシ
 * ブラウザ → 同一オリジン(/api/models/xxx.onnx) → GitHub Releases
 * CORS 問題を回避しつつ、レスポンスをストリーミングで返す
 */

const GITHUB_RELEASES_BASE = 'https://github.com/yhonda-ohishi-pub-dev/ndlocrlite-nuxt/releases/download/v1.0.0-models'

const ALLOWED_FILES = new Set([
  'deim-s-1024x1024.onnx',
  'parseq-ndl-30.onnx',
  'parseq-ndl-50.onnx',
  'parseq-ndl-100.onnx',
])

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, 'path')
  if (!path || !ALLOWED_FILES.has(path)) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  const response = await fetch(`${GITHUB_RELEASES_BASE}/${path}`, { redirect: 'follow' })
  if (!response.ok) {
    throw createError({ statusCode: response.status, message: 'Model fetch failed' })
  }

  setResponseHeaders(event, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': response.headers.get('content-length') || '',
    'Cache-Control': 'public, max-age=604800',
  })

  return response.body
})
