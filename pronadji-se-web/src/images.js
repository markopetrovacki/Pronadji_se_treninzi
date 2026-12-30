// Slike koje korisnik bira sa telefona ili računara.

export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp'
const LONGEST = 1600
const UNREADABLE = 'Ovu sliku ne možemo da otvorimo. Izaberi JPG, PNG ili WebP.'

/** Smanjuje sliku pre slanja, da i velika fotografija sa telefona brzo stigne. Vraća Blob. */
export async function shrinkImage(file) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, LONGEST / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    // Providne slike dobijaju belu pozadinu
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.88))
    if (!blob) throw new Error(UNREADABLE)
    return blob
  } catch {
    throw new Error(UNREADABLE)
  } finally {
    URL.revokeObjectURL(url)
  }
}
