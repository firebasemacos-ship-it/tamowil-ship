import { supabase } from './supabaseClient.js';
import { recordSafeTransaction, getSafes } from './mockData.js';

export const PARTNER_STATUSES = [
  'Received',
  'Delivered',
  'Delivery Failed',
  'Closed',
  'Returned to Partner',
];

export const PARTNER_STATUS_META = {
  Received: {
    ar: 'تم الاستلام',
    en: 'Received',
    bg: 'rgba(99, 102, 241, 0.14)',
    color: '#818CF8',
    border: 'rgba(99, 102, 241, 0.32)',
  },
  Delivered: {
    ar: 'تم التسليم',
    en: 'Delivered',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#10B981',
    border: 'rgba(16, 185, 129, 0.32)',
  },
  'Delivery Failed': {
    ar: 'تعذر التسليم',
    en: 'Delivery Failed',
    bg: 'rgba(245, 158, 11, 0.15)',
    color: '#F59E0B',
    border: 'rgba(245, 158, 11, 0.35)',
  },
  Closed: {
    ar: 'تم الإقفال',
    en: 'Closed',
    bg: 'rgba(6, 182, 212, 0.14)',
    color: '#22D3EE',
    border: 'rgba(6, 182, 212, 0.32)',
  },
  'Returned to Partner': {
    ar: 'تم الإرجاع للجهة المتعاونة',
    en: 'Returned to Partner',
    bg: 'rgba(239, 68, 68, 0.14)',
    color: '#F87171',
    border: 'rgba(239, 68, 68, 0.32)',
  },
};

export const ENTITY_TYPES = {
  driver: { ar: 'مندوب / سائق', en: 'Driver / Courier' },
  company: { ar: 'شركة / مكتب', en: 'Company / Office' },
};

const PARTNERS_STORAGE_KEY = 'tamowil_cooperating_entities_store_v1';
const PARTNERS_META_SAFE_ID = 'SYS-COOPERATING-ENTITIES-STORE';

const EMPTY_STORE = {
  partners: [],
  trips: [],
  shipments: [],
  logs: [],
  custodies: [],
  settlements: [],
};

let nativeTablesAvailable = null; // null = unchecked, true = native PostgreSQL tables, false = Supabase meta store
let cachedStore = null;
let lastSyncAt = 0;

function safeNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function genId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

async function checkNativeTables() {
  if (nativeTablesAvailable !== null) return nativeTablesAvailable;
  try {
    const { error } = await supabase.from('cooperating_entities').select('id').limit(1);
    nativeTablesAvailable = !error;
  } catch {
    nativeTablesAvailable = false;
  }
  return nativeTablesAvailable;
}

function getLocalStore() {
  if (cachedStore) return cachedStore;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(PARTNERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        cachedStore = {
          partners: Array.isArray(parsed.partners) ? parsed.partners : [],
          trips: Array.isArray(parsed.trips) ? parsed.trips : [],
          shipments: Array.isArray(parsed.shipments) ? parsed.shipments : [],
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          custodies: Array.isArray(parsed.custodies) ? parsed.custodies : [],
          settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
        };
        return cachedStore;
      }
    } catch {}
  }
  cachedStore = JSON.parse(JSON.stringify(EMPTY_STORE));
  return cachedStore;
}

function saveLocalStore(store) {
  cachedStore = store;
  lastSyncAt = Date.now();
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PARTNERS_STORAGE_KEY, JSON.stringify(store));
    } catch {}
  }
}

async function fetchMetaStore(forceRemote = false) {
  const now = Date.now();
  if (!forceRemote && cachedStore && now - lastSyncAt < 1500) {
    return cachedStore;
  }
  const local = getLocalStore();
  try {
    const { data, error } = await supabase
      .from('safes')
      .select('notes')
      .eq('id', PARTNERS_META_SAFE_ID)
      .maybeSingle();

    if (!error && data && data.notes) {
      const parsed = JSON.parse(data.notes);
      const merged = {
        partners: Array.isArray(parsed.partners) ? parsed.partners : [],
        trips: Array.isArray(parsed.trips) ? parsed.trips : [],
        shipments: Array.isArray(parsed.shipments) ? parsed.shipments : [],
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        custodies: Array.isArray(parsed.custodies) ? parsed.custodies : [],
        settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
      };
      saveLocalStore(merged);
      return merged;
    }
  } catch (e) {
    console.warn('fetchMetaStore warning:', e);
  }
  return local;
}

async function persistMetaStore(nextStore) {
  saveLocalStore(nextStore);
  const payload = JSON.stringify(nextStore);
  const { error } = await supabase.from('safes').upsert(
    {
      id: PARTNERS_META_SAFE_ID,
      name: '__SYSTEM_COOPERATING_ENTITIES__',
      code: 'SYS_META',
      branch: 'SYSTEM',
      initial_balance: 0,
      balance: 0,
      active: false,
      notes: payload,
    },
    { onConflict: 'id' }
  );
  if (error) {
    throw new Error(`تعذر حفظ بيانات الجهات المتعاونة في قاعدة البيانات: ${error.message}`);
  }
  return nextStore;
}

// ─── Native Supabase Fetchers (Used when SQL Migration is applied) ───────────
async function fetchNativeBundle() {
  const [pRes, tRes, sRes, lRes, cRes, stRes, stiRes] = await Promise.all([
    supabase.from('cooperating_entities').select('*').order('created_at', { ascending: false }),
    supabase.from('partner_trips').select('*').order('created_at', { ascending: false }),
    supabase.from('partner_shipments').select('*').order('created_at', { ascending: false }),
    supabase.from('partner_status_logs').select('*').order('changed_at', { ascending: false }),
    supabase.from('partner_custodies').select('*').order('created_at', { ascending: false }),
    supabase.from('partner_settlements').select('*').order('settled_at', { ascending: false }),
    supabase.from('partner_settlement_items').select('*'),
  ]);

  const shipMap = {};
  for (const s of sRes.data || []) {
    shipMap[s.id] = s;
  }

  const custodiesByStl = {};
  for (const c of cRes.data || []) {
    if (c.settlement_id) {
      if (!custodiesByStl[c.settlement_id]) custodiesByStl[c.settlement_id] = [];
      custodiesByStl[c.settlement_id].push({
        id: c.id,
        type: c.type,
        amount: safeNum(c.amount),
        description: c.description || '',
      });
    }
  }

  const itemsByStl = {};
  for (const it of stiRes.data || []) {
    if (!itemsByStl[it.settlement_id]) itemsByStl[it.settlement_id] = [];
    const matchedShip = shipMap[it.shipment_id] || {};
    itemsByStl[it.settlement_id].push({
      id: it.id,
      shipmentId: it.shipment_id,
      trackingCode: it.tracking_code,
      receiverName: matchedShip.receiver_name || '-',
      receiverPhone: matchedShip.receiver_phone || '-',
      amount: safeNum(it.amount),
      isPrepaid: !!it.is_prepaid,
      statusAtSettlement: it.status_at_settlement,
    });
  }

  return {
    partners: (pRes.data || []).map((p) => ({
      id: p.id,
      name: p.name,
      phone: p.phone,
      address: p.address || '',
      entityType: p.entity_type || 'driver',
      branchId: p.branch_id || 'MAIN',
      notes: p.notes || '',
      active: p.active !== false,
      createdAt: p.created_at,
    })),
    trips: (tRes.data || []).map((t) => ({
      id: t.id,
      partnerId: t.partner_id,
      tripNumber: Number(t.trip_number),
      deliveredByName: t.delivered_by_name,
      deliveredByPhone: t.delivered_by_phone,
      status: t.status || 'Received',
      notes: t.notes || '',
      branchId: t.branch_id || 'MAIN',
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    })),
    shipments: (sRes.data || []).map((s) => ({
      id: s.id,
      trackingCode: s.tracking_code,
      tripId: s.trip_id,
      partnerId: s.partner_id,
      receiverName: s.receiver_name,
      receiverPhone: s.receiver_phone,
      amount: safeNum(s.amount),
      isPrepaid: !!s.is_prepaid,
      status: s.status || 'Received',
      isSettled: !!s.is_settled,
      settlementId: s.settlement_id || null,
      treasuryTxId: s.treasury_tx_id || null,
      notes: s.notes || '',
      branchId: s.branch_id || 'MAIN',
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    })),
    logs: (lRes.data || []).map((l) => ({
      id: l.id,
      entityScope: l.entity_scope,
      targetId: l.target_id,
      partnerId: l.partner_id,
      oldStatus: l.old_status,
      newStatus: l.new_status,
      note: l.note || '',
      actor: l.actor || 'النظام',
      changedAt: l.changed_at,
    })),
    custodies: (cRes.data || []).map((c) => ({
      id: c.id,
      partnerId: c.partner_id,
      type: c.type,
      amount: safeNum(c.amount),
      description: c.description || '',
      isSettled: !!c.is_settled,
      settlementId: c.settlement_id || null,
      safeId: c.safe_id || 'SAFE-001',
      safeTxId: c.safe_tx_id || null,
      branchId: c.branch_id || 'MAIN',
      createdAt: c.created_at,
    })),
    settlements: (stRes.data || []).map((st) => ({
      id: st.id,
      settlementCode: st.settlement_code,
      partnerId: st.partner_id,
      partnerName: st.partner_name,
      deliveredCount: Number(st.delivered_count || 0),
      failedReturnedCount: Number(st.failed_returned_count || 0),
      grossDeliveredAmount: safeNum(st.gross_delivered_amount),
      custodyDeductions: safeNum(st.custody_deductions),
      netPayableAmount: safeNum(st.net_payable_amount),
      safeId: st.safe_id || 'SAFE-001',
      safeTxId: st.safe_tx_id || null,
      notes: st.notes || '',
      actor: st.actor || 'المدير العام',
      branchId: st.branch_id || 'MAIN',
      settledAt: st.settled_at,
      items: itemsByStl[st.id] || [],
      custodyItems: custodiesByStl[st.id] || [],
    })),
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

export async function getPartnersBundle(forceRemote = false) {
  if (await checkNativeTables()) {
    return fetchNativeBundle();
  }
  return fetchMetaStore(forceRemote);
}

/**
 * Pure financial calculator for a single Cooperating Entity
 */
export function computePartnerFinancials(partnerId, shipments = [], custodies = [], settlements = []) {
  const pShipments = shipments.filter((s) => s.partnerId === partnerId);
  const pCustodies = custodies.filter((c) => c.partnerId === partnerId);
  const pSettlements = settlements.filter((st) => st.partnerId === partnerId);

  const unsettledDelivered = pShipments.filter((s) => s.status === 'Delivered' && !s.isSettled);
  const unsettledFailedOrReturned = pShipments.filter(
    (s) => (s.status === 'Delivery Failed' || s.status === 'Returned to Partner') && !s.isSettled
  );
  const unsettledReceived = pShipments.filter((s) => s.status === 'Received' && !s.isSettled);

  // Total due TO partner from delivered non-prepaid shipments (not yet settled)
  const dueToPartnerShipments = unsettledDelivered
    .filter((s) => !s.isPrepaid)
    .reduce((sum, s) => sum + safeNum(s.amount), 0);

  // Credits added manually to partner (not yet settled)
  const unsettledCredits = pCustodies
    .filter((c) => !c.isSettled && c.type === 'credit')
    .reduce((sum, c) => sum + safeNum(c.amount), 0);

  // Advances / deductions owed BY partner (not yet settled)
  const owedByPartner = pCustodies
    .filter((c) => !c.isSettled && (c.type === 'deduction' || c.type === 'advance'))
    .reduce((sum, c) => sum + safeNum(c.amount), 0);

  const totalDueToPartner = dueToPartnerShipments + unsettledCredits;
  const netBalance = totalDueToPartner - owedByPartner;

  // Lifetime settled payouts
  const totalSettledPaid = pSettlements.reduce((sum, st) => sum + safeNum(st.netPayableAmount), 0);

  // Pending / In-progress value (Received, not yet delivered)
  const inProgressCodValue = unsettledReceived
    .filter((s) => !s.isPrepaid)
    .reduce((sum, s) => sum + safeNum(s.amount), 0);

  return {
    totalShipments: pShipments.length,
    receivedCount: unsettledReceived.length,
    deliveredUnsettledCount: unsettledDelivered.length,
    failedReturnedUnsettledCount: unsettledFailedOrReturned.length,
    closedCount: pShipments.filter((s) => s.status === 'Closed' || s.isSettled).length,
    prepaidCount: pShipments.filter((s) => s.isPrepaid).length,
    dueToPartnerShipments,
    unsettledCredits,
    totalDueToPartner,
    owedByPartner,
    netBalance,
    netPayableNow: Math.max(0, netBalance),
    totalSettledPaid,
    inProgressCodValue,
    settlementsCount: pSettlements.length,
    unsettledCustodies: pCustodies.filter((c) => !c.isSettled),
    unsettledDeliveredShipments: unsettledDelivered,
    unsettledReviewShipments: unsettledFailedOrReturned,
  };
}

export async function savePartner(partnerData) {
  const name = String(partnerData.name || '').trim();
  const phone = String(partnerData.phone || '').trim();
  const address = String(partnerData.address || '').trim();
  const entityType = partnerData.entityType === 'company' ? 'company' : 'driver';
  const branchId = partnerData.branchId || 'MAIN';
  const notes = String(partnerData.notes || '').trim();

  if (!name || !phone) {
    throw new Error('يرجى إدخال اسم الجهة المتعاونة ورقم الهاتف');
  }

  if (await checkNativeTables()) {
    const id = partnerData.id || genId('CP');
    const row = {
      id,
      name,
      phone,
      address,
      entity_type: entityType,
      branch_id: branchId,
      notes,
      active: partnerData.active !== false,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('cooperating_entities').upsert(row, { onConflict: 'id' });
    if (error) throw new Error(error.message);
    return { id, ...partnerData };
  }

  const store = await fetchMetaStore(true);
  const now = new Date().toISOString();
  const next = { ...store, partners: [...store.partners] };

  if (partnerData.id) {
    const idx = next.partners.findIndex((p) => p.id === partnerData.id);
    if (idx !== -1) {
      next.partners[idx] = {
        ...next.partners[idx],
        name,
        phone,
        address,
        entityType,
        notes,
        active: partnerData.active !== false,
        updatedAt: now,
      };
      await persistMetaStore(next);
      return next.partners[idx];
    }
  }

  const created = {
    id: genId('CP'),
    name,
    phone,
    address,
    entityType,
    branchId,
    notes,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  next.partners.unshift(created);
  await persistMetaStore(next);
  return created;
}

export async function deletePartner(partnerId) {
  const bundle = await getPartnersBundle(true);
  const fin = computePartnerFinancials(partnerId, bundle.shipments, bundle.custodies, bundle.settlements);
  if (fin.totalDueToPartner > 0 || fin.owedByPartner > 0) {
    throw new Error('لا يمكن حذف جهة متعاونة لديها مستحقات أو عُهد غير مسوّاة. يرجى إجراء التسوية المالية أولاً.');
  }

  if (await checkNativeTables()) {
    const { error } = await supabase.from('cooperating_entities').delete().eq('id', partnerId);
    if (error) throw new Error(error.message);
    return true;
  }

  const store = await fetchMetaStore(true);
  const next = {
    ...store,
    partners: store.partners.filter((p) => p.id !== partnerId),
    trips: store.trips.filter((t) => t.partnerId !== partnerId),
    shipments: store.shipments.filter((s) => s.partnerId !== partnerId),
    logs: store.logs.filter((l) => l.partnerId !== partnerId),
    custodies: store.custodies.filter((c) => c.partnerId !== partnerId),
    settlements: store.settlements.filter((st) => st.partnerId !== partnerId),
  };
  await persistMetaStore(next);
  return true;
}

/**
 * Create a new Trip for a Partner with strictly independent per-partner auto-increment (1, 2, 3...)
 */
export async function createPartnerTrip({
  partnerId,
  deliveredByName,
  deliveredByPhone,
  notes = '',
  shipments = [],
  branchId = 'MAIN',
  actor = 'المدير العام',
}) {
  if (!partnerId) throw new Error('يرجى تحديد الجهة المتعاونة');
  if (!String(deliveredByName || '').trim() || !String(deliveredByPhone || '').trim()) {
    throw new Error('يرجى إدخال اسم ورقم هاتف المُسلّم للرحلة');
  }

  const validShipments = (shipments || []).filter(
    (s) => String(s.receiverName || '').trim() && String(s.receiverPhone || '').trim()
  );

  if (await checkNativeTables()) {
    const { data, error } = await supabase.rpc('fn_create_partner_trip', {
      p_partner_id: partnerId,
      p_delivered_by_name: deliveredByName.trim(),
      p_delivered_by_phone: deliveredByPhone.trim(),
      p_notes: notes.trim(),
      p_branch_id: branchId,
      p_actor: actor,
      p_shipments: validShipments.map((s) => ({
        receiverName: s.receiverName.trim(),
        receiverPhone: s.receiverPhone.trim(),
        amount: Math.max(0, safeNum(s.amount)),
        isPrepaid: !!s.isPrepaid,
        notes: String(s.notes || '').trim(),
      })),
    });
    if (error) throw new Error(error.message);
    const updated = await fetchNativeBundle();
    const createdTrip = updated.trips.find((t) => t.id === data.tripId);
    const createdShipments = updated.shipments.filter((s) => s.tripId === data.tripId);
    return { trip: createdTrip, shipments: createdShipments };
  }

  const store = await fetchMetaStore(true);
  const now = new Date().toISOString();

  // Independent per-partner auto-increment (1, 2, 3...)
  const partnerTrips = store.trips.filter((t) => t.partnerId === partnerId);
  const maxTripNum = partnerTrips.reduce((m, t) => Math.max(m, Number(t.tripNumber || 0)), 0);
  const nextTripNumber = maxTripNum + 1;

  const tripId = genId('PTRIP');
  const tripObj = {
    id: tripId,
    partnerId,
    tripNumber: nextTripNumber,
    deliveredByName: deliveredByName.trim(),
    deliveredByPhone: deliveredByPhone.trim(),
    status: 'Received',
    notes: String(notes || '').trim(),
    branchId,
    createdAt: now,
    updatedAt: now,
  };

  const newLogs = [
    {
      id: genId('PLOG'),
      entityScope: 'trip',
      targetId: tripId,
      partnerId,
      oldStatus: null,
      newStatus: 'Received',
      note: `إنشاء واستلام رحلة رقم ${nextTripNumber} (المُسلّم: ${deliveredByName.trim()})`,
      actor,
      changedAt: now,
    },
  ];

  const newShipments = validShipments.map((s, idx) => {
    const sId = `${genId('PSHP')}-${idx + 1}`;
    const randSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const trackingCode = `CP-${nextTripNumber}-${String(idx + 1).padStart(2, '0')}-${randSuffix}`;
    newLogs.push({
      id: `${genId('PLOG')}-S${idx + 1}`,
      entityScope: 'shipment',
      targetId: sId,
      partnerId,
      oldStatus: null,
      newStatus: 'Received',
      note: `استلام الشحنة ضمن رحلة رقم ${nextTripNumber}`,
      actor,
      changedAt: now,
    });
    return {
      id: sId,
      trackingCode,
      tripId,
      partnerId,
      receiverName: s.receiverName.trim(),
      receiverPhone: s.receiverPhone.trim(),
      amount: Math.max(0, safeNum(s.amount)),
      isPrepaid: !!s.isPrepaid,
      status: 'Received',
      isSettled: false,
      settlementId: null,
      treasuryTxId: null,
      notes: String(s.notes || '').trim(),
      branchId,
      createdAt: now,
      updatedAt: now,
    };
  });

  const nextStore = {
    ...store,
    trips: [tripObj, ...store.trips],
    shipments: [...newShipments, ...store.shipments],
    logs: [...newLogs, ...store.logs],
  };

  await persistMetaStore(nextStore);
  return { trip: tripObj, shipments: newShipments };
}

/**
 * Add 1 or more shipments dynamically to an existing trip after it was saved
 */
export async function addShipmentsToTrip({ tripId, shipments = [], actor = 'المدير العام' }) {
  const validShipments = (shipments || []).filter(
    (s) => String(s.receiverName || '').trim() && String(s.receiverPhone || '').trim()
  );
  if (validShipments.length === 0) {
    throw new Error('يرجى إدخال بيانات شحنة واحدة على الأقل');
  }

  const now = new Date().toISOString();

  if (await checkNativeTables()) {
    const { data: trip, error: tErr } = await supabase.from('partner_trips').select('*').eq('id', tripId).single();
    if (tErr || !trip) throw new Error('الرحلة غير موجودة');

    const { count } = await supabase
      .from('partner_shipments')
      .select('id', { count: 'exact', head: true })
      .eq('trip_id', tripId);

    const startIdx = Number(count || 0);
    const rows = [];
    const logRows = [];

    validShipments.forEach((s, idx) => {
      const sId = `${genId('PSHP')}-${idx + 1}`;
      const seq = startIdx + idx + 1;
      const trackingCode = `CP-${trip.trip_number}-${String(seq).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
      rows.push({
        id: sId,
        tracking_code: trackingCode,
        trip_id: tripId,
        partner_id: trip.partner_id,
        receiver_name: s.receiverName.trim(),
        receiver_phone: s.receiverPhone.trim(),
        amount: Math.max(0, safeNum(s.amount)),
        is_prepaid: !!s.isPrepaid,
        status: 'Received',
        notes: String(s.notes || '').trim(),
        branch_id: trip.branch_id || 'MAIN',
      });
      logRows.push({
        id: `${genId('PLOG')}-A${idx + 1}`,
        entity_scope: 'shipment',
        target_id: sId,
        partner_id: trip.partner_id,
        old_status: null,
        new_status: 'Received',
        note: `إضافة شحنة جديدة إلى رحلة رقم ${trip.trip_number}`,
        actor,
      });
    });

    const { error: insErr } = await supabase.from('partner_shipments').insert(rows);
    if (insErr) throw new Error(insErr.message);
    await supabase.from('partner_status_logs').insert(logRows);
    return rows;
  }

  const store = await fetchMetaStore(true);
  const trip = store.trips.find((t) => t.id === tripId);
  if (!trip) throw new Error('الرحلة غير موجودة');

  const existingCount = store.shipments.filter((s) => s.tripId === tripId).length;
  const newShipments = [];
  const newLogs = [];

  validShipments.forEach((s, idx) => {
    const sId = `${genId('PSHP')}-${idx + 1}`;
    const seq = existingCount + idx + 1;
    const trackingCode = `CP-${trip.tripNumber}-${String(seq).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    newShipments.push({
      id: sId,
      trackingCode,
      tripId,
      partnerId: trip.partnerId,
      receiverName: s.receiverName.trim(),
      receiverPhone: s.receiverPhone.trim(),
      amount: Math.max(0, safeNum(s.amount)),
      isPrepaid: !!s.isPrepaid,
      status: 'Received',
      isSettled: false,
      settlementId: null,
      treasuryTxId: null,
      notes: String(s.notes || '').trim(),
      branchId: trip.branchId || 'MAIN',
      createdAt: now,
      updatedAt: now,
    });
    newLogs.push({
      id: `${genId('PLOG')}-A${idx + 1}`,
      entityScope: 'shipment',
      targetId: sId,
      partnerId: trip.partnerId,
      oldStatus: null,
      newStatus: 'Received',
      note: `إضافة شحنة جديدة إلى رحلة رقم ${trip.tripNumber}`,
      actor,
      changedAt: now,
    });
  });

  const nextStore = {
    ...store,
    shipments: [...newShipments, ...store.shipments],
    logs: [...newLogs, ...store.logs],
  };
  await persistMetaStore(nextStore);
  return newShipments;
}

export async function updatePartnerShipmentDetails({
  shipmentId,
  receiverName,
  receiverPhone,
  amount,
  isPrepaid,
  notes = '',
}) {
  if (await checkNativeTables()) {
    const { data: existing } = await supabase.from('partner_shipments').select('*').eq('id', shipmentId).single();
    if (!existing) throw new Error('الشحنة غير موجودة');
    if (existing.is_settled || existing.status === 'Delivered') {
      throw new Error('لا يمكن تعديل القيمة المالية لشحنة تم تسليمها أو تسويتها بالفعل');
    }
    const { error } = await supabase
      .from('partner_shipments')
      .update({
        receiver_name: String(receiverName || '').trim(),
        receiver_phone: String(receiverPhone || '').trim(),
        amount: Math.max(0, safeNum(amount)),
        is_prepaid: !!isPrepaid,
        notes: String(notes || '').trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', shipmentId);
    if (error) throw new Error(error.message);
    return true;
  }

  const store = await fetchMetaStore(true);
  const idx = store.shipments.findIndex((s) => s.id === shipmentId);
  if (idx === -1) throw new Error('الشحنة غير موجودة');
  const existing = store.shipments[idx];
  if (existing.isSettled || existing.status === 'Delivered') {
    throw new Error('لا يمكن تعديل القيمة المالية لشحنة تم تسليمها أو تسويتها بالفعل');
  }

  const nextShipments = [...store.shipments];
  nextShipments[idx] = {
    ...existing,
    receiverName: String(receiverName || '').trim(),
    receiverPhone: String(receiverPhone || '').trim(),
    amount: Math.max(0, safeNum(amount)),
    isPrepaid: !!isPrepaid,
    notes: String(notes || '').trim(),
    updatedAt: new Date().toISOString(),
  };

  await persistMetaStore({ ...store, shipments: nextShipments });
  return nextShipments[idx];
}

export async function deletePartnerShipment(shipmentId) {
  if (await checkNativeTables()) {
    const { data: existing } = await supabase.from('partner_shipments').select('*').eq('id', shipmentId).single();
    if (!existing) return true;
    if (existing.is_settled || existing.treasury_tx_id) {
      throw new Error('لا يمكن حذف شحنة مرتبطة بحركة خزينة أو تسوية مالية');
    }
    const { error } = await supabase.from('partner_shipments').delete().eq('id', shipmentId);
    if (error) throw new Error(error.message);
    return true;
  }

  const store = await fetchMetaStore(true);
  const existing = store.shipments.find((s) => s.id === shipmentId);
  if (!existing) return true;
  if (existing.isSettled || existing.treasuryTxId) {
    throw new Error('لا يمكن حذف شحنة مرتبطة بحركة خزينة أو تسوية مالية');
  }

  await persistMetaStore({
    ...store,
    shipments: store.shipments.filter((s) => s.id !== shipmentId),
  });
  return true;
}

export async function updatePartnerTripStatus({ tripId, newStatus, note = '', actor = 'المدير العام' }) {
  if (!PARTNER_STATUSES.includes(newStatus)) {
    throw new Error('حالة الرحلة غير صالحة');
  }

  const now = new Date().toISOString();
  if (await checkNativeTables()) {
    const { data: trip } = await supabase.from('partner_trips').select('*').eq('id', tripId).single();
    if (!trip) throw new Error('الرحلة غير موجودة');
    const { error } = await supabase
      .from('partner_trips')
      .update({ status: newStatus, updated_at: now })
      .eq('id', tripId);
    if (error) throw new Error(error.message);
    await supabase.from('partner_status_logs').insert({
      id: genId('PLOG'),
      entity_scope: 'trip',
      target_id: tripId,
      partner_id: trip.partner_id,
      old_status: trip.status,
      new_status: newStatus,
      note: note || `تحديث حالة الرحلة رقم ${trip.trip_number}`,
      actor,
    });
    return true;
  }

  const store = await fetchMetaStore(true);
  const idx = store.trips.findIndex((t) => t.id === tripId);
  if (idx === -1) throw new Error('الرحلة غير موجودة');
  const oldStatus = store.trips[idx].status;
  if (oldStatus === newStatus) return store.trips[idx];

  const nextTrips = [...store.trips];
  nextTrips[idx] = { ...nextTrips[idx], status: newStatus, updatedAt: now };

  const newLog = {
    id: genId('PLOG'),
    entityScope: 'trip',
    targetId: tripId,
    partnerId: nextTrips[idx].partnerId,
    oldStatus,
    newStatus,
    note: note || `تحديث حالة الرحلة رقم ${nextTrips[idx].tripNumber}`,
    actor,
    changedAt: now,
  };

  await persistMetaStore({
    ...store,
    trips: nextTrips,
    logs: [newLog, ...store.logs],
  });
  return nextTrips[idx];
}

// In-flight lock to prevent double clicks from duplicating treasury Cash-In
const inFlightShipmentStatus = new Set();

/**
 * Atomic Shipment Status Update + Automatic Main Treasury Cash-In (or Reversal)
 */
export async function updatePartnerShipmentStatus({
  shipmentId,
  newStatus,
  safeId = 'SAFE-001',
  note = '',
  actor = 'المدير العام',
}) {
  if (!PARTNER_STATUSES.includes(newStatus)) {
    throw new Error('حالة الشحنة غير صالحة');
  }
  const lockKey = `${shipmentId}_${newStatus}`;
  if (inFlightShipmentStatus.has(lockKey)) return null;
  inFlightShipmentStatus.add(lockKey);

  try {
    if (await checkNativeTables()) {
      const { data, error } = await supabase.rpc('fn_update_partner_shipment_status', {
        p_shipment_id: shipmentId,
        p_new_status: newStatus,
        p_safe_id: safeId || 'SAFE-001',
        p_note: note || '',
        p_actor: actor || 'المدير العام',
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const store = await fetchMetaStore(true);
    const idx = store.shipments.findIndex((s) => s.id === shipmentId);
    if (idx === -1) throw new Error('الشحنة غير موجودة');

    const ship = store.shipments[idx];
    if (ship.status === newStatus) return ship;

    if (ship.isSettled && newStatus !== 'Closed') {
      throw new Error('لا يمكن تعديل حالة شحنة تمت تسويتها مالياً بالفعل');
    }

    const partner = store.partners.find((p) => p.id === ship.partnerId);
    const trip = store.trips.find((t) => t.id === ship.tripId);
    const now = new Date().toISOString();
    const targetSafeId = safeId || 'SAFE-001';

    let nextTreasuryTxId = ship.treasuryTxId || null;
    let performedTreasuryOp = null; // 'deposit' | 'withdrawal' for compensating rollback

    // 1. Automatic Cash-In to Main Treasury when transitioning to Delivered (non-prepaid, amount > 0)
    if (
      newStatus === 'Delivered' &&
      ship.status !== 'Delivered' &&
      !ship.isPrepaid &&
      safeNum(ship.amount) > 0 &&
      !ship.treasuryTxId
    ) {
      const desc = `تحصيل شحنة جهة متعاونة (${partner?.name || 'جهة متعاونة'}) - رحلة #${trip?.tripNumber || '-'} - شحنة ${ship.trackingCode}`;
      await recordSafeTransaction({
        safeId: targetSafeId,
        type: 'deposit',
        amount: safeNum(ship.amount),
        description: desc,
        ref: ship.trackingCode,
      });
      nextTreasuryTxId = `DEP-${ship.trackingCode}`;
      performedTreasuryOp = 'deposit';
    }
    // 2. Automatic Reversal if moving OUT of Delivered before settlement
    else if (
      ship.status === 'Delivered' &&
      ['Received', 'Delivery Failed', 'Returned to Partner'].includes(newStatus) &&
      ship.treasuryTxId &&
      !ship.isPrepaid &&
      safeNum(ship.amount) > 0
    ) {
      const desc = `عكس تحصيل شحنة جهة متعاونة (${partner?.name || 'جهة متعاونة'}) - شحنة ${ship.trackingCode}`;
      await recordSafeTransaction({
        safeId: targetSafeId,
        type: 'withdrawal',
        amount: safeNum(ship.amount),
        description: desc,
        ref: `REV-${ship.trackingCode}`,
      });
      nextTreasuryTxId = null;
      performedTreasuryOp = 'withdrawal';
    }

    const nextShipments = [...store.shipments];
    nextShipments[idx] = {
      ...ship,
      status: newStatus,
      treasuryTxId: nextTreasuryTxId,
      updatedAt: now,
    };

    const newLog = {
      id: genId('PLOG'),
      entityScope: 'shipment',
      targetId: shipmentId,
      partnerId: ship.partnerId,
      oldStatus: ship.status,
      newStatus,
      note:
        note ||
        (performedTreasuryOp === 'deposit'
          ? `تم التسليم وإيداع ${safeNum(ship.amount)} د.ل تلقائياً في الخزينة الرئيسية`
          : performedTreasuryOp === 'withdrawal'
          ? `تم التراجع عن التسليم وعكس ${safeNum(ship.amount)} د.ل من الخزينة الرئيسية`
          : ''),
      actor,
      changedAt: now,
    };

    try {
      await persistMetaStore({
        ...store,
        shipments: nextShipments,
        logs: [newLog, ...store.logs],
      });
    } catch (persistErr) {
      // Compensating Rollback to preserve strict treasury consistency
      if (performedTreasuryOp === 'deposit') {
        await recordSafeTransaction({
          safeId: targetSafeId,
          type: 'withdrawal',
          amount: safeNum(ship.amount),
          description: `تراجع آلي (Rollback) - شحنة ${ship.trackingCode}`,
          ref: `RB-${ship.trackingCode}`,
        }).catch(() => {});
      } else if (performedTreasuryOp === 'withdrawal') {
        await recordSafeTransaction({
          safeId: targetSafeId,
          type: 'deposit',
          amount: safeNum(ship.amount),
          description: `إعادة قيد آلي (Rollback) - شحنة ${ship.trackingCode}`,
          ref: `RB-${ship.trackingCode}`,
        }).catch(() => {});
      }
      throw persistErr;
    }

    return nextShipments[idx];
  } finally {
    inFlightShipmentStatus.delete(lockKey);
  }
}

/**
 * Record Financial Custody / Advance / Deduction / Credit on a Cooperating Entity
 */
export async function addPartnerCustody({
  partnerId,
  type = 'deduction', // 'advance' | 'deduction' | 'credit'
  amount,
  description = '',
  affectSafe = false,
  safeId = 'SAFE-001',
  branchId = 'MAIN',
  actor = 'المدير العام',
}) {
  const amt = safeNum(amount);
  if (!partnerId || amt <= 0) {
    throw new Error('يرجى إدخال مبلغ مالي صحيح أكبر من صفر');
  }

  const targetSafeId = safeId || 'SAFE-001';
  const custodyId = genId('PCUST');
  let safeTxId = null;

  const bundle = await getPartnersBundle(true);
  const partner = bundle.partners.find((p) => p.id === partnerId);
  if (!partner) throw new Error('الجهة المتعاونة غير موجودة');

  // If cash advance is paid out directly from Main Treasury
  if (type === 'advance' && affectSafe) {
    await recordSafeTransaction({
      safeId: targetSafeId,
      type: 'withdrawal',
      amount: amt,
      description: `عُهدة / سلفة نقدية للجهة المتعاونة (${partner.name}) - ${description || 'سلفة على الحساب'}`,
      ref: custodyId,
    });
    safeTxId = custodyId;
  }

  const now = new Date().toISOString();

  if (await checkNativeTables()) {
    const { error } = await supabase.from('partner_custodies').insert({
      id: custodyId,
      partner_id: partnerId,
      type,
      amount: amt,
      description: String(description || '').trim(),
      is_settled: false,
      safe_id: targetSafeId,
      safe_tx_id: safeTxId,
      branch_id: branchId,
    });
    if (error) {
      if (safeTxId) {
        await recordSafeTransaction({
          safeId: targetSafeId,
          type: 'deposit',
          amount: amt,
          description: `تراجع آلي لعهدة (${partner.name})`,
          ref: `RB-${custodyId}`,
        }).catch(() => {});
      }
      throw new Error(error.message);
    }
    return { id: custodyId };
  }

  const store = await fetchMetaStore(true);
  const created = {
    id: custodyId,
    partnerId,
    type,
    amount: amt,
    description: String(description || '').trim(),
    isSettled: false,
    settlementId: null,
    safeId: targetSafeId,
    safeTxId,
    branchId,
    actor,
    createdAt: now,
  };

  try {
    await persistMetaStore({
      ...store,
      custodies: [created, ...store.custodies],
    });
  } catch (err) {
    if (safeTxId) {
      await recordSafeTransaction({
        safeId: targetSafeId,
        type: 'deposit',
        amount: amt,
        description: `تراجع آلي لعهدة (${partner.name})`,
        ref: `RB-${custodyId}`,
      }).catch(() => {});
    }
    throw err;
  }
  return created;
}

const inFlightSettlements = new Set();

/**
 * Atomic Partner Financial Settlement + Automatic Main Treasury Cash-Out
 */
export async function createPartnerSettlement({
  partnerId,
  shipmentIds = [],
  custodyIds = [],
  safeId = 'SAFE-001',
  notes = '',
  actor = 'المدير العام',
  branchId = 'MAIN',
}) {
  if (!partnerId) throw new Error('يرجى تحديد الجهة المتعاونة');
  if (inFlightSettlements.has(partnerId)) {
    throw new Error('جاري تنفيذ تسوية حالياً لهذه الجهة، يرجى الانتظار لحظة...');
  }
  inFlightSettlements.add(partnerId);

  try {
    const targetSafeId = safeId || 'SAFE-001';

    if (await checkNativeTables()) {
      const { data, error } = await supabase.rpc('fn_create_partner_settlement', {
        p_partner_id: partnerId,
        p_shipment_ids: shipmentIds,
        p_custody_ids: custodyIds,
        p_safe_id: targetSafeId,
        p_notes: notes || '',
        p_actor: actor || 'المدير العام',
        p_branch_id: branchId || 'MAIN',
      });
      if (error) throw new Error(error.message);
      const updated = await fetchNativeBundle();
      return updated.settlements.find((st) => st.id === data.settlementId) || data;
    }

    const store = await fetchMetaStore(true);
    const partner = store.partners.find((p) => p.id === partnerId);
    if (!partner) throw new Error('الجهة المتعاونة غير موجودة');

    const selectedShipIds = new Set(shipmentIds);
    const selectedCustIds = new Set(custodyIds);

    const targetShipments = store.shipments.filter(
      (s) => s.partnerId === partnerId && !s.isSettled && selectedShipIds.has(s.id)
    );
    const targetCustodies = store.custodies.filter(
      (c) => c.partnerId === partnerId && !c.isSettled && selectedCustIds.has(c.id)
    );

    if (targetShipments.length === 0 && targetCustodies.length === 0) {
      throw new Error('يرجى تحديد شحنة أو عُهدة واحدة على الأقل لإتمام التسوية');
    }

    let deliveredCount = 0;
    let failedReturnedCount = 0;
    let grossDeliveredAmount = 0;

    for (const s of targetShipments) {
      if (s.status === 'Delivered') {
        deliveredCount += 1;
        if (!s.isPrepaid) {
          grossDeliveredAmount += safeNum(s.amount);
        }
      } else if (s.status === 'Delivery Failed' || s.status === 'Returned to Partner') {
        failedReturnedCount += 1;
      }
    }

    let custodyDeductions = 0;
    for (const c of targetCustodies) {
      if (c.type === 'deduction' || c.type === 'advance') {
        custodyDeductions += safeNum(c.amount);
      } else if (c.type === 'credit') {
        custodyDeductions -= safeNum(c.amount);
      }
    }

    const netPayableAmount = Math.max(0, grossDeliveredAmount - custodyDeductions);

    // Pre-validate Main Treasury balance before executing
    if (netPayableAmount > 0) {
      const safes = await getSafes();
      const targetSafe = safes.find((sf) => sf.id === targetSafeId);
      const availableBal = safeNum(targetSafe?.balance);
      if (availableBal < netPayableAmount) {
        throw new Error(
          `رصيد الخزينة الرئيسية (${targetSafe?.name || targetSafeId}) غير كافٍ لصرف التسوية. المتاح: ${availableBal.toLocaleString('ar-LY')} د.ل — المطلوب: ${netPayableAmount.toLocaleString('ar-LY')} د.ل`
        );
      }
    }

    const now = new Date().toISOString();
    const stlId = genId('PSTL');
    const stlCode = `CP-STL-${String(Date.now()).slice(-6)}`;
    let safeTxId = null;

    // 1. Execute Main Treasury Cash-Out (Withdrawal)
    if (netPayableAmount > 0) {
      await recordSafeTransaction({
        safeId: targetSafeId,
        type: 'withdrawal',
        amount: netPayableAmount,
        description: `صرف تسوية مالية للجهة المتعاونة: ${partner.name} (${stlCode}) — ${deliveredCount} شحنة مسلمة`,
        ref: stlCode,
      });
      safeTxId = `WDR-${stlCode}`;
    }

    // 2. Build Settlement Voucher & Mark Shipments/Custodies as Settled + Closed
    const settlementObj = {
      id: stlId,
      settlementCode: stlCode,
      partnerId,
      partnerName: partner.name,
      deliveredCount,
      failedReturnedCount,
      grossDeliveredAmount,
      custodyDeductions,
      netPayableAmount,
      safeId: targetSafeId,
      safeTxId,
      notes: String(notes || '').trim(),
      actor,
      branchId,
      settledAt: now,
      items: targetShipments.map((s) => ({
        shipmentId: s.id,
        trackingCode: s.trackingCode,
        receiverName: s.receiverName,
        receiverPhone: s.receiverPhone,
        amount: safeNum(s.amount),
        isPrepaid: !!s.isPrepaid,
        statusAtSettlement: s.status,
      })),
      custodyItems: targetCustodies.map((c) => ({
        id: c.id,
        type: c.type,
        amount: safeNum(c.amount),
        description: c.description,
      })),
    };

    const newLogs = [];
    const nextShipments = store.shipments.map((s) => {
      if (s.partnerId === partnerId && !s.isSettled && selectedShipIds.has(s.id)) {
        const closedStatus = s.status === 'Delivered' ? 'Closed' : s.status;
        newLogs.push({
          id: `${genId('PLOG')}-${s.id.slice(-4)}`,
          entityScope: 'shipment',
          targetId: s.id,
          partnerId,
          oldStatus: s.status,
          newStatus: closedStatus,
          note: `تمت التسوية المالية والإقفال بموجب سند ${stlCode}`,
          actor,
          changedAt: now,
        });
        return {
          ...s,
          isSettled: true,
          settlementId: stlId,
          status: closedStatus,
          updatedAt: now,
        };
      }
      return s;
    });

    const nextCustodies = store.custodies.map((c) => {
      if (c.partnerId === partnerId && !c.isSettled && selectedCustIds.has(c.id)) {
        return { ...c, isSettled: true, settlementId: stlId };
      }
      return c;
    });

    try {
      await persistMetaStore({
        ...store,
        shipments: nextShipments,
        custodies: nextCustodies,
        settlements: [settlementObj, ...store.settlements],
        logs: [...newLogs, ...store.logs],
      });
    } catch (persistErr) {
      // Compensating rollback to refund Main Treasury on persistence failure
      if (netPayableAmount > 0) {
        await recordSafeTransaction({
          safeId: targetSafeId,
          type: 'deposit',
          amount: netPayableAmount,
          description: `تراجع آلي لصرف تسوية (${stlCode})`,
          ref: `RB-${stlCode}`,
        }).catch(() => {});
      }
      throw persistErr;
    }

    return settlementObj;
  } finally {
    inFlightSettlements.delete(partnerId);
  }
}
