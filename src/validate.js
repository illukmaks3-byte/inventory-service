import { HttpError } from './errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NAME_MAX = 200;
export const DESCRIPTION_MAX = 5000;

export function parseId(value) {
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new HttpError(400, 'invalid_id', 'Ідентифікатор має бути у форматі UUID');
  }
  return value.toLowerCase();
}

export function cleanName(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, 'name_required', 'Назва обов\'язкова і не може бути порожньою');
  }
  const name = value.trim();
  if (name.length > NAME_MAX) {
    throw new HttpError(400, 'name_too_long', `Назва не може бути довшою за ${NAME_MAX} символів`);
  }
  return name;
}

export function cleanDescription(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new HttpError(400, 'invalid_description', 'Опис має бути рядком');
  }
  const description = value.trim();
  if (description.length > DESCRIPTION_MAX) {
    throw new HttpError(400, 'description_too_long',
      `Опис не може бути довшим за ${DESCRIPTION_MAX} символів`);
  }
  return description;
}

/** Middleware: пропускає лише запити з потрібним Content-Type, інакше 415. */
export function requireContentType(type) {
  return (req, res, next) => {
    if (!req.is(type)) {
      throw new HttpError(415, 'unsupported_media_type', `Очікується Content-Type: ${type}`);
    }
    next();
  };
}
