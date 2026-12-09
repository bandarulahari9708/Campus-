# CampusSaathi – AI Smart Campus Assistant

**Tagline:** *Your Campus, Your Assistant.*

CampusSaathi is a full-stack React Native (Expo + TypeScript) and Supabase mobile application built for engineering college and university students. It combines a Gemini-powered AI Campus Assistant (English & Telugu), AI-assisted Smart Complaint Management, Study Notes PDF sharing, Campus Announcements, and a Role-Based Admin Command Center.

---

## Core Features

1. **Splash & Auto-Routing**: Animated `CS` campus emblem with automatic session detection.
2. **Authentication & Role-Based Security**:
   - Student Registration (`full_name`, `email`, `password`, `college_name`, `department`, `study_year`, `student_id`).
   - Login + Forgot Password email reset + persistent session.
   - Database-enforced `student` / `admin` roles (triggers prevent self-escalation).
3. **Student Home Dashboard**:
   - Personalized welcome header, profile photo, date, live complaint stats (`Total`, `Pending`, `Resolved`), 6 quick actions, and campus announcement previews.
4. **AI Campus Assistant (Gemini via Supabase Edge Function)**:
   - Real-time Q&A for college life, hostel problems, engineering subjects, exam prep, and study plans.
   - English & Telugu (`తెలుగు`) language toggle.
   - Persistent `chat_history` stored per student in PostgreSQL.
5. **Smart Complaint Management System**:
   - 9 categories (`Hostel`, `Water`, `Electricity`, `Wi-Fi`, `Classroom`, `Food`, `Cleanliness`, `Transportation`, `Other`).
   - AI auto-classification, priority detection, 1-sentence summary, and duplicate hint.
   - Optional photo attachment stored in private `complaint-images` Supabase Storage bucket (accessed via signed URLs).
   - Auto-generated unique complaint IDs (`CS-YYYY-XXXX`), status timeline (`pending` → `in_progress` → `resolved`), and admin resolution notes.
   - 1-tap **Load 5 Sample [DEMO] Complaints** button for instant hackathon demos.
6. **Study Notes Sharing**:
   - 7 subjects (`Mathematics`, `Physics`, `Programming`, `Data Structures`, `Computer Networks`, `Engineering Graphics`, `English`).
   - Upload PDFs (`.pdf` and 10 MB validated) to Supabase Storage, search, filter, and open/download notes.
   - Pre-seeded with clearly labelled `[DEMO]` sample materials.
7. **Campus Announcements & Admin Dashboard**:
   - Admin-only portal to filter/search all student complaints, update status, add resolution notes, and publish/delete announcements.

---

## Project Structure

```text
CampusSaathi/
├── app/
│   ├── _layout.tsx                 # Root stack, AuthProvider, ToastProvider
│   ├── index.tsx                   # Splash screen & auth router
│   ├── login.tsx                   # Email/password login + Forgot password
│   ├── register.tsx                # Student registration
│   ├── announcements.tsx           # Campus announcements feed
│   ├── complaint-detail.tsx        # Ticket timeline, signed photo & admin notes
│   ├── (tabs)/
│   │   ├── _layout.tsx             # 5-tab Bottom Navigation
│   │   ├── home.tsx                # Student home dashboard
│   │   ├── assistant.tsx           # Gemini AI Campus Assistant (EN / TE)
│   │   ├── complaints.tsx          # Smart complaint submission & tracking
│   │   ├── notes.tsx               # Study notes PDF sharing
│   │   └── profile.tsx             # Profile edit, avatar upload, logout
│   └── admin/
│       ├── dashboard.tsx           # Admin stats & shortcuts
│       ├── complaints.tsx          # All complaints management
│       └── announcements.tsx       # Publish & delete notices
├── components/                     # Logo, Header, Button, ComplaintCard, ChatMessage, etc.
├── constants/theme.ts              # Blue & white design tokens
├── context/                        # AuthContext, ToastContext
├── lib/                            # supabase.ts, gemini.ts, validation.ts
├── services/                       # auth, complaint, notes, announcement, chat services
├── types/                          # TypeScript database & app interfaces
├── supabase/
│   ├── migrations/
│   │   ├── 202612080001_initial_schema.sql
│   │   └── 202612080002_seed_demo_data.sql
│   └── functions/campus-assistant/index.ts
├── .env.example
├── eas.json
└── app.json
```

---

## Step-by-Step Setup Guide

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root:

```powershell
Copy-Item .env.example .env
```

Fill in your **public** Supabase values (never put `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` in `.env`):

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

### 2. Supabase Database & Storage Setup
1. Create a free project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run `supabase/migrations/202612080001_initial_schema.sql`.
3. Run `supabase/migrations/202612080002_seed_demo_data.sql` to add clearly labelled `[DEMO]` announcements and sample PDF notes.
4. Register your admin account inside the app first, then promote that user to admin in **Supabase SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@college.edu';
```

### 3. Deploy the Gemini Edge Function
1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/).
2. In Supabase Dashboard → **Edge Functions** → **Secrets**, add `GEMINI_API_KEY`.
3. Deploy `supabase/functions/campus-assistant/index.ts`:

```powershell
supabase functions deploy campus-assistant
```

### 4. Run on Phone with Expo Go

```powershell
npm.cmd install
npx.cmd expo start
```

Scan the QR code using the **Expo Go** app on Android (make sure your phone and PC are on the same Wi-Fi, or run `npx.cmd expo start --tunnel`).

### 5. Build an Android APK with EAS Build

```powershell
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest build -p android --profile preview
```

EAS will output a direct `.apk` download link you can install on any Android device for your hackathon demo.

### 6. Push to GitHub

```powershell
git init
git add .
git commit -m "Initial CampusSaathi MVP"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/CampusSaathi.git
git push -u origin main
```

---

## 3-Minute Hackathon Presentation Outline

1. **0:00 – 0:35 | The Problem & Hook**:
   - Students juggle hostel maintenance delays, scattered WhatsApp notices, last-minute exam notes, and confusing campus procedures.
   - Introduce **CampusSaathi – Your Campus, Your Assistant.**
2. **0:35 – 1:15 | Live Student Demo (Expo Go / APK)**:
   - Show the **Splash & Home Dashboard** (live complaint metrics, quick actions, announcements).
   - Open **AI Campus Assistant**: ask `"Explain data structures in simple words"` and toggle **Telugu (`తెలుగు`)** to show regional accessibility powered by Gemini via a secure Supabase Edge Function.
3. **1:15 – 2:00 | Smart Complaint + Admin Workflow**:
   - Submit a hostel water issue, tap **AI Auto-Classify & Summarize** (auto-sets category, urgency, summary, and duplicate check).
   - Switch to the **Admin Command Center**: filter tickets, change status to `In Progress` / `Resolved`, add resolution notes, and see the update reflected immediately in the student's **Complaint Detail** timeline.
4. **2:00 – 2:35 | Study Notes & Security Architecture**:
   - Show **Study Notes** subject filtering and PDF upload/download.
   - Highlight security: PostgreSQL Row Level Security (`private.is_admin()`), signed URLs for private complaint photos, zero exposed API keys in the client bundle.
5. **2:35 – 3:00 | Impact & Roadmap**:
   - Built solo in 12 hours as a production-ready MVP ready for college deployment, with future roadmap items like push notifications and hostel QR scanning.
