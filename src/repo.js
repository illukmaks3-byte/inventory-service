import { pool } from './db.js';

// Усі запити параметризовані ($1, $2, ...): значення від клієнта
// ніколи не підставляються в текст SQL.
const COLUMNS = 'id, name, description, photo_file, photo_mime, created_at, updated_at';

export async function list() {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM inventory ORDER BY created_at, id`);
  return rows;
}

export async function get(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM inventory WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function create({ name, description, photo }) {
  const { rows } = await pool.query(
    `INSERT INTO inventory (name, description, photo_file, photo_mime)
     VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
    [name, description, photo?.file ?? null, photo?.mime ?? null],
  );
  return rows[0];
}

/** Часткове оновлення: null означає «поле не змінювати». */
export async function update(id, { name = null, description = null }) {
  const { rows } = await pool.query(
    `UPDATE inventory
        SET name = COALESCE($2, name),
            description = COALESCE($3, description),
            updated_at = now()
      WHERE id = $1
      RETURNING ${COLUMNS}`,
    [id, name, description],
  );
  return rows[0] ?? null;
}

/** Замінює фото; повертає рядок і ім'я старого файлу (old_photo_file). */
export async function setPhoto(id, photo) {
  const { rows } = await pool.query(
    `WITH old AS (SELECT photo_file FROM inventory WHERE id = $1)
     UPDATE inventory
        SET photo_file = $2, photo_mime = $3, updated_at = now()
      WHERE id = $1
      RETURNING ${COLUMNS}, (SELECT photo_file FROM old) AS old_photo_file`,
    [id, photo.file, photo.mime],
  );
  return rows[0] ?? null;
}

/** Видаляє запис; повертає його, щоб викликач видалив файл фото. */
export async function remove(id) {
  const { rows } = await pool.query(
    'DELETE FROM inventory WHERE id = $1 RETURNING id, photo_file', [id],
  );
  return rows[0] ?? null;
}
