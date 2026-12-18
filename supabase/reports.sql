begin;
create table if not exists public.toefl_issues (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id text not null check (length(question_id) between 1 and 100),
  category text not null check (category in ('Kunci jawaban','Teks atau pilihan','Audio','Pembahasan','Lainnya')),
  detail text not null check (length(trim(detail)) between 1 and 800),
  created_at timestamptz not null default now(),
  resolved boolean not null default false
);
create unique index if not exists one_open_issue on public.toefl_issues(reporter,question_id,category) where not resolved;
alter table public.toefl_issues enable row level security;
revoke all on public.toefl_issues from public,anon,authenticated;
grant insert(question_id,category,detail),select,update(resolved) on public.toefl_issues to authenticated;
drop policy if exists file_issue on public.toefl_issues;
create policy file_issue on public.toefl_issues for insert to authenticated
with check (reporter=(select auth.uid()) and (select toefl_private.access_status()) in ('admin','approved')
  and exists(select 1 from public.toefl_material m where m.id=1 and
    (m.body->'questions') @> jsonb_build_array(jsonb_build_object('id',question_id))));
drop policy if exists read_issues on public.toefl_issues;
create policy read_issues on public.toefl_issues for select to authenticated
using ((select toefl_private.access_status())='admin');
drop policy if exists manage_issues on public.toefl_issues;
create policy manage_issues on public.toefl_issues for update to authenticated
using ((select toefl_private.access_status())='admin') with check ((select toefl_private.access_status())='admin');
notify pgrst, 'reload schema';
commit;
