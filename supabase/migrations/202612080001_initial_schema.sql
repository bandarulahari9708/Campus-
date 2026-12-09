-- CampusSaathi Initial Database Schema, RLS Policies, Triggers & Storage
-- Follows Supabase PostgreSQL security & performance best practices.

-- 1. Private schema for security-definer helpers (never exposed via PostgREST)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 2. Reusable updated_at trigger function
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  college_name text not null default '',
  department text not null default '',
  study_year text not null default '',
  student_id text not null default '',
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_email_idx on public.profiles (email);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Prevent authenticated clients from escalating their own role
create or replace function private.prevent_role_self_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and (select auth.uid()) is not null then
    raise exception 'Role changes are not permitted from client requests.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function private.prevent_role_self_escalation();

-- Helper function to check admin role without RLS recursion
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = (select auth.uid())),
    false
  );
$$;

grant execute on function private.is_admin() to authenticated;

-- Automatically create a student profile on auth.users signup (ignores any client-passed role)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    email,
    college_name,
    department,
    study_year,
    student_id,
    role
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1)),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'college_name', ''),
    coalesce(new.raw_user_meta_data ->> 'department', ''),
    coalesce(new.raw_user_meta_data ->> 'study_year', ''),
    coalesce(new.raw_user_meta_data ->> 'student_id', ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;

create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

create policy "profiles_insert_own_student"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id and role = 'student');

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 4. Complaints table + unique complaint number generator
create sequence if not exists public.complaint_number_seq start 1001;

create or replace function private.generate_complaint_number()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.complaint_number is null or length(trim(new.complaint_number)) = 0 then
    new.complaint_number := 'CS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.complaint_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_number text unique not null default '',
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  category text not null check (category in (
    'Hostel', 'Water', 'Electricity', 'Wi-Fi',
    'Classroom', 'Food', 'Cleanliness', 'Transportation', 'Other'
  )),
  description text not null check (char_length(trim(description)) >= 10),
  ai_summary text,
  image_url text,
  location text not null check (char_length(trim(location)) >= 2),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'resolved')),
  admin_notes text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists complaints_user_id_idx on public.complaints (user_id);
create index if not exists complaints_status_idx on public.complaints (status);
create index if not exists complaints_category_idx on public.complaints (category);
create index if not exists complaints_created_at_idx on public.complaints (created_at desc);

drop trigger if exists complaints_generate_number on public.complaints;
create trigger complaints_generate_number
  before insert on public.complaints
  for each row execute function private.generate_complaint_number();

drop trigger if exists complaints_set_updated_at on public.complaints;
create trigger complaints_set_updated_at
  before update on public.complaints
  for each row execute function private.set_updated_at();

alter table public.complaints enable row level security;

create policy "complaints_select_own_or_admin"
  on public.complaints for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "complaints_insert_own"
  on public.complaints for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and admin_notes is null
  );

create policy "complaints_update_admin_only"
  on public.complaints for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "complaints_delete_own_pending_or_admin"
  on public.complaints for delete
  to authenticated
  using (
    ((select auth.uid()) = user_id and status = 'pending')
    or (select private.is_admin())
  );

-- 5. Study Notes table
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 2),
  subject text not null check (subject in (
    'Mathematics', 'Physics', 'Programming', 'Data Structures',
    'Computer Networks', 'Engineering Graphics', 'English'
  )),
  description text not null default '',
  file_url text not null,
  file_name text,
  file_size_bytes bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notes_subject_idx on public.notes (subject);
create index if not exists notes_uploaded_by_idx on public.notes (uploaded_by);
create index if not exists notes_created_at_idx on public.notes (created_at desc);

alter table public.notes enable row level security;

create policy "notes_select_authenticated"
  on public.notes for select
  to authenticated
  using (true);

create policy "notes_insert_own"
  on public.notes for insert
  to authenticated
  with check ((select auth.uid()) = uploaded_by);

create policy "notes_delete_own_or_admin"
  on public.notes for delete
  to authenticated
  using ((select auth.uid()) = uploaded_by or (select private.is_admin()));

-- 6. Announcements table
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 3),
  description text not null check (char_length(trim(description)) >= 5),
  category text not null check (category in ('College Notice', 'Exam', 'Event', 'Hostel', 'Important')),
  created_by uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists announcements_category_idx on public.announcements (category);
create index if not exists announcements_created_at_idx on public.announcements (created_at desc);

alter table public.announcements enable row level security;

create policy "announcements_select_authenticated"
  on public.announcements for select
  to authenticated
  using (true);

create policy "announcements_insert_admin"
  on public.announcements for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "announcements_update_admin"
  on public.announcements for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "announcements_delete_admin"
  on public.announcements for delete
  to authenticated
  using ((select private.is_admin()));

-- 7. Chat History table
create table if not exists public.chat_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question text not null,
  answer text not null,
  language text not null default 'en' check (language in ('en', 'te')),
  created_at timestamptz not null default now()
);

create index if not exists chat_history_user_id_idx on public.chat_history (user_id, created_at asc);

alter table public.chat_history enable row level security;

create policy "chat_history_select_own"
  on public.chat_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "chat_history_insert_own"
  on public.chat_history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "chat_history_delete_own"
  on public.chat_history for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 8. Storage buckets and RLS policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('complaint-images', 'complaint-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('study-notes', 'study-notes', true, 10485760, array['application/pdf'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies for avatars (folder prefix is auth.uid())
create policy "avatars_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

create policy "avatars_user_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_user_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_user_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Storage policies for complaint-images (private: owner + admin)
create policy "complaint_images_owner_or_admin_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'complaint-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

create policy "complaint_images_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'complaint-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "complaint_images_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'complaint-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'complaint-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "complaint_images_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'complaint-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

-- Storage policies for study-notes (authenticated read, owner/admin write)
create policy "study_notes_authenticated_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'study-notes');

create policy "study_notes_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'study-notes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "study_notes_owner_or_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'study-notes'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

-- 9. Admin Grant Instructions (Run ONLY in Supabase SQL Editor by project owner):
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@yourcollege.edu';
