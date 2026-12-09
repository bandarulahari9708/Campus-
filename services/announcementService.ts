import { supabase } from '@/lib/supabase';
import { Announcement, AnnouncementCategory } from '@/types';

export async function fetchAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Announcement[];
}

export async function createAnnouncementAdmin(params: {
  userId: string;
  title: string;
  description: string;
  category: AnnouncementCategory;
}): Promise<Announcement> {
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category,
      created_by: params.userId,
      is_demo: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function deleteAnnouncementAdmin(id: string): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
