-- Social Games database (Cut 2026-12-09b)

CREATE TABLE IF NOT EXISTS sg_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sg_guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dial_code TEXT NOT NULL,
  phone TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (dial_code, phone)
);

CREATE TABLE IF NOT EXISTS sg_sessions (
  id TEXT PRIMARY KEY,
  session_date DATE NOT NULL,
  session_time TEXT NOT NULL,
  capacity INT NOT NULL DEFAULT 8 CHECK (capacity > 0),
  closed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_date, session_time)
);

CREATE TABLE IF NOT EXISTS sg_bookings (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sg_sessions (id) ON DELETE RESTRICT,
  guest_id UUID REFERENCES sg_guests (id) ON DELETE SET NULL,
  guest_name TEXT NOT NULL,
  dial_code TEXT NOT NULL,
  phone TEXT NOT NULL,
  party_size INT NOT NULL CHECK (party_size > 0),
  booking_status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (
    booking_status IN ('pending_payment', 'paid', 'cancelled', 'no_show', 'checked_in')
  ),
  payment_status TEXT NOT NULL DEFAULT 'awaiting_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS sg_bookings_active_session_guest
  ON sg_bookings (session_id, dial_code, phone)
  WHERE booking_status NOT IN ('cancelled');

CREATE TABLE IF NOT EXISTS sg_content (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  draft_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

INSERT INTO sg_content (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  system TEXT NOT NULL DEFAULT 'social_games' CHECK (system IN ('social_games')),
  actor_id TEXT NOT NULL,
  actor_label TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);