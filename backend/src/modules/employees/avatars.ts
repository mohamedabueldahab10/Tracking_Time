import type { Db } from '../../lib/supabase.js';

const SIGNED_URL_SECONDS = 60 * 60;

/** Replaces the storage path of each avatar with a temporary link. */
export async function withAvatarLinks<T extends { avatar_path: string | null }>(
  db: Db,
  rows: T[],
): Promise<(Omit<T, 'avatar_path'> & { avatar_url: string | null })[]> {
  const paths = [...new Set(rows.flatMap((row) => (row.avatar_path ? [row.avatar_path] : [])))];
  const links = new Map<string, string>();

  if (paths.length > 0) {
    const { data, error } = await db.storage
      .from('avatars')
      .createSignedUrls(paths, SIGNED_URL_SECONDS);
    if (error) throw new Error(`Storage error: ${error.message}`);
    for (const item of data) if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
  }
  return rows.map(({ avatar_path, ...row }) => ({
    ...row,
    avatar_url: (avatar_path && links.get(avatar_path)) || null,
  }));
}
