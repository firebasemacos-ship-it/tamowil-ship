-- Additive-only migration for safe merchant soft-delete / archival.
-- Prevents accidental CASCADE deletion of historical transactions, payout_requests, or tickets
-- while allowing clean hard-delete for merchants with zero linked records.

ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_merchants_active_not_deleted
  ON public.merchants (is_deleted)
  WHERE is_deleted = FALSE;
