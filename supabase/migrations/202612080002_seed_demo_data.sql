-- CampusSaathi Clearly-Labelled Sample Demonstration Data
-- Note: Sample records are marked with is_demo = true and [DEMO] prefixes.
-- Do not treat these as real college approvals or resolved official tickets.

insert into public.announcements (title, description, category, is_demo)
values
  (
    '[DEMO] Mid-Semester Examination Timetable Notice',
    'Sample notice for hackathon demo: Mid-semester internal examinations for B.Tech II & III Year will follow the department notice board schedule. Carry your valid Student ID card.',
    'Exam',
    true
  ),
  (
    '[DEMO] Hostel Block-B Water Tank Maintenance',
    'Sample notice for hackathon demo: Routine overhead tank cleaning is scheduled on Sunday between 10:00 AM and 1:00 PM. Please store water in advance.',
    'Hostel',
    true
  ),
  (
    '[DEMO] Campus Wi-Fi Upgrade in Academic Block',
    'Sample notice for hackathon demo: IT Cell is upgrading access points on Floor 2 & 3 of the CSE Block. Brief connectivity drops may occur during lab hours.',
    'College Notice',
    true
  ),
  (
    '[DEMO] Annual TechFest & Hackathon Registrations Open',
    'Sample notice for hackathon demo: Student teams (2-4 members) can submit project abstracts at the Innovation Cell before Friday 5:00 PM.',
    'Event',
    true
  ),
  (
    '[DEMO] Campus Bus Route 4 Timing Update',
    'Sample notice for hackathon demo: Morning pickup timing from Main Junction has shifted 10 minutes earlier effective Monday.',
    'Important',
    true
  );

-- Sample Read-Only Study Notes (uses reliable W3C/public sample PDFs or placeholder docs for demo viewing)
insert into public.notes (title, subject, description, file_url, file_name, file_size_bytes, is_demo)
values
  (
    '[DEMO] Unit 1: Arrays, Linked Lists & Stacks',
    'Data Structures',
    'Sample study material for hackathon demo covering Big-O complexity, singly linked lists, and stack applications.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-data-structures-unit1.pdf',
    13264,
    true
  ),
  (
    '[DEMO] Engineering Mathematics - Laplace Transforms',
    'Mathematics',
    'Sample formula sheet and solved practice problems for Laplace & Inverse Laplace transforms.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-maths-laplace.pdf',
    13264,
    true
  ),
  (
    '[DEMO] C & Python Programming Basics',
    'Programming',
    'Sample introductory handbook on loops, functions, recursion, and memory pointers.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-programming-basics.pdf',
    13264,
    true
  ),
  (
    '[DEMO] OSI Model & TCP/IP Quick Revision',
    'Computer Networks',
    'Sample 7-layer OSI architecture summary with common port numbers and protocols.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-cn-osi-model.pdf',
    13264,
    true
  ),
  (
    '[DEMO] Engineering Physics - Optics & Lasers',
    'Physics',
    'Sample lecture notes covering interference, diffraction, and laser principles.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-physics-optics.pdf',
    13264,
    true
  ),
  (
    '[DEMO] Orthographic Projections Guide',
    'Engineering Graphics',
    'Sample first-angle and third-angle projection reference sheets.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-eg-projections.pdf',
    13264,
    true
  ),
  (
    '[DEMO] Technical Communication & Resume Tips',
    'English',
    'Sample guide for effective technical writing, presentations, and placement interviews.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    'demo-english-communication.pdf',
    13264,
    true
  );
