-- ============================================================================
-- Tamowil Delivery — Core Trips (الرحلات الأساسية) Additive-Only Migration
-- Safe to run on production: NEVER deletes or modifies existing shipment data.
-- ============================================================================

-- 1. Core Trips table (independent from Cooperating Entities partner_trips)
CREATE TABLE IF NOT EXISTS public.core_trips (
  id TEXT PRIMARY KEY,
  trip_number SERIAL UNIQUE,
  assignment_type TEXT NOT NULL CHECK (assignment_type IN ('driver', 'branch')),
  driver_id TEXT NULL REFERENCES public.drivers(id) ON DELETE SET NULL,
  branch_id TEXT NULL,
  assignee_name TEXT NOT NULL,
  assignee_phone TEXT DEFAULT '',
  assignee_city TEXT DEFAULT '',
  source_branch_id TEXT NOT NULL DEFAULT 'MAIN',
  status TEXT NOT NULL DEFAULT 'Dispatched',
  notes TEXT DEFAULT '',
  actor TEXT DEFAULT 'المدير العام',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_core_trips_type ON public.core_trips(assignment_type);
CREATE INDEX IF NOT EXISTS idx_core_trips_source_branch ON public.core_trips(source_branch_id);
CREATE INDEX IF NOT EXISTS idx_core_trips_driver ON public.core_trips(driver_id);
CREATE INDEX IF NOT EXISTS idx_core_trips_branch ON public.core_trips(branch_id);

-- 2. Additive NULLABLE columns on existing public.shipments table
ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS trip_id TEXT NULL REFERENCES public.core_trips(id) ON DELETE SET NULL;

ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS assigned_branch_id TEXT NULL;

ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS assigned_branch_name TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_shipments_trip_id ON public.shipments(trip_id);
CREATE INDEX IF NOT EXISTS idx_shipments_assigned_branch_id ON public.shipments(assigned_branch_id);

-- Match existing internal admin table security configuration
ALTER TABLE public.core_trips DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. Atomic RPC: Bulk Assign Shipments & Auto-Create Core Trip (Single Transaction)
-- Compatible statuses with existing dashboard filters:
--   - assignment_type = 'driver' -> shipment status = 'Out for Delivery'
--   - assignment_type = 'branch' -> shipment status = 'In Warehouse'
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_bulk_assign_and_create_trip(
  p_tracking_numbers TEXT[],
  p_assignment_type TEXT,
  p_driver_id TEXT DEFAULT NULL,
  p_branch_id TEXT DEFAULT NULL,
  p_assignee_name TEXT DEFAULT '',
  p_assignee_phone TEXT DEFAULT '',
  p_assignee_city TEXT DEFAULT '',
  p_source_branch_id TEXT DEFAULT 'MAIN',
  p_notes TEXT DEFAULT '',
  p_actor TEXT DEFAULT 'المدير العام'
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_trip_id TEXT;
  v_trip_number INTEGER;
  v_trk TEXT;
  v_assigned_count INTEGER := 0;
  v_next_status TEXT;
  v_hist_ar TEXT;
  v_hist_en TEXT;
  v_loc TEXT;
  v_updated_rows INTEGER;
BEGIN
  IF p_assignment_type NOT IN ('driver', 'branch') THEN
    RAISE EXCEPTION 'نوع الإسناد غير صالح: %', p_assignment_type;
  END IF;

  IF p_tracking_numbers IS NULL OR array_length(p_tracking_numbers, 1) IS NULL OR array_length(p_tracking_numbers, 1) = 0 THEN
    RAISE EXCEPTION 'يرجى تحديد شحنة واحدة على الأقل';
  END IF;

  IF p_assignment_type = 'driver' AND (p_driver_id IS NULL OR btrim(p_driver_id) = '') THEN
    RAISE EXCEPTION 'يرجى اختيار المندوب';
  END IF;

  IF p_assignment_type = 'branch' AND (p_branch_id IS NULL OR btrim(p_branch_id) = '') THEN
    RAISE EXCEPTION 'يرجى اختيار الفرع';
  END IF;

  -- Create core trip with automatic sequential trip_number (1, 2, 3...)
  v_trip_id := 'TRIP-' || EXTRACT(EPOCH FROM CLOCK_TIMESTAMP())::BIGINT::TEXT || '-' || LPAD(FLOOR(RANDOM() * 1000)::INT::TEXT, 3, '0');

  INSERT INTO public.core_trips (
    id, assignment_type, driver_id, branch_id, assignee_name, assignee_phone, assignee_city,
    source_branch_id, status, notes, actor
  ) VALUES (
    v_trip_id,
    p_assignment_type,
    CASE WHEN p_assignment_type = 'driver' THEN p_driver_id ELSE NULL END,
    CASE WHEN p_assignment_type = 'branch' THEN p_branch_id ELSE NULL END,
    COALESCE(NULLIF(btrim(p_assignee_name), ''), CASE WHEN p_assignment_type = 'driver' THEN p_driver_id ELSE p_branch_id END),
    COALESCE(p_assignee_phone, ''),
    COALESCE(p_assignee_city, ''),
    COALESCE(NULLIF(btrim(p_source_branch_id), ''), 'MAIN'),
    'Dispatched',
    COALESCE(p_notes, ''),
    COALESCE(NULLIF(btrim(p_actor), ''), 'المدير العام')
  )
  RETURNING trip_number INTO v_trip_number;

  -- Determine system-compatible status
  IF p_assignment_type = 'driver' THEN
    v_next_status := 'Out for Delivery';
    v_loc := COALESCE(NULLIF(btrim(p_assignee_city), ''), 'الفرع / المحطة');
    v_hist_ar := 'تم إسناد الشحنة للمندوب ' || p_assignee_name ||
      CASE WHEN COALESCE(p_assignee_phone, '') <> '' THEN ' (هاتف: ' || p_assignee_phone || ')' ELSE '' END ||
      ' — رحلة رقم #' || v_trip_number::TEXT;
    v_hist_en := 'Assigned to driver ' || p_assignee_name || ' (Trip #' || v_trip_number::TEXT || ')';
  ELSE
    v_next_status := 'In Warehouse';
    v_loc := COALESCE(NULLIF(btrim(p_assignee_city), ''), p_assignee_name);
    v_hist_ar := 'تم إسناد الشحنة إلى ' || p_assignee_name ||
      CASE WHEN COALESCE(p_assignee_city, '') <> '' THEN ' (' || p_assignee_city || ')' ELSE '' END ||
      ' — رحلة رقم #' || v_trip_number::TEXT;
    v_hist_en := 'Assigned to branch ' || p_assignee_name || ' (Trip #' || v_trip_number::TEXT || ')';
  END IF;

  -- Update all selected shipments atomically and write tracking history
  FOREACH v_trk IN ARRAY p_tracking_numbers
  LOOP
    IF p_assignment_type = 'driver' THEN
      UPDATE public.shipments
      SET trip_id = v_trip_id,
          assigned_driver_id = p_driver_id,
          assigned_branch_id = NULL,
          assigned_branch_name = NULL,
          status = CASE WHEN status IN ('Delivered', 'تم التسليم') THEN status ELSE v_next_status END
      WHERE tracking_number = v_trk;
    ELSE
      UPDATE public.shipments
      SET trip_id = v_trip_id,
          assigned_branch_id = p_branch_id,
          assigned_branch_name = p_assignee_name,
          assigned_driver_id = NULL,
          status = CASE WHEN status IN ('Delivered', 'تم التسليم') THEN status ELSE v_next_status END
      WHERE tracking_number = v_trk;
    END IF;

    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
    IF v_updated_rows > 0 THEN
      v_assigned_count := v_assigned_count + 1;
      INSERT INTO public.shipment_history (shipment_tracking, status, location, details_ar, details_en)
      VALUES (v_trk, v_next_status, v_loc, v_hist_ar, v_hist_en);
    END IF;
  END LOOP;

  IF v_assigned_count = 0 THEN
    RAISE EXCEPTION 'لم يتم العثور على أي شحنات مطابقة للإسناد';
  END IF;

  RETURN jsonb_build_object(
    'tripId', v_trip_id,
    'tripNumber', v_trip_number,
    'assignmentType', p_assignment_type,
    'assigneeName', p_assignee_name,
    'assignedCount', v_assigned_count,
    'status', v_next_status
  );
END;
$$;
