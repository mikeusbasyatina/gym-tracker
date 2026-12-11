import { kvGet, kvSet } from './db'

const key = (equipmentId: string) => 'photo:' + equipmentId

export const getPhoto = (equipmentId: string) => kvGet<string>(key(equipmentId))

/** Уменьшает фото до ~900 px и хранит как JPEG data-URL (работает офлайн, попадает в экспорт) */
export async function savePhoto(equipmentId: string, file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const url = c.toDataURL('image/jpeg', 0.8)
  await kvSet(key(equipmentId), url)
  return url
}
