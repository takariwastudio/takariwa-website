-- Esquema canónico completo de Takariwa Studio (sincronizado con migraciones en supabase/migrations/)

-- 1. Briefs comerciales (escritura solo vía Server Actions con service_role)
create table if not exists public.briefs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null default 'web',
  empresa text not null,
  contacto text,
  email text,
  status text not null default 'nuevo',
  notes text not null default '',
  data jsonb not null,
  constraint briefs_type_check check (type in ('web', 'diseno', 'social', 'audiovisual')),
  constraint briefs_status_check check (status in (
    'nuevo',
    'en_evaluacion',
    'propuesta_enviada',
    'propuesta_rechazada',
    'propuesta_aceptada',
    'trabajando',
    'entregado',
    'cancelado'
  ))
);

create index if not exists briefs_created_at_idx on public.briefs (created_at desc);
create index if not exists briefs_status_idx on public.briefs (status);
create index if not exists briefs_type_idx on public.briefs (type);

alter table public.briefs enable row level security;

-- 2. Leads de contacto desde la web (solo accesible vía service_role)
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

-- 3. Clientes del marquee público
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  logo_url text not null,
  website_url text
);

create index if not exists clients_created_at_idx on public.clients (created_at asc);

alter table public.clients enable row level security;

drop policy if exists "Cualquiera puede leer clientes" on public.clients;
create policy "Cualquiera puede leer clientes"
  on public.clients for select
  to anon
  using (true);

-- 4. Proyectos de portafolio (/trabajos y home)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null unique,
  title text not null,
  tag text not null,
  category text not null,
  hero_image_url text not null,
  paragraph_1 text not null default '',
  paragraph_2 text not null default '',
  services text[] not null default '{}',
  video_urls text[] not null default '{}',
  position integer default 1,
  constraint projects_category_check check (category in ('diseño', 'desarrollo', 'audiovisual'))
);

create index if not exists projects_position_idx on public.projects (position asc);
create index if not exists projects_category_idx on public.projects (category);

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_id uuid not null references public.projects (id) on delete cascade,
  image_url text not null
);

create index if not exists project_images_project_id_idx on public.project_images (project_id);

alter table public.projects enable row level security;
alter table public.project_images enable row level security;

drop policy if exists "Cualquiera puede leer proyectos" on public.projects;
create policy "Cualquiera puede leer proyectos"
  on public.projects for select
  to anon
  using (true);

drop policy if exists "Cualquiera puede leer imágenes de proyectos" on public.project_images;
create policy "Cualquiera puede leer imágenes de proyectos"
  on public.project_images for select
  to anon
  using (true);

-- 5. Blog (/blog)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  cover_image_url text,
  content text not null default '',
  category text not null,
  author text not null default 'Takariwa Studio',
  status text not null default 'draft',
  constraint posts_status_check check (status in ('draft', 'published')),
  constraint posts_category_check check (category in ('diseño', 'desarrollo', 'audiovisual', 'opinión', 'casos de estudio'))
);

create index if not exists posts_published_at_idx on public.posts (published_at desc);
create index if not exists posts_status_idx on public.posts (status);

alter table public.posts enable row level security;

drop policy if exists "Cualquiera puede leer posts publicados" on public.posts;
create policy "Cualquiera puede leer posts publicados"
  on public.posts for select
  to anon
  using (status = 'published');

-- 6. Rate-limiting distribuido (solo accesible vía service_role)
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  reset_at timestamptz not null
);

create index if not exists rate_limits_reset_at_idx on public.rate_limits (reset_at);
alter table public.rate_limits enable row level security;

-- 7. Buckets de Storage (subidas gestionadas desde servidor / Signed Upload URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('brief-uploads', 'brief-uploads', true, 15728640, array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','application/pdf']),
  ('client-logos', 'client-logos', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif','image/svg+xml']),
  ('project-images', 'project-images', true, 15728640, array['image/jpeg','image/png','image/webp','image/gif','image/avif']),
  ('blog-images', 'blog-images', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
