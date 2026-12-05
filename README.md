# Сервіс інвентаризації

Лабораторна робота №7. Веб-сервіс обліку речей (назва, опис, фото): Express.js 5, PostgreSQL, Docker.

## Запуск

Потрібні Git, Docker з Compose.

```bash
git clone <адреса репозиторію>
cd inventory-service
cp .env.sample .env      # відредагуйте пароль DB_PASSWORD
docker compose up --build
```

Після запуску:

- форма реєстрації — http://localhost:3000/register
- форма пошуку — http://localhost:3000/search
- Swagger UI — http://localhost:3000/docs
- відлагоджувач Node.js — порт 9229 (Chrome → `chrome://inspect` → *Configure…* → `localhost:9229`)

Параметри (`APP_HOST`, `APP_PORT`, `PHOTOS_DIR`, `DB_*`) беруться з `.env`. Compose передає перші три серверу
як аргументи `--host`, `--port`, `--photos-dir` (усі обов'язкові; без них програма виводить помилку).

Дані зберігаються в іменованих томах `pgdata` (база) і `photos` (файли фото):
`docker compose down` їх **не** видаляє, `docker compose down --volumes` — видаляє.
Скрипт `db/init.sql` виконується лише при створенні порожнього тому `pgdata`; після зміни схеми
потрібен `docker compose down --volumes`.

### Розробка

Каталог проєкту змонтовано в контейнер (bind mount), сервер запущено через `nodemon`:
зміна файлу в `src/` чи `public/` перезапускає сервер без перезбирання образу, а інспектор (`--inspect`) працює одночасно.
Якщо проєкт лежить на диску Windows (`/mnt/c/...`), події файлової системи можуть не доходити до контейнера —
тримайте проєкт у файловій системі WSL (наприклад, `~/`) або додайте в `nodemon.json` `"legacyWatch": true`.

Запуск без Docker (потрібна своя PostgreSQL, у `.env` — `DB_HOST=localhost`):

```bash
npm install
node src/server.js --host 127.0.0.1 --port 3000 --photos-dir ./photos
```

Перевірка помилки без аргументів: `node src/server.js` → `error: required option '-H, --host <address>' not specified`.

### Тестування

Колекція Postman — `collection.json` (імпортуйте її, робоча директорія Postman — корінь проєкту, щоб знаходилися файли з `test-data/`).
Запити виконуються по порядку (Collection Runner), змінна `baseUrl` одна на всю колекцію.
Для запитів із кодом 413 створіть файл завеликого розміру (він у `.gitignore`):

```bash
head -c 6000000 /dev/zero > test-data/large.bin
```

### Структура

```
src/server.js        CLI (commander), перевірка .env, підключення до бази, запуск
src/app.js           збирання Express-застосунку
src/routes/          маршрути: forms.js (/register, /search), inventory.js (/inventory...)
src/repo.js          SQL-запити (лише параметризовані)
src/images.js        перевірка типу зображення за вмістом, запис і видалення файлів
src/errors.js        HttpError, 404/405, єдиний формат помилок
src/validate.js      перевірка id, назви, опису, Content-Type
src/openapi.json     специфікація для Swagger UI
public/              HTML-форми
db/init.sql          схема бази
```

Фото зберігаються файлами у `PHOTOS_DIR` під випадковим іменем `<uuid>.<ext>`, у базі — ім'я файлу та MIME-тип,
визначений за вмістом файлу (а не з даних клієнта). Фото необов'язкове; при заміні й видаленні речі старий файл видаляється.

## API

Усі помилки мають єдиний формат: `{"error": {"code": "...", "message": "..."}}`.
Ідентифікатор речі — UUID, його формує сервер. Фото — **підресурс** речі: у JSON про річ є лише посилання `photo_url`.

| Операція | Метод і шлях | Content-Type запиту | Вхідні дані | Успіх | Помилки | Тип відповіді |
| --- | --- | --- | --- | --- | --- | --- |
| Форма реєстрації | `GET /register` | — | — | 200 | 405 | `text/html` |
| Зареєструвати річ | `POST /register` | `multipart/form-data` | `inventory_name` (обов'язково, ≤200), `description` (≤5000), `photo` (файл, необов'язково) | 201 + `Location: /inventory/{id}` | 400, 413, 415 | `application/json` (річ) |
| Форма пошуку | `GET /search` | — | — | 200 | 405 | `text/html` |
| Знайти за id | `POST /search` | `application/x-www-form-urlencoded` | `id` (обов'язково), `includePhoto=on` (прапорець; якщо вимкнений — поля немає) | 200 | 400, 404, 415 | `application/json` (річ; `photo_url` лише з прапорцем) |
| Усі речі | `GET /inventory` | — | — | 200 | 405 | `application/json` (масив) |
| Одна річ | `GET /inventory/{id}` | — | `id` у шляху (UUID) | 200 | 400, 404, 405 | `application/json` |
| Змінити назву/опис | `PATCH /inventory/{id}` | `application/json` | `name` та/або `description` | 200 | 400, 404, 405, 415 | `application/json` (річ) |
| Видалити річ | `DELETE /inventory/{id}` | — | `id` у шляху | 204 (без тіла) | 400, 404, 405 | — |
| Отримати фото | `GET /inventory/{id}/photo` | — | `id` у шляху | 200 | 400, 404, 405 | `image/jpeg`, `image/png`, `image/gif` або `image/webp`, `Content-Disposition: inline` |
| Замінити фото | `PUT /inventory/{id}/photo` | `multipart/form-data` | `photo` (файл, обов'язково) | 200 | 400, 404, 405, 413, 415 | `application/json` (річ) |
| Swagger UI | `GET /docs` | — | — | 200 | — | `text/html` |

Об'єкт речі: `id` (uuid), `name`, `description`, `photo_url` (рядок або `null`), `created_at`, `updated_at`.
Лише сервер формує: `id`, `photo_url`, `created_at`, `updated_at`; у `PATCH` вони ігноруються.

Коди помилок:

| Код | Коли |
| --- | --- |
| 400 | некоректний id; немає/порожня назва; JSON зламаний або без `name`/`description`; немає файлу; файл не є зображенням (перевіряється за вмістом) |
| 404 | речі немає; у речі немає фото; шляху не існує |
| 405 | шлях існує, метод не підтримується (заголовок `Allow`) |
| 413 | файл фото більший за 5 МБ |
| 415 | Content-Type запиту не відповідає операції |
