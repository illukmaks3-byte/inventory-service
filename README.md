# Сервіс інвентаризації

Лабораторна робота №7. Express.js 5 + PostgreSQL + Docker.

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
