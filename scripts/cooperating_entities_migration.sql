-- ============================================================================
-- Tamowil Delivery — Cooperating Entities (الجهات المتعاونة) Migration Script
-- Standalone Relational Schema + Atomic PostgreSQL Transaction RPC Functions
-- Safe to run multiple times (idempotent CREATE IF NOT EXISTS / OR REPLACE).
-- ============================================================================

-- 1. Cooperating Entities (Partners Accounts)
CREATE TABLE IF NOT EXISTS public.cooperating_entities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT DEFAULT '',
  entity_type TEXT NOT NULL CHECK (entity_type IN ('driver', 'company')),
  branch_id TEXT NOT NULL DEFAULT 'MAIN',
  notes TEXT DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coop_entities_branch ON public.cooperating_entities(branch_id);
CREATE INDEX IF NOT EXISTS idx_coop_entities_type ON public.cooperating_entities(entity_type);

-- 2. Partner Trips (Independent Per-Partner Auto-Increment: 1, 2, 3...)
CREATE TABLE IF NOT EXISTS public.partner_trips (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES public.cooperating_entities(id) ON DELETE CASCADE,
  trip_number INTEGER NOT NULL,
  delivered_by_name TEXT NOT NULL,
  delivered_by_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Received'
    CHECK (status IN ('Received', 'Delivered', 'Delivery Failed', 'Closed', 'Returned to Partner')),
  notes TEXT DEFAULT '',
  branch_id TEXT NOT NULL DEFAULT 'MAIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_partner_trip_number UNIQUE (partner_id, trip_number)
);

CREATE INDEX IF NOT EXISTS idx_partner_trips_partner ON public.partner_trips(partner_id);

-- 3. Partner Trip Shipments
CREATE TABLE IF NOT EXISTS public.partner_shipments (
  id TEXT PRIMARY KEY,
  tracking_code TEXT NOT NULL UNIQUE,
  trip_id TEXT NOT NULL REFERENCES public.partner_trips(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES public.cooperating_entities(id) ON DELETE CASCADE,
  receiver_name TEXT NOT NULL,
  receiver_phone TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  is_prepaid BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Received'
    CHECK (status IN ('Received', 'Delivered', 'Delivery Failed', 'Closed', 'Returned to Partner')),
  is_settled BOOLEAN NOT NULL DEFAULT FALSE,
  settlement_id TEXT,
  treasury_tx_id TEXT,
  notes TEXT DEFAULT '',
  branch_id TEXT NOT NULL DEFAULT 'MAIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_shipments_trip ON public.partner_shipments(trip_id);
CREATE INDEX IF NOT EXISTS idx_partner_shipments_partner ON public.partner_shipments(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_shipments_status ON public.partner_shipments(status);

-- 4. Status Audit Logs (Timestamped Workflow History)
CREATE TABLE IF NOT EXISTS public.partner_status_logs (
  id TEXT PRIMARY KEY,
  entity_scope TEXT NOT NULL CHECK (entity_scope IN ('shipment', 'trip')),
  target_id TEXT NOT NULL,
  partner_id TEXT NOT NULL REFERENCES public.cooperating_entities(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT DEFAULT '',
  actor TEXT DEFAULT 'النظام',
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_status_logs_target ON public.partner_status_logs(target_id);

-- 5. Partner Financial Custodies (Advances / Deductions / Credits)
CREATE TABLE IF NOT EXISTS public.partner_custodies (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES public.cooperating_entities(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('deduction', 'advance', 'credit')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  description TEXT DEFAULT '',
  is_settled BOOLEAN NOT NULL DEFAULT FALSE,
  settlement_id TEXT,
  safe_id TEXT DEFAULT 'SAFE-001',
  safe_tx_id TEXT,
  branch_id TEXT NOT NULL DEFAULT 'MAIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_custodies_partner ON public.partner_custodies(partner_id);

-- 6. Partner Settlements (Cash-Out Payout Vouchers)
CREATE TABLE IF NOT EXISTS public.partner_settlements (
  id TEXT PRIMARY KEY,
  settlement_code TEXT NOT NULL UNIQUE,
  partner_id TEXT NOT NULL REFERENCES public.cooperating_entities(id) ON DELETE CASCADE,
  partner_name TEXT NOT NULL,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  failed_returned_count INTEGER NOT NULL DEFAULT 0,
  gross_delivered_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  custody_deductions NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_payable_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  safe_id TEXT NOT NULL DEFAULT 'SAFE-001',
  safe_tx_id TEXT,
  notes TEXT DEFAULT '',
  actor TEXT DEFAULT 'المدير العام',
  branch_id TEXT NOT NULL DEFAULT 'MAIN',
  settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_settlements_partner ON public.partner_settlements(partner_id);

-- 7. Settlement Items Link Table
CREATE TABLE IF NOT EXISTS public.partner_settlement_items (
  id TEXT PRIMARY KEY,
  settlement_id TEXT NOT NULL REFERENCES public.partner_settlements(id) ON DELETE CASCADE,
  shipment_id TEXT NOT NULL REFERENCES public.partner_shipments(id) ON DELETE CASCADE,
  tracking_code TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_prepaid BOOLEAN NOT NULL DEFAULT FALSE,
  status_at_settlement TEXT NOT NULL
);

-- Disable RLS for internal admin access (matching existing tables)
ALTER TABLE public.cooperating_entities DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_shipments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_status_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_custodies DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_settlements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_settlement_items DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ATOMIC POSTGRESQL TRANSACTION RPC FUNCTIONS
-- ============================================================================

-- RPC 1: Create Partner Trip with Atomic Per-Partner Auto-Increment (1, 2, 3...)
CREATE OR REPLACE FUNCTION public.fn_create_partner_trip(
  p_partner_id TEXT,
  p_delivered_by_name TEXT,
  p_delivered_by_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_branch_id TEXT DEFAULT 'MAIN',
  p_actor TEXT DEFAULT 'المدير العام',
  p_shipments JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_next_number INTEGER;
  v_trip_id TEXT;
  v_item JSONB;
  v_ship_id TEXT;
  v_tracking TEXT;
  v_idx INTEGER := 0;
BEGIN
  -- Lock partner row to guarantee race-free per-partner sequential numbering
  PERFORM 1 FROM public.cooperating_entities WHERE id = p_partner_id FOR UPDATE;

  SELECT COALESCE(MAX(trip_number), 0) + 1
  INTO v_next_number
  FROM public.partner_trips
  WHERE partner_id = p_partner_id;

  v_trip_id := 'PTRIP-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-' || v_next_number::TEXT;

  INSERT INTO public.partner_trips (
    id, partner_id, trip_number, delivered_by_name, delivered_by_phone, status, notes, branch_id
  ) VALUES (
    v_trip_id, p_partner_id, v_next_number, p_delivered_by_name, p_delivered_by_phone, 'Received', COALESCE(p_notes, ''), COALESCE(p_branch_id, 'MAIN')
  );

  INSERT INTO public.partner_status_logs (id, entity_scope, target_id, partner_id, old_status, new_status, note, actor)
  VALUES (
    'PLOG-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-T0',
    'trip', v_trip_id, p_partner_id, NULL, 'Received', 'إنشاء واستلام رحلة رقم ' || v_next_number::TEXT, COALESCE(p_actor, 'النظام')
  );

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_shipments, '[]'::jsonb))
  LOOP
    v_idx := v_idx + 1;
    v_ship_id := 'PSHP-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-' || v_idx::TEXT;
    v_tracking := COALESCE(NULLIF(v_item->>'trackingCode', ''), 'CP-' || v_next_number::TEXT || '-' || LPAD(v_idx::TEXT, 3, '0') || '-' || RIGHT(EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT, 4));

    INSERT INTO public.partner_shipments (
      id, tracking_code, trip_id, partner_id, receiver_name, receiver_phone, amount, is_prepaid, status, notes, branch_id
    ) VALUES (
      v_ship_id,
      v_tracking,
      v_trip_id,
      p_partner_id,
      COALESCE(v_item->>'receiverName', ''),
      COALESCE(v_item->>'receiverPhone', ''),
      GREATEST(0, COALESCE((v_item->>'amount')::NUMERIC, 0)),
      COALESCE((v_item->>'isPrepaid')::BOOLEAN, FALSE),
      'Received',
      COALESCE(v_item->>'notes', ''),
      COALESCE(p_branch_id, 'MAIN')
    );

    INSERT INTO public.partner_status_logs (id, entity_scope, target_id, partner_id, old_status, new_status, note, actor)
    VALUES (
      'PLOG-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-S' || v_idx::TEXT,
      'shipment', v_ship_id, p_partner_id, NULL, 'Received', 'استلام الشحنة ضمن رحلة #' || v_next_number::TEXT, COALESCE(p_actor, 'النظام')
    );
  END LOOP;

  RETURN jsonb_build_object('tripId', v_trip_id, 'tripNumber', v_next_number, 'shipmentsCount', v_idx);
END;
$$;

-- RPC 2: Atomic Shipment Status Update + Automatic Main Treasury Cash-In (or Reversal)
CREATE OR REPLACE FUNCTION public.fn_update_partner_shipment_status(
  p_shipment_id TEXT,
  p_new_status TEXT,
  p_safe_id TEXT DEFAULT 'SAFE-001',
  p_note TEXT DEFAULT '',
  p_actor TEXT DEFAULT 'المدير العام'
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_ship RECORD;
  v_partner_name TEXT;
  v_trip_number INTEGER;
  v_safe_name TEXT;
  v_tx_id TEXT;
  v_desc TEXT;
BEGIN
  SELECT * INTO v_ship FROM public.partner_shipments WHERE id = p_shipment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الشحنة غير موجودة: %', p_shipment_id;
  END IF;

  IF v_ship.status = p_new_status THEN
    RETURN jsonb_build_object('updated', FALSE, 'status', v_ship.status);
  END IF;

  IF v_ship.is_settled AND p_new_status <> 'Closed' THEN
    RAISE EXCEPTION 'لا يمكن تعديل حالة شحنة تمت تسويتها مالياً بالفعل';
  END IF;

  SELECT name INTO v_partner_name FROM public.cooperating_entities WHERE id = v_ship.partner_id;
  SELECT trip_number INTO v_trip_number FROM public.partner_trips WHERE id = v_ship.trip_id;
  SELECT name INTO v_safe_name FROM public.safes WHERE id = p_safe_id FOR UPDATE;

  -- Cash-In: Transition into Delivered for non-prepaid shipment with amount > 0
  IF p_new_status = 'Delivered' AND v_ship.status <> 'Delivered' AND NOT v_ship.is_prepaid AND v_ship.amount > 0 AND v_ship.treasury_tx_id IS NULL THEN
    v_tx_id := 'STX-CP-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-' || RIGHT(v_ship.tracking_code, 4);
    v_desc := 'تحصيل شحنة جهة متعاونة (' || COALESCE(v_partner_name, '') || ') - رحلة #' || COALESCE(v_trip_number::TEXT, '') || ' - شحنة ' || v_ship.tracking_code;

    INSERT INTO public.safe_transactions (id, safe_id, safe_name, type, amount, description, reference)
    VALUES (v_tx_id, p_safe_id, COALESCE(v_safe_name, 'الخزينة الرئيسية (المركز)'), 'deposit', v_ship.amount, v_desc, v_ship.tracking_code);

    UPDATE public.safes SET balance = COALESCE(balance, 0) + v_ship.amount WHERE id = p_safe_id;

    UPDATE public.partner_shipments
    SET status = p_new_status, treasury_tx_id = v_tx_id, updated_at = NOW()
    WHERE id = p_shipment_id;

  -- Reversal: Moving out of Delivered (before settlement) back to Failed/Returned/Received
  ELSIF v_ship.status = 'Delivered' AND p_new_status IN ('Received', 'Delivery Failed', 'Returned to Partner') AND v_ship.treasury_tx_id IS NOT NULL THEN
    v_tx_id := 'STX-CPREV-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-' || RIGHT(v_ship.tracking_code, 4);
    v_desc := 'عكس تحصيل شحنة جهة متعاونة (' || COALESCE(v_partner_name, '') || ') - شحنة ' || v_ship.tracking_code;

    INSERT INTO public.safe_transactions (id, safe_id, safe_name, type, amount, description, reference)
    VALUES (v_tx_id, p_safe_id, COALESCE(v_safe_name, 'الخزينة الرئيسية (المركز)'), 'withdrawal', v_ship.amount, v_desc, 'REV-' || v_ship.tracking_code);

    UPDATE public.safes SET balance = GREATEST(0, COALESCE(balance, 0) - v_ship.amount) WHERE id = p_safe_id;

    UPDATE public.partner_shipments
    SET status = p_new_status, treasury_tx_id = NULL, updated_at = NOW()
    WHERE id = p_shipment_id;

  ELSE
    UPDATE public.partner_shipments
    SET status = p_new_status, updated_at = NOW()
    WHERE id = p_shipment_id;
  END IF;

  INSERT INTO public.partner_status_logs (id, entity_scope, target_id, partner_id, old_status, new_status, note, actor)
  VALUES (
    'PLOG-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT,
    'shipment', p_shipment_id, v_ship.partner_id, v_ship.status, p_new_status, COALESCE(p_note, ''), COALESCE(p_actor, 'النظام')
  );

  RETURN jsonb_build_object('updated', TRUE, 'shipmentId', p_shipment_id, 'newStatus', p_new_status);
END;
$$;

-- RPC 3: Atomic Partner Settlement + Automatic Main Treasury Cash-Out
CREATE OR REPLACE FUNCTION public.fn_create_partner_settlement(
  p_partner_id TEXT,
  p_shipment_ids TEXT[],
  p_custody_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
  p_safe_id TEXT DEFAULT 'SAFE-001',
  p_notes TEXT DEFAULT '',
  p_actor TEXT DEFAULT 'المدير العام',
  p_branch_id TEXT DEFAULT 'MAIN'
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_partner_name TEXT;
  v_safe RECORD;
  v_delivered_count INTEGER := 0;
  v_failed_count INTEGER := 0;
  v_gross_delivered NUMERIC(12, 2) := 0;
  v_custody_deductions NUMERIC(12, 2) := 0;
  v_net_payable NUMERIC(12, 2) := 0;
  v_stl_id TEXT;
  v_stl_code TEXT;
  v_safe_tx_id TEXT;
  v_ship RECORD;
BEGIN
  SELECT name INTO v_partner_name FROM public.cooperating_entities WHERE id = p_partner_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الجهة المتعاونة غير موجودة';
  END IF;

  SELECT * INTO v_safe FROM public.safes WHERE id = p_safe_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الخزينة المحددة غير موجودة';
  END IF;

  -- Sum selected unsettled shipments
  FOR v_ship IN
    SELECT * FROM public.partner_shipments
    WHERE id = ANY(p_shipment_ids) AND partner_id = p_partner_id AND NOT is_settled
    FOR UPDATE
  LOOP
    IF v_ship.status = 'Delivered' THEN
      v_delivered_count := v_delivered_count + 1;
      IF NOT v_ship.is_prepaid THEN
        v_gross_delivered := v_gross_delivered + COALESCE(v_ship.amount, 0);
      END IF;
    ELSIF v_ship.status IN ('Delivery Failed', 'Returned to Partner') THEN
      v_failed_count := v_failed_count + 1;
    END IF;
  END LOOP;

  -- Sum unsettled custodies / deductions
  SELECT COALESCE(SUM(CASE WHEN type IN ('deduction', 'advance') THEN amount ELSE -amount END), 0)
  INTO v_custody_deductions
  FROM public.partner_custodies
  WHERE id = ANY(p_custody_ids) AND partner_id = p_partner_id AND NOT is_settled;

  v_net_payable := GREATEST(0, v_gross_delivered - v_custody_deductions);

  IF v_net_payable > COALESCE(v_safe.balance, 0) THEN
    RAISE EXCEPTION 'رصيد الخزينة الرئيسية (%) غير كافٍ لصرف التسوية. المتاح: % د.ل - المطلوب: % د.ل',
      v_safe.name, v_safe.balance, v_net_payable;
  END IF;

  v_stl_id := 'PSTL-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT;
  v_stl_code := 'CP-STL-' || RIGHT(EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT, 6);

  IF v_net_payable > 0 THEN
    v_safe_tx_id := 'STX-CPSTL-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT;
    INSERT INTO public.safe_transactions (id, safe_id, safe_name, type, amount, description, reference)
    VALUES (
      v_safe_tx_id,
      p_safe_id,
      v_safe.name,
      'withdrawal',
      v_net_payable,
      'صرف تسوية مالية للجهة المتعاونة: ' || v_partner_name || ' (' || v_stl_code || ')',
      v_stl_code
    );

    UPDATE public.safes SET balance = GREATEST(0, COALESCE(balance, 0) - v_net_payable) WHERE id = p_safe_id;
  END IF;

  INSERT INTO public.partner_settlements (
    id, settlement_code, partner_id, partner_name, delivered_count, failed_returned_count,
    gross_delivered_amount, custody_deductions, net_payable_amount, safe_id, safe_tx_id, notes, actor, branch_id
  ) VALUES (
    v_stl_id, v_stl_code, p_partner_id, v_partner_name, v_delivered_count, v_failed_count,
    v_gross_delivered, v_custody_deductions, v_net_payable, p_safe_id, v_safe_tx_id, COALESCE(p_notes, ''), COALESCE(p_actor, 'المدير العام'), COALESCE(p_branch_id, 'MAIN')
  );

  INSERT INTO public.partner_settlement_items (id, settlement_id, shipment_id, tracking_code, amount, is_prepaid, status_at_settlement)
  SELECT
    'PSTI-' || v_stl_id || '-' || id,
    v_stl_id, id, tracking_code, amount, is_prepaid, status
  FROM public.partner_shipments
  WHERE id = ANY(p_shipment_ids) AND partner_id = p_partner_id AND NOT is_settled;

  UPDATE public.partner_shipments
  SET is_settled = TRUE, settlement_id = v_stl_id, status = CASE WHEN status = 'Delivered' THEN 'Closed' ELSE status END, updated_at = NOW()
  WHERE id = ANY(p_shipment_ids) AND partner_id = p_partner_id AND NOT is_settled;

  UPDATE public.partner_custodies
  SET is_settled = TRUE, settlement_id = v_stl_id
  WHERE id = ANY(p_custody_ids) AND partner_id = p_partner_id AND NOT is_settled;

  RETURN jsonb_build_object(
    'settlementId', v_stl_id,
    'settlementCode', v_stl_code,
    'netPayable', v_net_payable,
    'safeTxId', v_safe_tx_id
  );
END;
$$;
