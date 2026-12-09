import { File } from 'expo-file-system';
import { supabase } from '@/lib/supabase';
import { Profile } from '@/types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  collegeName: string;
  department: string;
  studyYear: string;
  studentId: string;
}

export async function signUpStudent(payload: RegisterPayload) {
  // Never pass a client-controlled role; database trigger always enforces role = 'student'.
  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName.trim(),
        college_name: payload.collegeName.trim(),
        department: payload.department.trim(),
        study_year: payload.studyYear.trim(),
        student_id: payload.studentId.trim(),
      },
    },
  });

  if (error) throw new Error(error.message);
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function sendPasswordResetEmail(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new Error(error.message);
}

export async function signOutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Profile | null;
}

export async function updateStudentProfile(
  userId: string,
  updates: {
    full_name: string;
    college_name: string;
    department: string;
    study_year: string;
    student_id: string;
  }
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.full_name.trim(),
      college_name: updates.college_name.trim(),
      department: updates.department.trim(),
      study_year: updates.study_year.trim(),
      student_id: updates.student_id.trim(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}

export async function uploadProfileAvatar(
  userId: string,
  fileUri: string,
  mimeType = 'image/jpeg'
): Promise<Profile> {
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const filePath = `${userId}/avatar.${ext}`;

  const file = new File(fileUri);
  const arrayBuffer = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, arrayBuffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const avatarUrlWithCacheBust = `${publicUrlData.publicUrl}?t=${Date.now()}`;

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarUrlWithCacheBust })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}
