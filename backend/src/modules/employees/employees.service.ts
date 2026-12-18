import { randomUUID } from 'node:crypto';
import { AppError, notFound, unwrap } from '../../lib/errors.js';
import { detectImage } from '../../lib/image.js';
import type { Db } from '../../lib/supabase.js';
import { withAvatarLinks } from './avatars.js';
import type { UpdateEmployeeInput } from './employees.schema.js';

const COLUMNS = 'id, name, role, weekly_target_hours, avatar_path';

export async function listEmployees(db: Db) {
  const rows = unwrap(await db.from('profiles').select(COLUMNS).order('name').order('id'));
  return withAvatarLinks(db, rows);
}

export async function updateEmployee(db: Db, id: string, input: UpdateEmployeeInput) {
  const row = unwrap(
    await db.from('profiles').update(input).eq('id', id).select(COLUMNS).maybeSingle(),
  );
  if (!row) throw notFound('Employee');
  const [employee] = await withAvatarLinks(db, [row]);
  return employee;
}

export async function saveAvatar(db: Db, userId: string, file: Buffer) {
  const image = detectImage(file);
  if (!image) throw new AppError(415, 'UNSUPPORTED_IMAGE', 'Send a JPEG, PNG or WebP image');

  // A new name each time, so an old picture never comes from a cache.
  const path = `${userId}/${randomUUID()}.${image.extension}`;
  const bucket = db.storage.from('avatars');
  const { error } = await bucket.upload(path, file, { contentType: image.mime });
  if (error) throw new Error(`Storage error: ${error.message}`);

  const { data: oldPath, error: saveError } = await db.rpc('set_my_avatar', { p_path: path });
  if (saveError) {
    await bucket.remove([path]);
    throw new Error(`Database error: ${saveError.message}`);
  }
  if (oldPath) await bucket.remove([oldPath]);

  const [linked] = await withAvatarLinks(db, [{ avatar_path: path }]);
  return linked;
}
