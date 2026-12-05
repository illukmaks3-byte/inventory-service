import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { Command, InvalidArgumentError } from 'commander';
import dotenv from 'dotenv';

// У контейнері змінні вже задані через env_file; dotenv не перезаписує існуючі.
dotenv.config({ quiet: true });

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('порт має бути цілим числом від 1 до 65535');
  }
  return port;
}

const program = new Command()
  .name('inventory-service')
  .description('Веб-сервіс інвентаризації')
  .requiredOption('-H, --host <address>', 'адреса, на якій сервер слухає запити')
  .requiredOption('-p, --port <number>', 'порт сервера', parsePort)
  .requiredOption('-d, --photos-dir <path>', 'директорія для файлів фото')
  .showHelpAfterError();

program.parse();
const { host, port, photosDir: photosDirArg } = program.opts();

const requiredEnv = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missingEnv = requiredEnv.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`Помилка: не задано змінні середовища: ${missingEnv.join(', ')}.`);
  console.error('Створіть файл .env за зразком .env.sample.');
  process.exit(1);
}

// Модулі, що читають змінні середовища, підключаємо лише після перевірки
const { pool } = await import('./db.js');
const { createApp } = await import('./app.js');

const photosDir = path.resolve(photosDirArg);
await mkdir(photosDir, { recursive: true });

try {
  await pool.query('SELECT 1');
} catch (err) {
  console.error(`Не вдалося підключитися до бази даних: ${err.message}`);
  process.exit(1);
}

const server = createApp({ photosDir }).listen(port, host, () => {
  console.log(`Сервер запущено: http://${host}:${port}`);
  console.log(`Swagger UI: /docs, директорія фото: ${photosDir}`);
});

server.on('error', (err) => {
  console.error(`Не вдалося запустити сервер: ${err.message}`);
  process.exit(1);
});

function shutdown() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
