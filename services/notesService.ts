import { File } from 'expo-file-system';
import { supabase } from '@/lib/supabase';
import { StudyNote, StudySubject } from '@/types';

export async function fetchStudyNotes(): Promise<StudyNote[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as StudyNote[];
}

export async function uploadStudyNote(params: {
  userId: string;
  title: string;
  subject: StudySubject;
  description: string;
  fileUri: string;
  fileName: string;
  fileSizeBytes?: number | null;
}): Promise<StudyNote> {
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${params.userId}/${Date.now()}-${safeName}`;

  const file = new File(params.fileUri);
  const arrayBuffer = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from('study-notes')
    .upload(storagePath, arrayBuffer, {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage.from('study-notes').getPublicUrl(storagePath);

  const { data, error } = await supabase
    .from('notes')
    .insert({
      title: params.title.trim(),
      subject: params.subject,
      description: params.description.trim(),
      file_url: publicUrlData.publicUrl,
      file_name: safeName,
      file_size_bytes: params.fileSizeBytes ?? null,
      uploaded_by: params.userId,
      is_demo: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as StudyNote;
}
