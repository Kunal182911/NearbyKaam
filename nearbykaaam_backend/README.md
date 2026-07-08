# Nearbykaaam Backend

Phase 0 Django skeleton for the Nearbykaaam API.

## PostgreSQL

Docker option:

```powershell
docker compose up -d
```

Local install option:

1. Install PostgreSQL 16 or newer.
2. Create a database and user matching `.env`:

```sql
CREATE DATABASE nearbykaaam_db;
CREATE USER nearbykaaam WITH PASSWORD 'nearbykaaam_password';
ALTER ROLE nearbykaaam SET client_encoding TO 'utf8';
ALTER ROLE nearbykaaam SET default_transaction_isolation TO 'read committed';
ALTER ROLE nearbykaaam SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE nearbykaaam_db TO nearbykaaam;
```

## Run

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8000
```

Uploaded files are stored under `MEDIA_ROOT` at `nearbykaaam_backend/media/` and are served in development from `/media/` while `DEBUG=True`.
