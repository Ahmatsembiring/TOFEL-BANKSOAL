-- Jalankan sekali di SQL Editor setelah setup TOEFL. Aman dijalankan ulang.
begin;

create table if not exists toefl_private.activity (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor uuid references auth.users(id) on delete set null,
  target uuid references auth.users(id) on delete set null,
  kind text not null,
  device text,
  section text,
  bucket bigint
);
alter table toefl_private.activity enable row level security;
revoke all on toefl_private.activity from public, anon, authenticated;
create index if not exists activity_recent on toefl_private.activity(occurred_at desc, id desc);
create index if not exists activity_target on toefl_private.activity(target,occurred_at desc);
create unique index if not exists activity_reports on toefl_private.activity(actor, kind, device, bucket)
  where bucket is not null;

-- Keputusan lama hanya menyimpan status terbaru. Jangan merekayasa riwayat sebelumnya.
insert into toefl_private.activity(occurred_at,actor,target,kind)
select d.decided_at,o.user_id,d.user_id,d.status
from toefl_private.decisions d cross join toefl_private.owner o
where not exists(select 1 from toefl_private.activity a where a.target = d.user_id);

create or replace function toefl_private.device_type() returns text
language sql stable set search_path = '' as $$
  select case
    when agent ~* 'ipad|tablet|android(?!.*mobile)' then 'Tablet'
    when agent ~* 'mobile|iphone|android' then 'HP'
    when agent ~* 'windows|macintosh|linux|cros' then 'Desktop'
    else 'Lainnya' end
  from (select nullif(current_setting('request.headers',true),'')::jsonb ->> 'user-agent' as agent) h
$$;

create or replace function toefl_private.capture_event() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  event_kind text;
  affected uuid;
  part text;
  last_result jsonb;
begin
  if tg_table_name = 'decisions' then
    if tg_op = 'UPDATE' and old.status = new.status then return new; end if;
    event_kind := new.status;
    affected := new.user_id;
  elsif tg_table_name = 'toefl_material' then
    event_kind := 'material';
  else
    if new.body #>> '{run,id}' is not null and
       (tg_op = 'INSERT' or (old.body #>> '{run,id}') is distinct from (new.body #>> '{run,id}')) then
      -- Melanjutkan sesi dari daftar jeda tidak memulai latihan baru.
      if tg_op = 'UPDATE' and old.body->'paused' @> jsonb_build_array(
        jsonb_build_object('id',new.body #>> '{run,id}')
      ) then return new; end if;
      event_kind := case when new.body #>> '{run,exam}' = 'true' then 'exam_start' else 'practice_start' end;
    elsif tg_op = 'UPDATE' and old.body #>> '{run,id}' is not null
          and new.body #>> '{run,id}' is null then
      last_result := new.body #> '{history,-1}';
      if (last_result->>'id') is distinct from (old.body #>> '{run,id}') then return new; end if;
      event_kind := case when old.body #>> '{run,exam}' = 'true' then 'exam_end' else 'practice_end' end;
      if last_result #>> '{items,0,sec}' in ('L','S','R')
        and last_result #>> '{items,0,sec}' = last_result #>> '{items,-1,sec}' then
        part := last_result #>> '{items,0,sec}';
      end if;
    else
      return new;
    end if;
  end if;
  insert into toefl_private.activity(actor,target,kind,device,section)
    values(auth.uid(),affected,event_kind,toefl_private.device_type(),part);
  return new;
end $$;

create or replace trigger toefl_decision_log after insert or update on toefl_private.decisions
  for each row execute function toefl_private.capture_event();
create or replace trigger toefl_material_log after update of body on public.toefl_material
  for each row execute function toefl_private.capture_event();
create or replace trigger toefl_progress_log after insert or update of body on public.toefl_progress
  for each row execute function toefl_private.capture_event();

-- Hanya sinyal dari aplikasi. Identitas, waktu dan kategori perangkat ditentukan di server.
create or replace function toefl_private.report(event_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  slot bigint;
begin
  if event_kind is null or event_kind not in ('opened','load_error','save_error','audio_error')
     or toefl_private.access_status() not in ('approved','admin') then
    raise exception 'Aktivitas tidak valid' using errcode = '42501';
  end if;
  slot := case when event_kind='opened' then (now() at time zone 'Asia/Jakarta')::date - date '2000-01-01'
               else floor(extract(epoch from now())/3600)::bigint end;
  insert into toefl_private.activity(actor,kind,device,bucket)
    values(auth.uid(),event_kind,toefl_private.device_type(),slot) on conflict do nothing;
end $$;

-- Supabase dapat menonaktifkan penyimpanan audit Auth di Postgres.
do $install$
begin
  if to_regclass('auth.audit_log_entries') is not null
     and has_table_privilege(to_regclass('auth.audit_log_entries'),'select') then
    execute $view$
      create or replace view toefl_private.auth_events as
      select id::text as ref, created_at as happened, payload->>'actor_id' as actor,
             payload->>'action' as kind
      from auth.audit_log_entries
      where payload->>'action' in ('login','logout') and created_at is not null
    $view$;
  else
    execute 'create or replace view toefl_private.auth_events as
      select null::text ref,null::timestamptz happened,null::text actor,null::text kind where false';
  end if;
end $install$;

create or replace view toefl_private.events as
  select 'app-' || a.id::text as ref, a.occurred_at as happened, a.kind, a.actor,
    a.target, a.device, a.section from toefl_private.activity a
  union all
  select 'signup-' || u.id::text, u.created_at, 'signup', u.id, null, null, null
    from auth.users u where u.deleted_at is null and u.email is not null
  union all
  select 'auth-' || a.ref, a.happened, a.kind, u.id, null, null, null
    from toefl_private.auth_events a join auth.users u on u.id::text=a.actor
  union all
  select 'last-' || u.id::text, u.last_sign_in_at, 'login', u.id, null, null, null
    from auth.users u where u.deleted_at is null and u.last_sign_in_at is not null
      and not exists (select 1 from toefl_private.auth_events a where a.actor=u.id::text
        and a.kind='login' and a.happened >= u.last_sign_in_at - interval '1 minute');
revoke all on toefl_private.events, toefl_private.auth_events from public, anon, authenticated;

create or replace function toefl_private.admin_report(
  overview boolean, search_email text, category text, start_day date, end_day date, page_no int
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  summary jsonb := '{}'::jsonb;
  logs jsonb;
  page_size int := case when overview then 5 else 20 end;
begin
  if toefl_private.access_status() <> 'admin' then
    raise exception 'Khusus admin' using errcode = '42501';
  end if;
  if overview then
    with people as (
      select u.id, d.status from auth.users u
      left join toefl_private.decisions d on d.user_id=u.id
      where u.deleted_at is null and u.email is not null and u.id <> auth.uid()
    ), week as (
      select today-i as day from generate_series(6,0,-1) i
    ), active as (
      select (e.happened at time zone 'Asia/Jakarta')::date as day, count(distinct e.actor) as n
      from toefl_private.events e join people p on p.id=e.actor
      where e.kind in ('opened','login','practice_start','practice_end','exam_start','exam_end')
        and e.happened >= ((today-6)::timestamp at time zone 'Asia/Jakarta') group by 1
    )
    select jsonb_build_object('total',count(*),'pending',count(*) filter(where status is null),
      'approved',count(*) filter(where status='approved'),
      'questions',(select jsonb_array_length(body->'questions') from public.toefl_material where id=1),
      'week',(select jsonb_agg(jsonb_build_object('day',w.day,'count',coalesce(a.n,0)) order by w.day)
              from week w left join active a on w.day=a.day))
    into summary from people;
  end if;
  with filtered as (
    select e.ref,e.happened,e.kind,e.device,e.section,u.email as actor,t.email as target
    from toefl_private.events e
    left join auth.users u on u.id=e.actor
    left join auth.users t on t.id=e.target
    where (start_day is null or e.happened >= (start_day::timestamp at time zone 'Asia/Jakarta'))
      and (end_day is null or e.happened < ((end_day+1)::timestamp at time zone 'Asia/Jakarta'))
      and (coalesce(search_email,'')='' or strpos(lower(u.email),lower(search_email))>0
           or strpos(lower(t.email),lower(search_email))>0)
      and (coalesce(category,'')='' or category=e.kind
        or (category='errors' and e.kind in ('load_error','save_error','audio_error')))
  ), page as (
    select * from filtered order by happened desc,ref desc limit page_size
    offset (greatest(page_no,0)::bigint*page_size)
  )
  select jsonb_build_object('totalEvents',(select count(*) from filtered),
    'rows',coalesce(jsonb_agg(to_jsonb(p) order by happened desc,ref desc),'[]'::jsonb))
  into logs from page p;
  return logs || summary;
end $$;

create or replace function public.toefl_report(event_kind text) returns void
  language sql security invoker set search_path = '' as $$
    select toefl_private.report(event_kind)
$$;
create or replace function public.toefl_admin(
  overview boolean default true, search_email text default '', category text default '',
  start_day date default null, end_day date default null, page_no int default 0
) returns jsonb language sql stable security invoker set search_path = '' as $$
  select toefl_private.admin_report(overview,search_email,category,start_day,end_day,page_no)
$$;
revoke execute on function toefl_private.device_type(), toefl_private.capture_event(),
  toefl_private.report(text), public.toefl_report(text), toefl_private.admin_report(boolean,text,text,date,date,int),
  public.toefl_admin(boolean,text,text,date,date,int) from public,anon,authenticated;
grant execute on function toefl_private.report(text), public.toefl_report(text),
  toefl_private.admin_report(boolean,text,text,date,date,int), public.toefl_admin(boolean,text,text,date,date,int)
  to authenticated;
notify pgrst, 'reload schema';
commit;
select 'Dashboard admin siap' as hasil;
