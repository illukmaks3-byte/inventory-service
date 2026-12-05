import multer from 'multer';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// Файл розбирається в пам'ять, щоб перевірити його вміст ще до запису на диск:
// не-зображення не залишають на диску сміття.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 10, fieldSize: 64 * 1024 },
});
