# AudioMark — Audio Annotation & Quality Inspection Platform

A production-ready annotation platform built with **Django + DRF** (backend) and **React + TailwindCSS** (frontend).

---

## Quick Start (VS Code / Local)

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL (or use SQLite for dev)

---

## STEP 1 — Backend Setup

```bash
cd audio-annotation-platform/backend

# Create and activate virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your values (see below)
```

### Edit `.env` (minimum for local dev with SQLite):
```
DEBUG=True
SECRET_KEY=super-secret-key-change-this-123456
DATABASE_URL=sqlite:///./db.sqlite3
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

### Run migrations and start server:
```bash
python manage.py makemigrations users audio annotations reviews dashboard
python manage.py migrate

# Create a superuser (admin account)
python manage.py createsuperuser

# Start backend
python manage.py runserver
```

Backend runs at: **http://localhost:8000**
Django Admin: **http://localhost:8000/admin/**

---

## STEP 2 — Frontend Setup

Open a **new terminal**:

```bash
cd audio-annotation-platform/frontend

# Install dependencies
npm install

# Copy env file
cp .env.example .env
# .env content:
# VITE_API_BASE_URL=http://localhost:8000/api

# Start dev server
npm run dev
```

Frontend runs at: **http://localhost:3000**

---

## STEP 3 — First Login

1. Go to http://localhost:3000/login
2. Log in with the superuser you created
3. Or register a new account at http://localhost:3000/register

> **Note:** The first account you create via `createsuperuser` has admin role automatically. Additional accounts via /register default to `annotator` role. Change roles in Admin Panel → User Management.

---

## Project Structure

```
audio-annotation-platform/
├── backend/
│   ├── config/                  # Django settings, URLs
│   │   ├── settings.py
│   │   └── urls.py
│   ├── apps/
│   │   ├── users/               # Auth, roles, activity logs
│   │   ├── audio/               # Audio upload & management
│   │   ├── annotations/         # Annotation CRUD + history
│   │   ├── reviews/             # Review workflow
│   │   └── dashboard/           # Analytics endpoints
│   ├── manage.py
│   ├── requirements.txt
│   ├── Procfile                 # For Render deployment
│   └── render.yaml
│
└── frontend/
    ├── src/
    │   ├── pages/               # All page components
    │   ├── components/
    │   │   ├── common/          # Sidebar, Navbar, StatusBadge, ProtectedRoute
    │   │   └── audio/           # AudioPlayer (wavesurfer)
    │   ├── context/             # AuthContext (global auth state)
    │   ├── services/            # api.js (all API calls via axios)
    │   ├── layouts/             # AppLayout shell
    │   ├── App.jsx              # Router
    │   └── main.jsx
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── vercel.json
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login/` | Login → returns JWT tokens |
| POST | `/api/auth/register/` | Register new user |
| POST | `/api/auth/logout/` | Blacklist refresh token |
| GET/PATCH | `/api/auth/me/` | Get/update current user |
| POST | `/api/auth/token/refresh/` | Refresh access token |
| GET/POST | `/api/audio/` | List / upload audio |
| GET/DELETE | `/api/audio/{id}/` | Get / delete audio |
| GET/POST | `/api/annotations/` | List / create annotations |
| GET/PATCH | `/api/annotations/{id}/` | Get / update annotation |
| POST | `/api/annotations/{id}/submit/` | Submit draft for review |
| POST | `/api/annotations/{id}/start_review/` | Begin review |
| GET | `/api/annotations/pending_review/` | Reviewer queue |
| GET/POST | `/api/reviews/` | List / create reviews |
| GET | `/api/dashboard/stats/` | Dashboard statistics |
| GET | `/api/auth/users/` | Admin: list users |
| PATCH | `/api/auth/users/{id}/change_role/` | Admin: change role |
| PATCH | `/api/auth/users/{id}/toggle_active/` | Admin: toggle active |

---

## User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access: manage users, view all data, approve/reject |
| **Reviewer** | View submissions, run reviews, approve/reject/revise |
| **Annotator** | Upload audio, create/edit own annotations, submit for review |

---

## Features Implemented

- ✅ JWT Authentication with refresh token rotation + blacklist
- ✅ Role-based access control (Admin / Reviewer / Annotator)
- ✅ Audio upload (MP3/WAV, up to 100MB) with drag & drop + progress
- ✅ Audio metadata extraction (duration, sample rate, file size)
- ✅ Audio playback with WaveSurfer.js waveform visualization
- ✅ Full MCQ annotation form (question, 4 choices, correct answer)
- ✅ Chain-of-thought reasoning + audio cue fields
- ✅ Category / sub-category / modality / language classification
- ✅ Annotation status workflow: draft → submitted → under_review → approved/rejected
- ✅ Review interface with per-field revision toggles
- ✅ Revision flags sent back to annotator
- ✅ Annotation version history
- ✅ Autosave draft every 30 seconds
- ✅ Dashboard with charts (Recharts) for all roles
- ✅ Admin panel with annotation status breakdown + category charts
- ✅ User management (create, activate/deactivate, change role)
- ✅ Search and filter across all data
- ✅ Pagination on all list endpoints
- ✅ Dark-theme professional UI
- ✅ Responsive layout

---

## Database Models

### User
- `id, email, username, first_name, last_name, role, bio, avatar, is_active`

### AudioFile
- `id, title, audio_file, uploaded_by, duration, file_size, file_format, sample_rate`

### Annotation
- `id, audio, question, choice_a/b/c/d, correct_answer, reasoning_chain, cue`
- `category, sub_category, modality, language, status, version`
- `created_by, reviewed_by, assigned_to`

### Review
- `id, annotation, reviewer, final_status`
- `question_revision, choices_revision, answer_revision, reasoning_revision`
- `category_revision, modality_revision, cue_revision, comments`

### AnnotationHistory
- `id, annotation, changed_by, changes (JSON), version`

### ActivityLog
- `id, user, action, description, resource_type, resource_id`

---

## Deployment

### Backend → Render

1. Push backend to GitHub
2. Go to render.com → New Web Service → Connect repo
3. Set:
   - Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`
   - Start command: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
4. Add environment variables (from `.env.example`)
5. Create a PostgreSQL database on Render → copy connection string to `DATABASE_URL`

### Frontend → Vercel

1. Push frontend to GitHub
2. Go to vercel.com → Import Project → Connect repo
3. Set:
   - Framework: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
4. Add environment variable:
   - `VITE_API_BASE_URL=https://your-backend.onrender.com/api`
5. Deploy

### Cloudinary (optional — for production file storage)
Add to Render env vars:
```
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
```

---

## VS Code Tips

Install recommended extensions:
- Python (Microsoft)
- Pylance
- ESLint
- Tailwind CSS IntelliSense
- REST Client (for testing APIs)

Run both servers with VS Code split terminal:
- Terminal 1: `cd backend && python manage.py runserver`
- Terminal 2: `cd frontend && npm run dev`
