import express, { Router } from 'express';
import * as repo from '../repo.js';
import { toDto } from '../dto.js';
import { HttpError, methodNotAllowed } from '../errors.js';
import { removePhoto, savePhoto } from '../images.js';
import { upload } from '../upload.js';
import { cleanDescription, cleanName, parseId, requireContentType } from '../validate.js';

export function inventoryRouter({ photosDir }) {
  const router = Router();

  // GET /inventory — усі речі
  router.route('/inventory')
    .get(async (req, res) => {
      const rows = await repo.list();
      res.json(rows.map((row) => toDto(row, req)));
    })
    .all(methodNotAllowed(['GET']));

  // /inventory/:id — одна річ
  router.route('/inventory/:id')
    .get(async (req, res) => {
      const row = await repo.get(parseId(req.params.id));
      if (!row) throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
      res.json(toDto(row, req));
    })
    .patch(
      requireContentType('application/json'),
      express.json({ limit: '100kb' }),
      async (req, res) => {
        const id = parseId(req.params.id);
        const body = req.body;
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw new HttpError(400, 'invalid_body', 'Тіло запиту має бути JSON-об\'єктом');
        }
        const hasName = 'name' in body;
        const hasDescription = 'description' in body;
        // id, photo_url, created_at та інші поля ігноруються: їх формує лише сервер
        if (!hasName && !hasDescription) {
          throw new HttpError(400, 'nothing_to_update', 'Передайте "name" та/або "description"');
        }
        const row = await repo.update(id, {
          name: hasName ? cleanName(body.name) : null,
          description: hasDescription ? cleanDescription(body.description) : null,
        });
        if (!row) throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
        res.json(toDto(row, req));
      },
    )
    .delete(async (req, res) => {
      const row = await repo.remove(parseId(req.params.id));
      if (!row) throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
      await removePhoto(photosDir, row.photo_file);
      res.status(204).end();
    })
    .all(methodNotAllowed(['GET', 'PATCH', 'DELETE']));

  // /inventory/:id/photo — підресурс «фото»
  router.route('/inventory/:id/photo')
    .get(async (req, res) => {
      const row = await repo.get(parseId(req.params.id));
      if (!row) throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
      if (!row.photo_file) throw new HttpError(404, 'photo_not_found', 'У цієї речі ще немає фото');

      res.type(row.photo_mime);                       // Content-Type з бази, не від клієнта
      res.set('Content-Disposition', 'inline');       // показати, а не завантажувати
      res.set('X-Content-Type-Options', 'nosniff');
      res.set('Cache-Control', 'no-cache');           // після заміни фото браузер перевірить свіжість
      res.sendFile(row.photo_file, { root: photosDir });
    })
    .put(
      requireContentType('multipart/form-data'),
      upload.single('photo'),
      async (req, res) => {
        const id = parseId(req.params.id);
        if (!req.file) {
          throw new HttpError(400, 'photo_required', 'Потрібен файл у полі "photo"');
        }
        const photo = await savePhoto(photosDir, req.file.buffer);

        let row;
        try {
          row = await repo.setPhoto(id, photo);
        } catch (err) {
          await removePhoto(photosDir, photo.file);
          throw err;
        }
        if (!row) {
          await removePhoto(photosDir, photo.file);
          throw new HttpError(404, 'not_found', 'Речі з таким ідентифікатором немає');
        }
        await removePhoto(photosDir, row.old_photo_file);  // старе фото більше не потрібне
        res.json(toDto(row, req));
      },
    )
    .all(methodNotAllowed(['GET', 'PUT']));

  return router;
}
