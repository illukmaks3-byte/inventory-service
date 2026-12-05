/**
 * Перетворює рядок бази на JSON для клієнта.
 * Фото — не вбудоване зображення, а посилання photo_url на підресурс.
 * Службові поля (photo_file, photo_mime) назовні не віддаються.
 */
export function toDto(row, req, { includePhoto = true } = {}) {
  const dto = { id: row.id, name: row.name, description: row.description };
  if (includePhoto) {
    dto.photo_url = row.photo_file
      ? `${req.protocol}://${req.get('host')}/inventory/${row.id}/photo`
      : null;
  }
  dto.created_at = row.created_at;
  dto.updated_at = row.updated_at;
  return dto;
}
