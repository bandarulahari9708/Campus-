export type UserRole = 'student' | 'admin';

export type ComplaintCategory =
  | 'Hostel'
  | 'Water'
  | 'Electricity'
  | 'Wi-Fi'
  | 'Classroom'
  | 'Food'
  | 'Cleanliness'
  | 'Transportation'
  | 'Other';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ComplaintStatus = 'pending' | 'in_progress' | 'resolved';

export type StudySubject =
  | 'Mathematics'
  | 'Physics'
  | 'Programming'
  | 'Data Structures'
  | 'Computer Networks'
  | 'Engineering Graphics'
  | 'English';

export type AnnouncementCategory =
  | 'College Notice'
  | 'Exam'
  | 'Event'
  | 'Hostel'
  | 'Important';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  study_year: string;
  student_id: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Complaint {
  id: string;
  complaint_number: string;
  user_id: string;
  title: string;
  category: ComplaintCategory;
  description: string;
  ai_summary: string | null;
  image_url: string | null;
  location: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  admin_notes: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'full_name' | 'student_id' | 'department' | 'email'> | null;
}

export interface StudyNote {
  id: string;
  title: string;
  subject: StudySubject;
  description: string;
  file_url: string;
  file_name: string | null;
  file_size_bytes: number | null;
  uploaded_by: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  category: AnnouncementCategory;
  created_by: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface ChatHistoryItem {
  id: string;
  user_id: string;
  question: string;
  answer: string;
  language: 'en' | 'te';
  created_at: string;
}
