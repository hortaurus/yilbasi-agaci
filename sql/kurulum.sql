-- Yılbaşı ağacı testi: tablolar dışarıya kapalıdır, her şey aşağıdaki fonksiyonlardan geçer.
create table if not exists public.agac_trees (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  owner_name text not null,
  token_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.agac_questions (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.agac_trees on delete cascade,
  pos int not null,
  kind text not null check (kind in ('secmeli','yazili')),
  body text not null,
  options text[],
  correct int,
  unique (tree_id, pos)
);
create table if not exists public.agac_entries (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.agac_trees on delete cascade,
  name text not null,
  ornament text not null,
  client_id uuid not null,
  created_at timestamptz not null default now(),
  unique (tree_id, client_id)
);
create table if not exists public.agac_answers (
  entry_id uuid not null references public.agac_entries on delete cascade,
  question_id uuid not null references public.agac_questions on delete cascade,
  choice int,
  body text,
  ok boolean,
  primary key (entry_id, question_id)
);
create index if not exists agac_answers_q on public.agac_answers (question_id);

alter table public.agac_trees enable row level security;
alter table public.agac_questions enable row level security;
alter table public.agac_entries enable row level security;
alter table public.agac_answers enable row level security;
revoke all on public.agac_trees, public.agac_questions, public.agac_entries, public.agac_answers from public, anon, authenticated;

-- iç yardımcı: kod + gizli anahtar doğruysa ağacın id'si
create or replace function public.agac_owner_tree(p_code text, p_token text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  select id into v from public.agac_trees
   where code = p_code and token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex');
  if v is null then raise exception 'YETKI_YOK'; end if;
  return v;
end $$;

create or replace function public.agac_create(p_owner text, p_questions jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tree uuid; v_code text; v_token text; q jsonb; i int := 0;
  v_opts text[]; v_right text; v_body text; v_owner text := btrim(coalesce(p_owner,''));
begin
  if char_length(v_owner) not between 1 and 30 then raise exception 'ISIM_GECERSIZ'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) not between 3 and 15
    then raise exception 'SORU_SAYISI'; end if;
  if (select count(*) from public.agac_trees where created_at > now() - interval '1 hour') >= 100
    then raise exception 'YOGUNLUK'; end if;
  v_code := substr(md5(gen_random_uuid()::text), 1, 8);
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.agac_trees (code, owner_name, token_hash)
    values (v_code, v_owner, encode(sha256(convert_to(v_token,'UTF8')),'hex')) returning id into v_tree;
  for q in select value from jsonb_array_elements(p_questions) loop
    i := i + 1;
    v_body := btrim(coalesce(q->>'body',''));
    if char_length(v_body) not between 1 and 160 then raise exception 'SORU_GECERSIZ'; end if;
    if q->>'kind' = 'yazili' then
      insert into public.agac_questions (tree_id,pos,kind,body) values (v_tree,i,'yazili',v_body);
    else
      if jsonb_typeof(q->'options') is distinct from 'array' then raise exception 'SIK_GECERSIZ'; end if;
      v_right := btrim(q->'options'->>((q->>'correct')::int));
      -- şıklar kayıtta karıştırılır; sıradan doğru cevap anlaşılmaz
      select array_agg(btrim(value) order by random()) into v_opts from jsonb_array_elements_text(q->'options');
      if v_right is null or coalesce(array_length(v_opts,1),0) not between 2 and 6
         or exists (select 1 from unnest(v_opts) o where char_length(o) not between 1 and 80)
         or (select count(distinct o) from unnest(v_opts) o) <> array_length(v_opts,1)
        then raise exception 'SIK_GECERSIZ'; end if;
      insert into public.agac_questions (tree_id,pos,kind,body,options,correct)
        values (v_tree,i,'secmeli',v_body,v_opts,array_position(v_opts,v_right)-1);
    end if;
  end loop;
  return jsonb_build_object('code',v_code,'token',v_token);
end $$;

create or replace function public.agac_tree(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('owner', t.owner_name,
    'total', (select count(*) from public.agac_questions where tree_id = t.id),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'ornament',s.ornament,'right',s.r,'pending',s.p)
                       order by s.r desc, s.created_at)
      from (select e.id, e.name, e.ornament, e.created_at,
                   count(*) filter (where a.ok) r,
                   count(*) filter (where a.entry_id is not null and a.ok is null) p
            from public.agac_entries e left join public.agac_answers a on a.entry_id = e.id
            where e.tree_id = t.id group by e.id) s), '[]'::jsonb))
  from public.agac_trees t where t.code = p_code
$$;

create or replace function public.agac_quiz(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('owner', t.owner_name, 'questions',
    (select jsonb_agg(jsonb_build_object('id',q.id,'kind',q.kind,'body',q.body,'options',q.options) order by q.pos)
       from public.agac_questions q where q.tree_id = t.id))
  from public.agac_trees t where t.code = p_code
$$;

-- p_answers: { "<soru id>": şık numarası | "yazılı cevap" }
create or replace function public.agac_submit(p_code text, p_name text, p_ornament text, p_client uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid; v_entry uuid; q record; a jsonb; v_text text; v_name text := btrim(coalesce(p_name,''));
begin
  select id into v_tree from public.agac_trees where code = p_code for update;
  if v_tree is null then raise exception 'AGAC_YOK'; end if;
  if char_length(v_name) not between 1 and 24 then raise exception 'ISIM_GECERSIZ'; end if;
  if p_ornament is null or p_ornament not in ('nar','mandalina','cay','simit','kestane','kedi','kure','tombala')
    then raise exception 'SUS_GECERSIZ'; end if;
  if exists (select 1 from public.agac_entries where tree_id = v_tree and client_id = p_client)
    then raise exception 'ZATEN_COZDU'; end if;
  if (select count(*) from public.agac_entries where tree_id = v_tree) >= 200 then raise exception 'AGAC_DOLU'; end if;
  insert into public.agac_entries (tree_id,name,ornament,client_id)
    values (v_tree,v_name,p_ornament,p_client) returning id into v_entry;
  for q in select * from public.agac_questions where tree_id = v_tree loop
    a := p_answers -> q.id::text;
    if a is null then raise exception 'EKSIK_CEVAP'; end if;
    if q.kind = 'secmeli' then
      if jsonb_typeof(a) <> 'number' then raise exception 'EKSIK_CEVAP'; end if;
      insert into public.agac_answers values (v_entry, q.id, (a #>> '{}')::int, null, (a #>> '{}')::int = q.correct);
    else
      v_text := btrim(a #>> '{}');
      if char_length(v_text) not between 1 and 200 then raise exception 'EKSIK_CEVAP'; end if;
      insert into public.agac_answers values (v_entry, q.id, null, v_text, null);
    end if;
  end loop;
  return jsonb_build_object('id', v_entry);
end $$;

create or replace function public.agac_admin(p_code text, p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := public.agac_owner_tree(p_code, p_token);
begin
  return public.agac_tree(p_code) || jsonb_build_object(
    'questions', (select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'body',body,'options',options,'correct',correct) order by pos)
                    from public.agac_questions where tree_id = v),
    'answers', coalesce((select jsonb_agg(jsonb_build_object('entry',a.entry_id,'question',a.question_id,'choice',a.choice,'body',a.body,'ok',a.ok) order by e.created_at)
                    from public.agac_answers a join public.agac_entries e on e.id = a.entry_id where e.tree_id = v), '[]'::jsonb));
end $$;

create or replace function public.agac_review(p_code text, p_token text, p_entry uuid, p_question uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := public.agac_owner_tree(p_code, p_token);
begin
  update public.agac_answers a set ok = p_ok
    from public.agac_questions q
   where a.entry_id = p_entry and a.question_id = p_question and q.id = a.question_id
     and q.tree_id = v and q.kind = 'yazili';
end $$;

create or replace function public.agac_delete_entry(p_code text, p_token text, p_entry uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := public.agac_owner_tree(p_code, p_token);
begin delete from public.agac_entries where id = p_entry and tree_id = v; end $$;

create or replace function public.agac_delete_tree(p_code text, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := public.agac_owner_tree(p_code, p_token);
begin delete from public.agac_trees where id = v; end $$;

revoke all on function public.agac_owner_tree(text,text) from public, anon, authenticated;
grant execute on function public.agac_create(text,jsonb), public.agac_tree(text), public.agac_quiz(text),
  public.agac_submit(text,text,text,uuid,jsonb), public.agac_admin(text,text),
  public.agac_review(text,text,uuid,uuid,boolean), public.agac_delete_entry(text,text,uuid),
  public.agac_delete_tree(text,text) to anon;
