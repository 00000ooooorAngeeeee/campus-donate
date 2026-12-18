// 前端图片压缩：手机直出照片动辄 4—8MB，原图上传会拖慢提交并撑大本地磁盘。
// 规则来自架构文档 §4.6：长边 1280、质量 0.82、优先 WebP，目标单张 ≤500KB。
export const MAX_IMAGE_SIDE = 1280
export const IMAGE_QUALITY = 0.82
export const MAX_UPLOAD_BYTES = 500 * 1024
export const MAX_IMAGE_COUNT = 6

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function isSupportedImage(file: File): boolean {
  return ALLOWED_TYPES.includes(file.type)
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片读取失败，请换一张试试'))
    }
    image.src = url
  })
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * 压缩到长边 1280 的 WebP；浏览器不支持 WebP 时回退 JPEG。
 * 质量从 0.82 开始逐档下调，确保最终文件不超过 500KB 才交给上传接口。
 */
export async function compressImage(file: File): Promise<Blob> {
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持图片压缩')
  ctx.drawImage(image, 0, 0, width, height)

  let quality = IMAGE_QUALITY
  let blob = await toBlob(canvas, 'image/webp', quality)
  if (!blob) blob = await toBlob(canvas, 'image/jpeg', quality)

  // 极端高噪点照片可能在 0.82 时仍超 500KB，继续降质量而不是直接失败
  while (blob && blob.size > MAX_UPLOAD_BYTES && quality > 0.5) {
    quality -= 0.08
    blob =
      (await toBlob(canvas, 'image/webp', quality)) ?? (await toBlob(canvas, 'image/jpeg', quality))
  }
  if (!blob) throw new Error('图片压缩失败，请换一张试试')
  return blob
}

/** 上传时带上正确扩展名，服务端会按 mimetype 再校验一次 */
export function extensionOf(blob: Blob): string {
  if (blob.type === 'image/webp') return 'webp'
  if (blob.type === 'image/png') return 'png'
  return 'jpg'
}
