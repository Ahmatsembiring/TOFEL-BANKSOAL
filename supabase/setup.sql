-- Jalankan berkas work/setup.sql hasil "npm run prepare:supabase" di SQL Editor.
begin;
set local standard_conforming_strings = on;
set local toefl.owner_email = 'ADMIN_EMAIL';
create schema if not exists toefl_private;
revoke all on schema toefl_private from public, anon, authenticated;
grant usage on schema toefl_private to authenticated;

create table if not exists toefl_private.owner (
  singleton boolean primary key default true check(singleton),
  user_id uuid not null references auth.users(id) on delete restrict
);
create table if not exists toefl_private.decisions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null check(status in ('approved','rejected','revoked')),
  decided_at timestamptz not null default now()
);
revoke all on all tables in schema toefl_private from public, anon, authenticated;
alter table toefl_private.owner enable row level security;
alter table toefl_private.decisions enable row level security;

do $bootstrap$
declare
  owner_id uuid := 'ADMIN_UID'::uuid;
  expected_email text := nullif(current_setting('toefl.owner_email'), '');
begin
  if not exists (
    select 1 from auth.users
    where id = owner_id and email_confirmed_at is not null and deleted_at is null
      and (expected_email is null or lower(email) = lower(expected_email))
      and (banned_until is null or banned_until < now())
  ) then
    raise exception 'Cek UID dan email admin. Akun harus aktif dan terverifikasi.';
  end if;
  insert into toefl_private.owner(user_id) values(owner_id) on conflict do nothing;
  if not exists (select 1 from toefl_private.owner where user_id = owner_id) then
    raise exception 'Admin sudah ditetapkan dengan UID lain';
  end if;
end $bootstrap$;

create or replace function toefl_private.access_status() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case when o.user_id is not null then 'admin' else coalesce(d.status,'pending') end
    from auth.users u
    left join toefl_private.owner o on o.user_id = u.id
    left join toefl_private.decisions d on d.user_id = u.id
    where u.id = auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until < now())
  ),'pending')
$$;

create or replace function toefl_private.manage_members(member_id uuid, decision text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if toefl_private.access_status() <> 'admin' then
    raise exception 'Khusus admin' using errcode = '42501';
  end if;
  if member_id is not null then
    if member_id = auth.uid() or decision is null or decision not in ('approved','rejected','revoked') then
      raise exception 'Keputusan tidak valid';
    end if;
    -- Admin boleh memutuskan lebih awal. access_status() tetap mensyaratkan email terverifikasi.
    if not exists (select 1 from auth.users where id = member_id and deleted_at is null
                   and email is not null and (decision <> 'approved' or banned_until is null or banned_until < now())) then
      raise exception 'Akun tidak tersedia untuk keputusan ini';
    end if;
    insert into toefl_private.decisions(user_id,status) values(member_id,decision)
    on conflict (user_id) do update set status = excluded.status, decided_at = now();
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'verified',u.email_confirmed_at is not null,
      'created',u.created_at,'status',coalesce(d.status,'pending')) order by d.status nulls first,u.created_at desc)
    from auth.users u left join toefl_private.decisions d on d.user_id = u.id
    where u.id <> auth.uid() and u.deleted_at is null and u.email is not null
  ),'[]'::jsonb);
end $$;

create or replace function public.toefl_access() returns text
language sql stable security invoker set search_path = '' as $$
  select toefl_private.access_status()
$$;
create or replace function public.toefl_members(member_id uuid default null, decision text default null) returns jsonb
language sql security invoker set search_path = '' as $$
  select toefl_private.manage_members(member_id,decision)
$$;
revoke execute on function public.toefl_access(), public.toefl_members(uuid,text),
  toefl_private.access_status(), toefl_private.manage_members(uuid,text) from public, anon, authenticated;
grant execute on function public.toefl_access(), public.toefl_members(uuid,text),
  toefl_private.access_status(), toefl_private.manage_members(uuid,text) to authenticated;

create table if not exists public.toefl_material (
  id integer primary key check (id = 1),
  rev integer not null default 0,
  body jsonb not null check(jsonb_typeof(body) = 'object')
);
create table if not exists public.toefl_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rev integer not null check (rev > 0),
  body jsonb not null check(jsonb_typeof(body) = 'object')
);
alter table public.toefl_material enable row level security;
alter table public.toefl_progress enable row level security;
revoke all on public.toefl_material, public.toefl_progress from public, anon, authenticated;
grant select, update on public.toefl_material to authenticated;
grant select, insert, update on public.toefl_progress to authenticated;

drop policy if exists read_material on public.toefl_material;
create policy read_material on public.toefl_material for select to authenticated
  using ((select toefl_private.access_status()) in ('admin','approved'));
drop policy if exists edit_material on public.toefl_material;
create policy edit_material on public.toefl_material for update to authenticated
  using ((select toefl_private.access_status()) = 'admin')
  with check ((select toefl_private.access_status()) = 'admin');
drop policy if exists own_progress on public.toefl_progress;
create policy own_progress on public.toefl_progress for all to authenticated
  using (user_id = (select auth.uid()) and (select toefl_private.access_status()) in ('admin','approved'))
  with check (user_id = (select auth.uid()) and (select toefl_private.access_status()) in ('admin','approved'));

-- Inisialisasi tidak menimpa soal atau progres yang sudah disimpan di server.
-- INITIAL_DATA
notify pgrst, 'reload schema';
commit;

select u.email as admin,
       jsonb_array_length(m.body->'questions') as soal,
       (select count(*) from jsonb_object_keys(m.body->'passages')) as bacaan,
       exists(select 1 from public.toefl_progress p where p.user_id = o.user_id) as progres_admin
from toefl_private.owner o
join auth.users u on u.id = o.user_id
join public.toefl_material m on m.id = 1;
