-- 003_auth_hook.sql : adds profiles.role to every JWT as the 'user_role' claim
-- After running it, enable the hook in the Supabase dashboard:
-- Authentication > Hooks > Customize Access Token (JWT) Claims.

create function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  select p.role into v_role
  from public.profiles p
  where p.id = (event ->> 'user_id')::uuid;

  -- A missing profile falls back to the least privileged role.
  return jsonb_set(
    event,
    '{claims,user_role}',
    to_jsonb(coalesce(v_role, 'employee'::public.user_role)::text)
  );
end;
$$;

-- Only Supabase Auth may call the hook.
revoke execute on function public.custom_access_token_hook(jsonb)
  from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;

grant usage on schema public to supabase_auth_admin;
grant select on public.profiles to supabase_auth_admin;

create policy "profiles: auth hook read" on public.profiles
  for select to supabase_auth_admin using (true);
