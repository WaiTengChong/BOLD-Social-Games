-- Guest bank-transfer screenshot proof (bytea in Postgres)

ALTER TABLE sg_bookings
  ADD COLUMN IF NOT EXISTS payment_proof_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_proof_mime TEXT,
  ADD COLUMN IF NOT EXISTS payment_proof_data BYTEA;

COMMENT ON COLUMN sg_bookings.payment_proof_uploaded_at IS 'Set when guest uploads transfer screenshot; booking_status stays pending_payment until admin confirms.';