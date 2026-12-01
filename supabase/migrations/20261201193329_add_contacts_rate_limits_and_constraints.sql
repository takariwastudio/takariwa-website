-- Migración sincronizada con Supabase (20261201193329)
update storage.buckets
set
  file_size_limit = 15728640,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'application/pdf'
  ]
where id = 'brief-uploads';

update storage.buckets
set
  file_size_limit = 5242880,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/svg+xml'
  ]
where id = 'client-logos';

update storage.buckets
set
  file_size_limit = 15728640,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif'
  ]
where id = 'project-images';

update storage.buckets
set
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif'
  ]
where id = 'blog-images';

alter table public.briefs add column if not exists notes text not null default '';
alter table public.posts add column if not exists updated_at timestamptz not null default now();
alter table public.projects alter column position set default 1;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'briefs_type_check' and conrelid = 'public.briefs'::regclass
  ) then
    alter table public.briefs
      add constraint briefs_type_check
      check (type in ('web', 'diseno', 'social', 'audiovisual'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'briefs_status_check' and conrelid = 'public.briefs'::regclass
  ) then
    alter table public.briefs
      add constraint briefs_status_check
      check (status in (
        'nuevo',
        'en_evaluacion',
        'propuesta_enviada',
        'propuesta_rechazada',
        'propuesta_aceptada',
        'trabajando',
        'entregado',
        'cancelado'
      ));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_category_check' and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_category_check
      check (category in ('diseño', 'desarrollo', 'audiovisual'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'posts_status_check' and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_status_check
      check (status in ('draft', 'published'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'posts_category_check' and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_category_check
      check (category in ('diseño', 'desarrollo', 'audiovisual', 'opinión', 'casos de estudio'));
  end if;
end $$;

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre text not null,
  telefono text not null,
  email text not null,
  mensaje text not null,
  status text not null default 'nuevo',
  notes text not null default '',
  constraint contacts_status_check check (status in ('nuevo', 'contactado', 'archivado'))
);

create index if not exists contacts_created_at_idx on public.contacts (created_at desc);
create index if not exists contacts_status_idx on public.contacts (status);

alter table public.contacts enable row level security;

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  reset_at timestamptz not null
);

create index if not exists rate_limits_reset_at_idx on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;
