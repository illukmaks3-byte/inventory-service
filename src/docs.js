import { readFileSync } from 'node:fs';
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';

const spec = JSON.parse(readFileSync(new URL('./openapi.json', import.meta.url), 'utf8'));

export function docsRouter() {
  const router = Router();
  router.use('/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Inventory API' }));
  return router;
}
