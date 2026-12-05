import express from 'express';
import { errorHandler, notFoundHandler } from './errors.js';

export function createApp({ photosDir }) {
  const app = express();
  app.disable('x-powered-by');


  app.use(notFoundHandler);   // шляху не існує → 404
  app.use(errorHandler);      // усі помилки → єдиний JSON-формат
  return app;
}
