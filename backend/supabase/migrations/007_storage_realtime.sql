-- 007_storage_realtime.sql : private files and the live board

-- avatars: <user_id>/<file>     exports: <manager_id>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('exports', 'exports', false, 5242880, array['text/csv']);

create policy "avatars: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "avatars: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "avatars: read own or manager" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars'
    and ((storage.foldername(objects.name))[1] = (select auth.uid())::text
         or (select public.is_manager())));

create policy "exports: manager upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'exports' and (select public.is_manager())
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text);

create policy "exports: manager read" on storage.objects
  for select to authenticated
  using (bucket_id = 'exports' and (select public.is_manager()));

-- Saves the path of an uploaded avatar. Returns the old path, so the API can
-- delete that file.
create function public.set_my_avatar(p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_old text;
begin
  if v_uid is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  if p_path !~ ('^' || v_uid || '/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception 'INVALID_PATH' using errcode = 'P0001';
  end if;
  select avatar_path into v_old from public.profiles where id = v_uid for update;
  update public.profiles set avatar_path = p_path where id = v_uid;
  return v_old;
end;
$$;

revoke execute on function public.set_my_avatar(text) from public, anon;
grant execute on function public.set_my_avatar(text) to authenticated;

-- Realtime applies the policies above, so only managers see other people's entries.
alter publication supabase_realtime add table public.time_entries, public.breaks;
