# 🏘️ Nearbykaaam

**Find trusted local service providers, manage bookings, and connect in real time.**

Nearbykaaam is a local services marketplace where customers can discover nearby professionals and request work through a simple booking flow. Customers can compare providers, track booking progress, chat around a booking, and leave reviews after completed jobs, while providers can manage their profile and respond to work requests. This repository includes a Django REST backend and a Vite React frontend.

---

## ✨ Features

- 🔐 Customer and provider signup, login, logout, token refresh, and profile updates
- 🔎 Service category and provider browsing with filters for category, city, and minimum rating
- 🧑‍🔧 Provider profile management with categories, experience, hourly rate, bio, service area, and profile photo upload
- 📅 Booking creation, listing, detail viewing, updates, scheduled time, and optional job photo upload
- 🔄 Booking status transitions, provider quotes, video inspection requests, and live estimate updates
- 💬 Booking-specific chat history and WebSocket-based chat messages
- 🔔 Real-time notifications with read status support
- ⭐ Completed-booking reviews that update provider average ratings
- 🖥️ React frontend pages for home, auth, dashboard, providers, booking detail, profile, and video calls

---

## 🛠️ Tech Stack

Django 5.1 · Django REST Framework · Simple JWT · Channels/Daphne · PostgreSQL · Vite · React 19 · Axios · React Router · Docker Compose

---

## 🚀 Quick Start

### 1️⃣ First-time setup (run once)

From the repository root:

```powershell
cd nearbykaaam_backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a PostgreSQL database and user, then update `.env` with your credentials (see `.env.example`).

```powershell
python manage.py migrate
cd ..\nearbykaaam-frontend
npm install
```

### 2️⃣ Run the project (every time after)

**Backend terminal:**
```powershell
cd nearbykaaam_backend
.\venv\Scripts\Activate.ps1
python manage.py runserver
```

**Frontend terminal:**
```powershell
cd nearbykaaam-frontend
npm run dev
```

---

## 🔑 Environment Variables

Required backend `.env` keys:

- `SECRET_KEY`
- `DEBUG`
- `ALLOWED_HOSTS`
- `CORS_ALLOWED_ORIGINS`
- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_HOST`
- `POSTGRES_PORT`

The frontend has no required environment variable for default local development because the API client falls back to `http://127.0.0.1:8000/api`.

---

## 📡 API Endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/signup/` | Create a customer or provider account and set auth cookies |
| POST | `/api/auth/login/`, `/api/auth/refresh/`, `/api/auth/logout/` | Manage login, access token refresh, and logout |
| GET, PUT, PATCH | `/api/auth/me/` | Get or update the current user's profile |
| GET | `/api/categories/` | List service categories |
| GET | `/api/providers/`, `/api/providers/<id>/` | Browse providers or view one provider profile |
| GET, PUT | `/api/providers/me/` | Let a provider view or update their own provider profile |
| GET, POST, PUT | `/api/bookings/`, `/api/bookings/<booking_id>/` | List, create, view, or update bookings |
| PATCH, POST | `/api/bookings/<booking_id>/status/`, `/quote/`, `/live-estimate/`, `/inspection/` | Manage booking status, quotes, inspections, and live estimates |
| GET, POST | `/api/bookings/<booking_id>/messages/`, `/api/bookings/<booking_id>/review/`, `/api/providers/<provider_id>/reviews/` | Read booking messages and manage provider reviews |
| GET, PATCH, POST | `/api/notifications/`, `/api/notifications/<notification_id>/read/`, `/api/auth/ws-ticket/` | List notifications, mark them read, and create a WebSocket ticket |

---

## 📁 Uploaded Files / Media

Uploaded files are stored under `MEDIA_ROOT` at `nearbykaaam_backend/media/` and are served in development from `/media/` while `DEBUG=True`.

---

## 🤝 Want to contribute?

If you have an idea to improve Nearbykaaam, open an issue or reach out with what you're thinking. Small fixes, cleanup ideas, UX suggestions, and API improvements are all welcome — always happy to discuss where this project could go next.
