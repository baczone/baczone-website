-- BacZone teacher backend. Paste all of this in Supabase > SQL Editor > Run.

create table if not exists public.teachers (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  subject text not null,
  grades text[] not null default '{}',
  photo_url text,
  cover_url text,
  created_at timestamptz not null default now()
);

-- private details: only the teacher can read them (you can see them in the Supabase dashboard)
create table if not exists public.teacher_private (
  id uuid primary key references auth.users(id) on delete cascade,
  age int,
  phone text,
  id_card_path text
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  title text not null,
  description text,
  price numeric not null check (price > 0),
  subject text not null,
  grade text not null,
  image_url text,
  chapters jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table public.teachers enable row level security;
alter table public.teacher_private enable row level security;
alter table public.courses enable row level security;

create policy "teachers readable by all" on public.teachers for select using (true);
create policy "teacher inserts self" on public.teachers for insert with check (auth.uid() = id);
create policy "teacher updates self" on public.teachers for update using (auth.uid() = id);

create policy "private readable by owner" on public.teacher_private for select using (auth.uid() = id);
create policy "private inserted by owner" on public.teacher_private for insert with check (auth.uid() = id);
create policy "private updated by owner" on public.teacher_private for update using (auth.uid() = id);

create policy "courses readable by all" on public.courses for select using (true);
create policy "teacher adds own course" on public.courses for insert with check (auth.uid() = teacher_id);
create policy "teacher edits own course" on public.courses for update using (auth.uid() = teacher_id);
create policy "teacher deletes own course" on public.courses for delete using (auth.uid() = teacher_id);

-- storage: public images, private ID cards
insert into storage.buckets (id, name, public) values ('site-images', 'site-images', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('teacher-ids', 'teacher-ids', false) on conflict (id) do nothing;

create policy "images readable by all" on storage.objects for select using (bucket_id = 'site-images');
create policy "teacher uploads own images" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "teacher replaces own images" on storage.objects for update to authenticated
  using (bucket_id = 'site-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "teacher uploads own id" on storage.objects for insert to authenticated
  with check (bucket_id = 'teacher-ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "teacher replaces own id" on storage.objects for update to authenticated
  using (bucket_id = 'teacher-ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "teacher reads own id" on storage.objects for select to authenticated
  using (bucket_id = 'teacher-ids' and (storage.foldername(name))[1] = auth.uid()::text);
