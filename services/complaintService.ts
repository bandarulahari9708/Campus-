import { File } from 'expo-file-system';
import { supabase } from '@/lib/supabase';
import {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStats,
  ComplaintStatus,
} from '@/types';

export function calculateComplaintStats(complaints: Complaint[]): ComplaintStats {
  return complaints.reduce<ComplaintStats>(
    (acc, item) => {
      acc.total += 1;
      if (item.status === 'pending') acc.pending += 1;
      else if (item.status === 'in_progress') acc.inProgress += 1;
      else if (item.status === 'resolved') acc.resolved += 1;
      return acc;
    },
    { total: 0, pending: 0, inProgress: 0, resolved: 0 }
  );
}

export async function fetchMyComplaints(userId: string): Promise<Complaint[]> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Complaint[];
}

export async function fetchAllComplaintsAdmin(): Promise<Complaint[]> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*, profiles(full_name, student_id, department, email)')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Complaint[];
}

export async function getComplaintImageSignedUrl(storagePath: string | null): Promise<string | null> {
  if (!storagePath) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return storagePath;
  }
  const { data, error } = await supabase.storage
    .from('complaint-images')
    .createSignedUrl(storagePath, 3600);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function createComplaint(params: {
  userId: string;
  title: string;
  category: ComplaintCategory;
  description: string;
  location: string;
  priority: ComplaintPriority;
  aiSummary?: string | null;
  imageUri?: string | null;
  imageMimeType?: string | null;
}): Promise<Complaint> {
  let imagePath: string | null = null;

  if (params.imageUri) {
    const mime = params.imageMimeType ?? 'image/jpeg';
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
    imagePath = `${params.userId}/complaint-${Date.now()}.${ext}`;

    const file = new File(params.imageUri);
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('complaint-images')
      .upload(imagePath, arrayBuffer, {
        contentType: mime,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }
  }

  const { data, error } = await supabase
    .from('complaints')
    .insert({
      user_id: params.userId,
      title: params.title.trim(),
      category: params.category,
      description: params.description.trim(),
      location: params.location.trim(),
      priority: params.priority,
      ai_summary: params.aiSummary?.trim() || null,
      image_url: imagePath,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Complaint;
}

export async function updateComplaintAdmin(params: {
  complaintId: string;
  status: ComplaintStatus;
  adminNotes: string;
}): Promise<Complaint> {
  const { data, error } = await supabase
    .from('complaints')
    .update({
      status: params.status,
      admin_notes: params.adminNotes.trim() || null,
    })
    .eq('id', params.complaintId)
    .select('*, profiles(full_name, student_id, department, email)')
    .single();

  if (error) throw new Error(error.message);
  return data as Complaint;
}

export async function seedDemoComplaintsForUser(userId: string): Promise<Complaint[]> {
  const demoRecords = [
    {
      user_id: userId,
      title: '[DEMO] Hostel water supply problem',
      category: 'Water' as ComplaintCategory,
      description:
        'Sample demo complaint: Morning water pressure on 2nd floor of Boys Hostel Block A is very low since 6 AM.',
      ai_summary: 'Low morning water pressure reported in Boys Hostel Block A (2nd floor).',
      location: 'Hostel Block A - 2nd Floor',
      priority: 'High' as ComplaintPriority,
      status: 'pending' as ComplaintStatus,
      is_demo: true,
    },
    {
      user_id: userId,
      title: '[DEMO] Wi-Fi not working in classroom',
      category: 'Wi-Fi' as ComplaintCategory,
      description:
        'Sample demo complaint: Campus Wi-Fi SSID drops every 5 minutes inside CSE Lecture Hall 302 during lab sessions.',
      ai_summary: 'Frequent Wi-Fi disconnections in CSE Lecture Hall 302.',
      location: 'Academic Block - Room 302',
      priority: 'Medium' as ComplaintPriority,
      status: 'in_progress' as ComplaintStatus,
      admin_notes: '[DEMO] IT technician assigned to inspect router AP-302.',
      is_demo: true,
    },
    {
      user_id: userId,
      title: '[DEMO] Electricity problem in hostel',
      category: 'Electricity' as ComplaintCategory,
      description:
        'Sample demo complaint: Corridor lights and study room sockets in Hostel Block C are tripping repeatedly.',
      ai_summary: 'Repeated power tripping in Hostel Block C corridor and study room.',
      location: 'Hostel Block C - Ground Floor',
      priority: 'Urgent' as ComplaintPriority,
      status: 'pending' as ComplaintStatus,
      is_demo: true,
    },
    {
      user_id: userId,
      title: '[DEMO] Classroom fan not working',
      category: 'Classroom' as ComplaintCategory,
      description:
        'Sample demo complaint: Two ceiling fans near the back rows of ECE Seminar Room 105 are making noise and not spinning.',
      ai_summary: 'Two ceiling fans malfunctioning in ECE Seminar Room 105.',
      location: 'ECE Block - Room 105',
      priority: 'Low' as ComplaintPriority,
      status: 'pending' as ComplaintStatus,
      is_demo: true,
    },
    {
      user_id: userId,
      title: '[DEMO] Hostel cleanliness issue',
      category: 'Cleanliness' as ComplaintCategory,
      description:
        'Sample demo complaint: Common washroom area near Wing B staircase requires urgent deep cleaning and bin clearance.',
      ai_summary: 'Washroom sanitation and garbage clearance needed near Hostel Wing B.',
      location: 'Hostel Wing B - Staircase Area',
      priority: 'High' as ComplaintPriority,
      status: 'in_progress' as ComplaintStatus,
      admin_notes: '[DEMO] Housekeeping supervisor notified for afternoon cleaning.',
      is_demo: true,
    },
  ];

  const { data, error } = await supabase
    .from('complaints')
    .insert(demoRecords)
    .select('*');

  if (error) throw new Error(error.message);
  return (data ?? []) as Complaint[];
}
