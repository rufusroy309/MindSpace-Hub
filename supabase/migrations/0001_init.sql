-- Personal Knowledge Hub - Initial Schema & Row-Level Security
-- Step 1: Foundation (R1)
-- Matches tables specified in PRD.md

-- Enable pgcrypto for gen_random_uuid() (usually enabled by default on Supabase)
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  parent_id uuid references public.topics(id) on delete set null,
  name text not null check (char_length(trim(name)) > 0),
  slug text not null check (char_length(trim(slug)) > 0),
  icon text,
  colour text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  type text not null check (
    type in ('youtube', 'instagram', 'pdf_drive', 'pdf_upload', 'article', 'note')
  ),
  title text not null check (char_length(trim(title)) > 0),
  url text,
  file_path text,
  thumbnail_url text,
  note text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  constraint tags_owner_name_unique unique (owner_id, name)
);

create table if not exists public.resource_tags (
  resource_id uuid not null references public.resources(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (resource_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists topics_owner_id_idx on public.topics (owner_id);
create index if not exists topics_parent_id_idx on public.topics (parent_id);
create index if not exists topics_deleted_at_idx on public.topics (deleted_at);
create index if not exists topics_owner_parent_pos_idx
  on public.topics (owner_id, parent_id, position)
  where deleted_at is null;
create unique index if not exists topics_owner_parent_slug_active_idx
  on public.topics (owner_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), slug)
  where deleted_at is null;

create index if not exists resources_owner_id_idx on public.resources (owner_id);
create index if not exists resources_topic_id_idx on public.resources (topic_id);
create index if not exists resources_deleted_at_idx on public.resources (deleted_at);
create index if not exists resources_owner_created_at_idx
  on public.resources (owner_id, created_at desc)
  where deleted_at is null;

create index if not exists tags_owner_id_idx on public.tags (owner_id);
create index if not exists resource_tags_tag_id_idx on public.resource_tags (tag_id);

-- ---------------------------------------------------------------------------
-- Row-Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table public.topics enable row level security;
alter table public.resources enable row level security;
alter table public.tags enable row level security;
alter table public.resource_tags enable row level security;

-- Force RLS even for table owners in non-superuser contexts
alter table public.topics force row level security;
alter table public.resources force row level security;
alter table public.tags force row level security;
alter table public.resource_tags force row level security;

-- topics policies
drop policy if exists "topics_select_own" on public.topics;
create policy "topics_select_own"
  on public.topics for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "topics_insert_own" on public.topics;
create policy "topics_insert_own"
  on public.topics for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "topics_update_own" on public.topics;
create policy "topics_update_own"
  on public.topics for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "topics_delete_own" on public.topics;
create policy "topics_delete_own"
  on public.topics for delete
  to authenticated
  using (auth.uid() = owner_id);

-- resources policies
drop policy if exists "resources_select_own" on public.resources;
create policy "resources_select_own"
  on public.resources for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "resources_insert_own" on public.resources;
create policy "resources_insert_own"
  on public.resources for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "resources_update_own" on public.resources;
create policy "resources_update_own"
  on public.resources for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "resources_delete_own" on public.resources;
create policy "resources_delete_own"
  on public.resources for delete
  to authenticated
  using (auth.uid() = owner_id);

-- tags policies
drop policy if exists "tags_select_own" on public.tags;
create policy "tags_select_own"
  on public.tags for select
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "tags_insert_own" on public.tags;
create policy "tags_insert_own"
  on public.tags for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "tags_update_own" on public.tags;
create policy "tags_update_own"
  on public.tags for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "tags_delete_own" on public.tags;
create policy "tags_delete_own"
  on public.tags for delete
  to authenticated
  using (auth.uid() = owner_id);

-- resource_tags policies (must own both resource and tag)
drop policy if exists "resource_tags_select_own" on public.resource_tags;
create policy "resource_tags_select_own"
  on public.resource_tags for select
  to authenticated
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = auth.uid()
    )
    and exists (
      select 1 from public.tags t
      where t.id = tag_id and t.owner_id = auth.uid()
    )
  );

drop policy if exists "resource_tags_insert_own" on public.resource_tags;
create policy "resource_tags_insert_own"
  on public.resource_tags for insert
  to authenticated
  with check (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = auth.uid()
    )
    and exists (
      select 1 from public.tags t
      where t.id = tag_id and t.owner_id = auth.uid()
    )
  );

drop policy if exists "resource_tags_delete_own" on public.resource_tags;
create policy "resource_tags_delete_own"
  on public.resource_tags for delete
  to authenticated
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = auth.uid()
    )
    and exists (
      select 1 from public.tags t
      where t.id = tag_id and t.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Private Storage Bucket for PDFs up to 10 MB (R1 & R6)
-- Files are stored at path: <owner_id>/<resource_id-or-filename>.pdf
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pdfs',
  'pdfs',
  false,
  10485760, -- 10 MB in bytes
  array['application/pdf']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf'];

drop policy if exists "pdfs_select_own" on storage.objects;
create policy "pdfs_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pdfs_insert_own" on storage.objects;
create policy "pdfs_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pdfs_update_own" on storage.objects;
create policy "pdfs_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pdfs_delete_own" on storage.objects;
create policy "pdfs_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'pdfs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
