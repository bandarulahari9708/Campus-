import { ComplaintCategory, StudySubject } from '@/types';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Hostel',
  'Water',
  'Electricity',
  'Wi-Fi',
  'Classroom',
  'Food',
  'Cleanliness',
  'Transportation',
  'Other',
];

export const STUDY_SUBJECTS: StudySubject[] = [
  'Mathematics',
  'Physics',
  'Programming',
  'Data Structures',
  'Computer Networks',
  'Engineering Graphics',
  'English',
];

export const STUDY_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / M.Tech'] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  password: string;
  collegeName: string;
  department: string;
  studyYear: string;
  studentId: string;
}): string | null {
  if (input.fullName.trim().length < 2) return 'Full name must be at least 2 characters.';
  const emailErr = validateEmail(input.email);
  if (emailErr) return emailErr;
  const passErr = validatePassword(input.password);
  if (passErr) return passErr;
  if (input.collegeName.trim().length < 2) return 'College name is required.';
  if (input.department.trim().length < 2) return 'Department is required.';
  if (!input.studyYear.trim()) return 'Year of study is required.';
  if (input.studentId.trim().length < 2) return 'Student ID / Roll number is required.';
  return null;
}

export function validateComplaintInput(input: {
  title: string;
  category: string;
  description: string;
  location: string;
}): string | null {
  if (input.title.trim().length < 3) return 'Complaint title must be at least 3 characters.';
  if (!COMPLAINT_CATEGORIES.includes(input.category as ComplaintCategory)) {
    return 'Please select a valid complaint category.';
  }
  if (input.location.trim().length < 2) return 'Location or hostel block is required.';
  if (input.description.trim().length < 10) {
    return 'Please provide at least 10 characters describing the issue.';
  }
  return null;
}

export function validatePdfFile(file: {
  name?: string;
  mimeType?: string | null;
  size?: number | null;
}): string | null {
  const name = (file.name ?? '').toLowerCase();
  const mime = (file.mimeType ?? '').toLowerCase();
  if (!name.endsWith('.pdf') && mime !== 'application/pdf') {
    return 'Only PDF files (.pdf) are allowed.';
  }
  if (typeof file.size === 'number' && file.size > MAX_PDF_SIZE_BYTES) {
    return 'PDF file size must be 10 MB or smaller.';
  }
  return null;
}

export function validateImageFile(file: {
  fileSize?: number | null;
  mimeType?: string | null;
}): string | null {
  if (file.mimeType && !['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.mimeType.toLowerCase())) {
    return 'Only JPG, PNG, or WebP images are allowed.';
  }
  if (typeof file.fileSize === 'number' && file.fileSize > MAX_IMAGE_SIZE_BYTES) {
    return 'Image must be 5 MB or smaller.';
  }
  return null;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return 'PDF';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
