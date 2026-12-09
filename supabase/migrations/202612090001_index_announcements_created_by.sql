-- Add covering index for announcements.created_by foreign key
create index if not exists announcements_created_by_idx on public.announcements (created_by);
