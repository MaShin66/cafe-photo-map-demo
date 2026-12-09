const maxEdge = 1280
const maxOriginalBytes = 32 * 1024 * 1024
const maxSavedBytes = 380 * 1024

function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

function exportJpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === 'image/jpeg') resolve(blob)
      else reject(new Error('사진을 변환할 수 없어요.'))
    }, 'image/jpeg', quality)
  })
}

export async function preparePhoto(file) {
  if (!file?.size || !file.type.startsWith('image/')) throw new Error('이미지 파일을 선택해 주세요.')
  if (file.size > maxOriginalBytes) throw new Error('32MB 이하 사진을 선택해 주세요.')

  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    try {
      await image.decode()
    } catch {
      throw new Error('사진을 열 수 없어요. JPEG, PNG 또는 WebP 형식으로 다시 선택해 주세요.')
    }
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('사진 크기를 확인할 수 없어요.')

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('이 브라우저에서 사진을 변환할 수 없어요.')

    // 원본의 픽셀만 캔버스로 옮깁니다. 새 JPEG에는 원본 EXIF/GPS가 복사되지 않습니다.
    let edge = maxEdge
    let jpeg
    do {
      const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      context.fillStyle = '#faf7f2'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      jpeg = await exportJpeg(canvas, 0.8)
      edge = Math.floor(edge * 0.75)
    } while (jpeg.size > maxSavedBytes && edge >= 256)
    if (jpeg.size > maxSavedBytes) throw new Error('사진의 용량을 충분히 줄일 수 없어요.')

    return { src: await readDataUrl(jpeg), width: canvas.width, height: canvas.height, size: jpeg.size, originalSize: file.size }
  } finally {
    URL.revokeObjectURL(url)
  }
}
