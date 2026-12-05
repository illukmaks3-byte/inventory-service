import express from 'express';
import { errorHandler, notFoundHandler } from './errors.js';
import { formsRouter } from './routes/forms.js';
import { inventoryRouter } from './routes/inventory.js';

export function createApp({ photosDir }) {
  const app = express();
  app.disable('x-powered-by');

  app.use(formsRouter({ photosDir }));
  app.use(inventoryRouter({ photosDir }));

  app.use(notFoundHandler);   // шляху не існує → 404
  app.use(errorHandler);      // усі помилки → єдиний JSON-формат
  return app;
}
