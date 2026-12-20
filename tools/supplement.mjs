import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (file) => JSON.parse(readFileSync("data/" + file + ".json", "utf8"));
const source = new Map(read("seed").questions.map((q) => [q.id, q]));
const additions = read("supplement");
const meanings = read("structure-id");
const changes = Object.entries(additions).map(([id, { corrected, ...patch }]) => {
  const original = source.get(id);
  if (!original) throw Error("Unknown question " + id);
  if (corrected) patch.options = original.options.map((o, i) => ("ABCD"[i] === original.key ? corrected : o));
  const { key, options, stem, script, group, sec, topic } = original;
  return { id, match: { key, options, stem, script, group, sec, topic }, patch };
});
const byId = new Map(changes.map((x) => [x.id, x]));
export function supplement(q) {
  const meaning = meanings[q.id];
  if (meaning && !q.translation && q.sec === "S" && q.stem===source.get(q.id)?.stem)
    q = {...q,translation:meaning};
  const change = byId.get(q.id);
  if (!change || q.audio || q.context || q.reasons || q.adapted) return q;
  if (Object.entries(change.match).some(([k, v]) => JSON.stringify(q[k]) !== JSON.stringify(v))) return q;
  const result = { ...q, ...change.patch };
  if (q.note) result.note = q.note;
  if (q.evidence) result.evidence = q.evidence;
  return result;
}
export function upgrade() {
  const payload = changes.map((c) => JSON.stringify(c).replaceAll("'", "''")).join(",\n");
  return readFileSync("supabase/reports.sql", "utf8").replace(
    "commit;",
    () => `
set local standard_conforming_strings = on;
lock table public.toefl_material in share row exclusive mode;
with updates as (
 select value->>'id' as id, value->'match' as expected, value->'patch' as patch
 from jsonb_array_elements('[${payload}]'::jsonb)
), revised as (
 select jsonb_agg(case when u.id is not null and q @> expected
   and q->'options'=expected->'options' and coalesce(q->>'audio','')='' and coalesce(q->>'context','')=''
   and not (q ? 'reasons' or q ? 'adapted')
   then q || (patch - (case when coalesce(q->>'note','')<>'' then 'note' else '' end)
                   - (case when coalesce(q->>'evidence','')<>'' then 'evidence' else '' end))
   else q end order by pos) as questions
 from public.toefl_material m cross join lateral jsonb_array_elements(m.body->'questions') with ordinality t(q,pos)
 left join updates u on u.id=q->>'id' where m.id=1
)
update public.toefl_material m set body=jsonb_set(body,'{questions}',r.questions), rev=rev+1
from revised r where m.id=1 and r.questions is not null and r.questions <> m.body->'questions';
commit;
select count(*) filter (where q->>'sec'='L' and (coalesce(q->>'script','')<>'' or coalesce(q->>'audio','')<>'')) as listening_siap,
count(*) filter(where q->>'adapted'='true') as naskah_latihan,
count(*) filter(where jsonb_array_length(q->'reasons')=4) as pembahasan
from public.toefl_material m, jsonb_array_elements(body->'questions') q where m.id=1;`,
  );
}
export function learningUpgrade() {
  // Only fill missing translations of original questions. Keep teachers' edits.
  const payload = Object.entries(meanings).map(([id, translation]) =>
    JSON.stringify({id, stem:source.get(id).stem,translation}).replaceAll("'", "''")
  ).join(",\n");
  return readFileSync("supabase/admin.sql","utf8").replace("commit;", () => `
set local standard_conforming_strings = on;
lock table public.toefl_material in share row exclusive mode;
with meanings as (
  select value->>'id' as id,value->>'stem' as stem,value->'translation' as translation
  from jsonb_array_elements('[${payload}]'::jsonb)
), revised as (
  select jsonb_agg(case when t.id is not null and coalesce(q->>'translation','')=''
    then jsonb_set(q,'{translation}',t.translation) else q end order by pos) as questions
  from public.toefl_material m cross join lateral jsonb_array_elements(m.body->'questions') with ordinality a(q,pos)
  left join meanings t on q->>'id'=t.id and q->>'stem'=t.stem and q->>'sec'='S'
  where m.id=1
)
update public.toefl_material m set body=jsonb_set(body,'{questions}',r.questions),rev=rev+1
from revised r where m.id=1 and r.questions is not null and r.questions<>m.body->'questions';
commit;`) + `
select count(*) filter(where q->>'sec'='S' and coalesce(q->>'translation','')<>'') as terjemahan_structure,
       count(*) filter(where jsonb_array_length(q->'reasons')=4) as pembahasan
from public.toefl_material m, jsonb_array_elements(body->'questions') q where m.id=1;`;
}

if (import.meta.main) {
  mkdirSync("work", { recursive: true });
  writeFileSync("work/upgrade.sql", upgrade());
  writeFileSync("work/learning.sql", learningUpgrade());
  console.log("work/upgrade.sql dan work/learning.sql siap");
}
