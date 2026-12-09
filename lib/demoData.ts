import { Announcement, Complaint, Profile, StudyNote } from '@/types';

export const DEMO_PROFILE: Profile = {
  id: 'demo-student',
  full_name: 'Demo Student',
  email: 'demo@campussaathi.app',
  college_name: 'Demo Engineering College',
  department: 'CSE',
  study_year: '3rd Year',
  student_id: '23CS001',
  avatar_url: null,
  role: 'student',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'demo-ann-1',
    title: '[DEMO] Mid-Semester Examination Timetable Notice',
    description:
      'Sample notice for hackathon demo: Mid-semester internal examinations will follow the department notice board schedule. Carry your valid Student ID card.',
    category: 'Exam',
    created_by: null,
    is_demo: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-ann-2',
    title: '[DEMO] Hostel Block-B Water Tank Maintenance',
    description:
      'Sample notice for hackathon demo: Routine overhead tank cleaning is scheduled on Sunday between 10:00 AM and 1:00 PM.',
    category: 'Hostel',
    created_by: null,
    is_demo: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'demo-ann-3',
    title: '[DEMO] Campus Wi-Fi Upgrade in Academic Block',
    description:
      'Sample notice for hackathon demo: IT Cell is upgrading access points on Floor 2 & 3 of the CSE Block.',
    category: 'College Notice',
    created_by: null,
    is_demo: true,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

export const DEMO_COMPLAINTS: Complaint[] = [
  {
    id: 'demo-comp-1',
    complaint_number: 'CS-DEMO-1001',
    user_id: 'demo-student',
    title: '[DEMO] Hostel water supply problem',
    category: 'Water',
    description:
      'Sample demo complaint: Morning water pressure on 2nd floor of Boys Hostel Block A is very low since 6 AM.',
    ai_summary: 'Low morning water pressure reported in Boys Hostel Block A (2nd floor).',
    image_url: null,
    location: 'Hostel Block A - 2nd Floor',
    priority: 'High',
    status: 'pending',
    admin_notes: null,
    is_demo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-comp-2',
    complaint_number: 'CS-DEMO-1002',
    user_id: 'demo-student',
    title: '[DEMO] Wi-Fi not working in classroom',
    category: 'Wi-Fi',
    description:
      'Sample demo complaint: Campus Wi-Fi SSID drops every 5 minutes inside CSE Lecture Hall 302 during lab sessions.',
    ai_summary: 'Frequent Wi-Fi disconnections in CSE Lecture Hall 302.',
    image_url: null,
    location: 'Academic Block - Room 302',
    priority: 'Medium',
    status: 'in_progress',
    admin_notes: '[DEMO] IT technician assigned to inspect router AP-302.',
    is_demo: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-comp-3',
    complaint_number: 'CS-DEMO-1003',
    user_id: 'demo-student',
    title: '[DEMO] Electricity problem in hostel',
    category: 'Electricity',
    description:
      'Sample demo complaint: Corridor lights and study room sockets in Hostel Block C are tripping repeatedly.',
    ai_summary: 'Repeated power tripping in Hostel Block C corridor and study room.',
    image_url: null,
    location: 'Hostel Block C - Ground Floor',
    priority: 'Urgent',
    status: 'pending',
    admin_notes: null,
    is_demo: true,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const DEMO_NOTES: StudyNote[] = [
  {
    id: 'demo-note-1',
    title: '[DEMO] Unit 1: Arrays, Linked Lists & Stacks',
    subject: 'Data Structures',
    description:
      'Sample study material for hackathon demo covering Big-O complexity, singly linked lists, and stack applications.',
    file_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    file_name: 'demo-data-structures-unit1.pdf',
    file_size_bytes: 13264,
    uploaded_by: null,
    is_demo: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'demo-note-2',
    title: '[DEMO] Engineering Mathematics - Laplace Transforms',
    subject: 'Mathematics',
    description: 'Sample formula sheet and solved practice problems for Laplace transforms.',
    file_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    file_name: 'demo-maths-laplace.pdf',
    file_size_bytes: 13264,
    uploaded_by: null,
    is_demo: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'demo-note-3',
    title: '[DEMO] C & Python Programming Basics',
    subject: 'Programming',
    description: 'Sample introductory handbook on loops, functions, recursion, and pointers.',
    file_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    file_name: 'demo-programming-basics.pdf',
    file_size_bytes: 13264,
    uploaded_by: null,
    is_demo: true,
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];
