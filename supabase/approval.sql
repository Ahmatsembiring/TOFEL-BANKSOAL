-- Proyek TOEFL yang sudah aktif. Tidak mengubah akun, verifikasi email, atau keputusan sebelumnya.
begin;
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
revoke execute on function toefl_private.manage_members(uuid,text) from public, anon;
grant execute on function toefl_private.manage_members(uuid,text) to authenticated;
commit;
select 'Persetujuan admin siap' as hasil;
