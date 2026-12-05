import { fileURLToPath } from 'node:url';
import express, { Router } from 'express';
import * as repo from '../repo.js';
import { toDto } from '../dto.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { removePhoto, savePhoto } from '../images.js';
import { upload } from '../upload.js';
import { cleanDescription, cleanName, parseId, requireContentType } from '../validate.js';

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

export function formsRouter({ photosDir }) {
  const router = Router();

  // Реєстрація: GET віддає форму, POST приймає її (multipart/form-data)
  router.route('/register')
    .get((req, res) => res.sendFile('register.html', { root: PUBLIC_DIR }))
    .post(
      requireContentType('multipart/form-data'),
      upload.single('photo'),
      async (req, res) => {
        const name = cleanName(req.body?.inventory_name);
        const description = cleanDescription(req.body?.description);

        // Порожнє поле файлу у формі = фото не обрано; фото необов'язкове
        let photo = null;
        if (req.file && req.file.size > 0) {
          photo = await savePhoto(photosDir, req.file.buffer);
        }

        let row;
        try {
          row = await repo.create({ name, description, photo });
        } catch (err) {
          if (photo) await removePhoto(photosDir, photo.file);
          throw err;
        }
        res.status(201).location(`/inventory/${row.id}`).json(toDto(row, req));
      },
    )
    .all(methodNotAllowed(['GET', 'POST']));

  // Пошук: GET віддає форму, POST приймає її (application/x-www-form-urlencoded)
  router.route('/search')
    .get((req, res) => res.sendFile('search.html', { root: PUBLIC_DIR }))
    .post(
      requireContentType('application/x-www-form-urlencoded'),
      express.urlencoded({ extended: false, limit: '10kb' }),
      async (req, res) => {
        const body = req.body ?? {};
        const id = parseId(body.id?.trim?.());
        // Невибраний прапорець браузер не надсилає взагалі, вибраний — "on"
        const includePhoto = body.includePhoto === 'on';

        const row = await repo.get(id);
        if (!row) throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
        res.json(toDto(row, req, { includePhoto }));
      },
    )
    .all(methodNotAllowed(['GET', 'POST']));

  return router;
}
