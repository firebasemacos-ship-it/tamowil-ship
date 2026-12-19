import { supabase } from './supabaseClient.js';

export const CORE_TRIP_STATUSES = [
  { key: 'Dispatched', ar: 'تم الإرسال / قيد التنفيذ', en: 'Dispatched', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.14)', border: 'rgba(59, 130, 246, 0.32)' },
  { key: 'In Progress', ar: 'قيد التوزيع والاستلام', en: 'In Progress', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.32)' },
  { key: 'Completed', ar: 'مكتملة', en: 'Completed', color: '#10B981', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.32)' },
  { key: 'Closed', ar: 'مقفلة', en: 'Closed', color: '#22D3EE', bg: 'rgba(6, 182, 212, 0.14)', border: 'rgba(6, 182, 212, 0.32)' },
];

export function getCoreTripStatusMeta(statusKey) {
  return CORE_TRIP_STATUSES.find((s) => s.key === statusKey) || CORE_TRIP_STATUSES[0];
}

function mapTripFromDb(row) {
  return {
    id: row.id,
    tripNumber: Number(row.trip_number),
    assignmentType: row.assignment_type, // 'driver' | 'branch'
    driverId: row.driver_id || null,
    branchId: row.branch_id || null,
    assigneeName: row.assignee_name || '',
    assigneePhone: row.assignee_phone || '',
    assigneeCity: row.assignee_city || '',
    sourceBranchId: row.source_branch_id || 'MAIN',
    status: row.status || 'Dispatched',
    notes: row.notes || '',
    actor: row.actor || 'المدير العام',
    createdAt: row.created_at ? new Date(row.created_at) : null,
    updatedAt: row.updated_at ? new Date(row.updated_at) : null,
  };
}

/**
 * Fetch all core trips (independent from Cooperating Entities partner_trips)
 */
export async function getCoreTrips() {
  try {
    const { data, error } = await supabase
      .from('core_trips')
      .select('*')
      .order('trip_number', { ascending: false });

    if (error) {
      console.warn('getCoreTrips error:', error.message);
      return [];
    }
    return (data || []).map(mapTripFromDb);
  } catch (err) {
    console.warn('getCoreTrips exception:', err);
    return [];
  }
}

/**
 * Single shipment assignment to a Branch
 * Status compatibility: uses existing system status 'In Warehouse' so all
 * existing filters, KPI counters, and badge styles continue to work seamlessly.
 */
export async function assignBranchToShipment({ trackingNumber, branch }) {
  if (!trackingNumber || !branch?.id) {
    throw new Error('يرجى تحديد الشحنة والفرع المطلوب');
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('shipments')
    .select('tracking_number, status')
    .eq('tracking_number', trackingNumber)
    .single();

  if (fetchErr || !existing) {
    throw new Error('تعذر العثور على الشحنة المحددة');
  }

  const isDelivered = existing.status === 'Delivered' || existing.status === 'تم التسليم';
  const nextStatus = isDelivered ? existing.status : 'In Warehouse';

  const { error } = await supabase
    .from('shipments')
    .update({
      assigned_branch_id: branch.id,
      assigned_branch_name: branch.name || branch.id,
      assigned_driver_id: null,
      status: nextStatus,
    })
    .eq('tracking_number', trackingNumber);

  if (error) {
    throw new Error(`تعذر إسناد الشحنة إلى الفرع: ${error.message}`);
  }

  const locLabel = branch.city || branch.name || 'الفرع';
  await supabase.from('shipment_history').insert({
    shipment_tracking: trackingNumber,
    status: nextStatus,
    location: locLabel,
    details_ar: `تم إسناد الشحنة إلى ${branch.name}${branch.city ? ` (${branch.city})` : ''}`,
    details_en: `Assigned to branch ${branch.name}${branch.city ? ` (${branch.city})` : ''}`,
  });

  return { trackingNumber, branchId: branch.id, branchName: branch.name, status: nextStatus };
}

/**
 * Atomic Bulk Assignment + Auto-Create Core Trip via PostgreSQL Transaction RPC
 * - assignmentType: 'driver' | 'branch'
 * - driver -> shipment status becomes 'Out for Delivery'
 * - branch -> shipment status becomes 'In Warehouse'
 */
export async function bulkAssignAndCreateTrip({
  trackingNumbers = [],
  assignmentType, // 'driver' | 'branch'
  driver = null,
  branch = null,
  sourceBranchId = 'MAIN',
  notes = '',
  actor = 'المدير العام',
}) {
  if (!Array.isArray(trackingNumbers) || trackingNumbers.length === 0) {
    throw new Error('يرجى تحديد شحنة واحدة على الأقل');
  }

  if (assignmentType === 'driver' && !driver?.id) {
    throw new Error('يرجى اختيار المندوب المطلوب');
  }

  if (assignmentType === 'branch' && !branch?.id) {
    throw new Error('يرجى اختيار الفرع المطلوب');
  }

  const assigneeName = assignmentType === 'driver' ? (driver.name || driver.id) : (branch.name || branch.id);
  const assigneePhone = assignmentType === 'driver' ? (driver.phone || '') : (branch.phone || '');
  const assigneeCity = assignmentType === 'driver' ? (driver.zone || '') : (branch.city || '');

  const { data, error } = await supabase.rpc('fn_bulk_assign_and_create_trip', {
    p_tracking_numbers: trackingNumbers,
    p_assignment_type: assignmentType,
    p_driver_id: assignmentType === 'driver' ? driver.id : null,
    p_branch_id: assignmentType === 'branch' ? branch.id : null,
    p_assignee_name: assigneeName,
    p_assignee_phone: assigneePhone,
    p_assignee_city: assigneeCity,
    p_source_branch_id: sourceBranchId || 'MAIN',
    p_notes: notes || '',
    p_actor: actor || 'المدير العام',
  });

  if (error) {
    throw new Error(`تعذر إنشاء الرحلة وتنفيذ الإسناد الجماعي: ${error.message}`);
  }

  return data; // { tripId, tripNumber, assignmentType, assigneeName, assignedCount, status }
}

export async function updateCoreTripStatus(tripId, newStatus) {
  if (!tripId || !newStatus) return null;
  const { error } = await supabase
    .from('core_trips')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', tripId);

  if (error) {
    throw new Error(`تعذر تحديث حالة الرحلة: ${error.message}`);
  }
  return { tripId, status: newStatus };
}
