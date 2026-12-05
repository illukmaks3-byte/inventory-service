import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { HttpError } from './errors.js';

/**
 * Визначає тип зображення за першими байтами файлу (magic bytes).
 * Тип, який заявив клієнт (Content-Type частини форми, розширення), не береться
 * до уваги: його можна підробити.
 */
export function detectImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('latin1'))) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  if (buf.length >= 12
      && buf.subarray(0, 4).toString('latin1') === 'RIFF'
      && buf.subarray(8, 12).toString('latin1') === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

/** Перевіряє, що буфер — зображення, і зберігає його під новим випадковим іменем. */
export async function savePhoto(photosDir, buffer) {
  const type = detectImageType(buffer);
  if (!type) {
    throw new HttpError(400, 'invalid_image', 'Файл не є зображенням (підтримуються JPEG, PNG, GIF, WebP)');
  }
  const file = `${randomUUID()}.${type.ext}`;
  await writeFile(path.join(photosDir, file), buffer, { flag: 'wx' });
  return { file, mime: type.mime };
}

/** Видаляє файл фото; відсутній файл не вважається помилкою. */
export async function removePhoto(photosDir, file) {
  if (!file) return;
  try {
    await unlink(path.join(photosDir, file));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Не вдалося видалити ${file}:`, err.message);
  }
}
