import multer from 'multer';

/** Помилка з відомим HTTP-статусом і машинним кодом для клієнта. */
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.errorCode = code;
  }
}

/**
 * Обробник для шляху, який існує, але не підтримує поточний метод:
 * 405 + заголовок Allow (OPTIONS відповідає 204 з тим самим заголовком).
 */
export function methodNotAllowed(methods) {
  const allowed = new Set(methods);
  if (allowed.has('GET')) allowed.add('HEAD');
  allowed.add('OPTIONS');
  const allow = [...allowed].join(', ');

  return (req, res) => {
    res.set('Allow', allow);
    if (req.method === 'OPTIONS') return res.status(204).end();
    throw new HttpError(405, 'method_not_allowed',
      `Метод ${req.method} не підтримується для ${req.path}. Дозволені: ${allow}`);
  };
}

/** Шляху не існує взагалі. */
export function notFoundHandler(req) {
  throw new HttpError(404, 'not_found', `Шлях ${req.path} не існує`);
}

/** Єдиний формат помилок: { "error": { "code": "...", "message": "..." } }. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let code = 'internal_error';
  let message = 'Внутрішня помилка сервера';

  if (err instanceof HttpError) {
    ({ status, errorCode: code, message } = err);
  } else if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      status = 413;
      code = 'payload_too_large';
      message = 'Файл завеликий (максимум 5 МБ)';
    } else {
      status = 400;
      code = 'invalid_multipart';
      message = err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Файл треба передавати в полі "photo" (або "inventory_name"/"description" для тексту)'
        : `Некоректні дані форми: ${err.message}`;
    }
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'invalid_json';
    message = 'Тіло запиту не є коректним JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    code = 'payload_too_large';
    message = 'Тіло запиту завелике';
  } else if (err.status === 404) {
    // наприклад, sendFile не знайшов файл на диску
    status = 404;
    code = 'not_found';
    message = 'Ресурс не знайдено';
  } else if (err.status >= 400 && err.status < 500) {
    status = err.status;
    code = 'bad_request';
    message = 'Некоректний запит';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ error: { code, message } });
}
