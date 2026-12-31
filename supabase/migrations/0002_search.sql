-- Personal Knowledge Hub - Full-Text Search & Indexes
-- Step 4: Search and safety (R8, R9)
-- Safe to run multiple times (idempotent)

-- ---------------------------------------------------------------------------
-- Search indexes
-- ---------------------------------------------------------------------------

-- GIN index on resources title + note for fast full-text search (R8)
create index if not exists resources_fts_idx
  on public.resources
  using gin (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(note, '')
    )
  )
  where deleted_at is null;

create index if not exists tags_owner_name_lower_idx
  on public.tags (owner_id, lower(name));

create index if not exists topics_owner_name_lower_idx
  on public.topics (owner_id, lower(name))
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- search_resources RPC (SECURITY INVOKER -> strictly enforces RLS)
-- Searches titles, notes, tags, and topic names (including ancestor topics)
-- Supports combined Type, Topic (with nested subtopics via recursive CTE),
-- and Tag filters (R9).
-- ---------------------------------------------------------------------------

drop function if exists public.search_resources(text, text, text, uuid);

create or replace function public.search_resources(
  search_query text default null,
  filter_type text default null,
  filter_topic text default null, -- null = all, 'inbox' = topic_id IS NULL, or uuid text
  filter_tag_id uuid default null
)
returns table (
  id uuid,
  owner_id uuid,
  topic_id uuid,
  type text,
  title text,
  url text,
  file_path text,
  thumbnail_url text,
  note text,
  created_at timestamptz,
  deleted_at timestamptz,
  rank real
)
language sql
stable
security invoker
as $$
  with recursive
  -- Expand selected topic into itself + all nested active descendant subtopics
  topic_subtree as (
    select t.id
    from public.topics t
    where filter_topic is not null
      and filter_topic <> ''
      and filter_topic <> 'all'
      and filter_topic <> 'inbox'
      and t.id::text = filter_topic
      and t.deleted_at is null
    union all
    select child.id
    from public.topics child
    inner join topic_subtree parent on child.parent_id = parent.id
    where child.deleted_at is null
  ),
  -- Map each active topic to all of its ancestor names (so searching "Learning"
  -- also matches resources nested inside Learning -> AI -> LLM)
  topic_ancestors as (
    select t.id as topic_id, t.id as ancestor_id, t.parent_id, t.name
    from public.topics t
    where t.deleted_at is null
    union all
    select ta.topic_id, p.id as ancestor_id, p.parent_id, p.name
    from topic_ancestors ta
    inner join public.topics p on p.id = ta.parent_id
    where p.deleted_at is null
  ),
  params as (
    select
      nullif(trim(coalesce(search_query, '')), '') as q,
      case
        when nullif(trim(coalesce(search_query, '')), '') is not null
          then websearch_to_tsquery('english', trim(search_query))
        else null
      end as tsq
  )
  select
    r.id,
    r.owner_id,
    r.topic_id,
    r.type,
    r.title,
    r.url,
    r.file_path,
    r.thumbnail_url,
    r.note,
    r.created_at,
    r.deleted_at,
    case
      when p.q is null then 0::real
      else (
        ts_rank(
          to_tsvector('english', coalesce(r.title, '') || ' ' || coalesce(r.note, '')),
          p.tsq
        )
        + case when r.title ilike '%' || p.q || '%' then 1.0 else 0.0 end
      )::real
    end as rank
  from public.resources r
  cross join params p
  where r.deleted_at is null
    -- Type filter
    and (
      filter_type is null
      or filter_type = ''
      or filter_type = 'all'
      or r.type = filter_type
    )
    -- Topic filter (including nested subtopics via recursive CTE, or inbox)
    and (
      filter_topic is null
      or filter_topic = ''
      or filter_topic = 'all'
      or (filter_topic = 'inbox' and r.topic_id is null)
      or (
        filter_topic <> 'inbox'
        and r.topic_id in (select id from topic_subtree)
      )
    )
    -- Tag filter
    and (
      filter_tag_id is null
      or exists (
        select 1
        from public.resource_tags rt
        where rt.resource_id = r.id
          and rt.tag_id = filter_tag_id
      )
    )
    -- Full-text + substring search across title, note, tags, and topic/ancestor names
    and (
      p.q is null
      or to_tsvector('english', coalesce(r.title, '') || ' ' || coalesce(r.note, '')) @@ p.tsq
      or r.title ilike '%' || p.q || '%'
      or coalesce(r.note, '') ilike '%' || p.q || '%'
      or exists (
        select 1
        from public.resource_tags rt
        inner join public.tags tg on tg.id = rt.tag_id
        where rt.resource_id = r.id
          and tg.name ilike '%' || p.q || '%'
      )
      or exists (
        select 1
        from topic_ancestors ta
        where ta.topic_id = r.topic_id
          and ta.name ilike '%' || p.q || '%'
      )
    )
  order by rank desc, r.created_at desc
  limit 200;
$$;
