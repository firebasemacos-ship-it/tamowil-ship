'use client';
import React, { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import {
  PARTNER_STATUSES,
  PARTNER_STATUS_META,
  ENTITY_TYPES,
  computePartnerFinancials,
} from '@/services/partnerService';
import PartnerPrintTemplates from './PartnerPrintTemplates';

// ── Crisp SVG Icon Library (Zero Emojis) ──────────────────────────────────────
const Svg = ({ children, size = 16, ...p }) => (
  <svg
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    style={{ flexShrink: 0 }}
    {...p}
  >
    {children}
  </svg>
);

const Icon = {
  partners: <Svg size={20}><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><path d="M20 8v6M23 11h-6" /></Svg>,
  driver: <Svg size={16}><rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></Svg>,
  company: <Svg size={16}><rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" /></Svg>,
  plus: <Svg size={15}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Svg>,
  search: <Svg size={15}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></Svg>,
  back: <Svg size={16}><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></Svg>,
  trip: <Svg size={16}><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></Svg>,
  box: <Svg size={15}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></Svg>,
  wallet: <Svg size={16}><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></Svg>,
  print: <Svg size={15}><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></Svg>,
  edit: <Svg size={14}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></Svg>,
  trash: <Svg size={14}><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Svg>,
  clock: <Svg size={14}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></Svg>,
  check: <Svg size={15}><polyline points="20 6 9 17 4 12" /></Svg>,
  x: <Svg size={15}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg>,
  phone: <Svg size={13}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></Svg>,
  pin: <Svg size={13}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Svg>,
  safe: <Svg size={16}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></Svg>,
  receipt: <Svg size={15}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></Svg>,
  chevron: <Svg size={15}><polyline points="6 9 12 15 18 9" /></Svg>,
};

const EMPTY_SHIPMENT_ROW = () => ({
  receiverName: '',
  receiverPhone: '',
  amount: '',
  isPrepaid: false,
  notes: '',
});

// Smart search normalization helpers (whitespace-insensitive names & digits-only phones)
const normSearchText = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
const normSearchDigits = (s) => String(s || '').replace(/\D+/g, '');
const matchesPartnerShipmentQuery = (shipment, rawQuery) => {
  const trimmed = String(rawQuery || '').trim();
  if (!trimmed) return true;
  const qText = normSearchText(trimmed);
  const qDigits = normSearchDigits(trimmed);
  const codeMatch = shipment.trackingCode && normSearchText(shipment.trackingCode).includes(qText);
  const nameMatch = shipment.receiverName && normSearchText(shipment.receiverName).includes(qText);
  const phoneMatch = qDigits.length > 0 && shipment.receiverPhone && normSearchDigits(shipment.receiverPhone).includes(qDigits);
  return Boolean(codeMatch || nameMatch || phoneMatch);
};

const StatusPill = ({ status, isAr }) => {
  const m = PARTNER_STATUS_META[status] || PARTNER_STATUS_META.Received;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '8px',
        fontSize: '11px',
        fontWeight: 800,
        background: m.bg,
        color: m.color,
        border: `1px solid ${m.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: m.color }} />
      {isAr ? m.ar : m.en}
    </span>
  );
};

export default function CooperatingEntities() {
  const {
    lang,
    safes,
    cooperatingPartners,
    partnerTrips,
    partnerShipments,
    partnerLogs,
    partnerCustodies,
    partnerSettlements,
    saveCoopPartner,
    deleteCoopPartner,
    createCoopTrip,
    addShipmentsToCoopTrip,
    updateCoopShipmentDetails,
    deleteCoopShipment,
    updateCoopTripStatus,
    updateCoopShipmentStatus,
    addCoopCustody,
    createCoopSettlement,
  } = useApp();

  const isAr = lang === 'ar';
  const fmt = (v) => `${Number(v || 0).toLocaleString('ar-LY')} ${isAr ? 'د.ل' : 'LYD'}`;
  const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('ar-LY') : '—');

  // Main Safe reference (SAFE-001 or Branch Main Safe)
  const mainSafe = useMemo(() => {
    return (
      (safes || []).find((s) => s.id === 'SAFE-001' || (s.isMainSafe && !s.isCustodySafe)) ||
      (safes || []).find((s) => !s.isCustodySafe) ||
      { id: 'SAFE-001', name: 'الخزينة الرئيسية (المركز)', balance: 0 }
    );
  }, [safes]);

  // ── UI Navigation & Filter States ──────────────────────────────────────────
  const [selectedPartnerId, setSelectedPartnerId] = useState(null);
  const [partnerTab, setPartnerTab] = useState('trips'); // 'trips' | 'settlements' | 'shipments' | 'logs'
  const [expandedTripId, setExpandedTripId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [globalShipmentQuery, setGlobalShipmentQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'driver' | 'company'
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState('ALL');
  const [shipmentSearch, setShipmentSearch] = useState('');

  // Statement Print Period Filter
  const [statementTripFilter, setStatementTripFilter] = useState('ALL');
  const [statementDateFrom, setStatementDateFrom] = useState('');
  const [statementDateTo, setStatementDateTo] = useState('');

  // Toast Feedback
  const [toast, setToast] = useState(null);
  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  // ── Modals ─────────────────────────────────────────────────────────────────
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    id: '',
    name: '',
    phone: '',
    address: '',
    entityType: 'driver',
    notes: '',
  });

  const [showTripModal, setShowTripModal] = useState(false);
  const [tripForm, setTripForm] = useState({
    deliveredByName: '',
    deliveredByPhone: '',
    notes: '',
    shipments: [EMPTY_SHIPMENT_ROW()],
  });
  const [savingTrip, setSavingTrip] = useState(false);
  const [justCreatedTripBanner, setJustCreatedTripBanner] = useState(null);

  // Add Shipments to Existing Trip Modal
  const [addShipsTargetTrip, setAddShipsTargetTrip] = useState(null);
  const [extraShipRows, setExtraShipRows] = useState([EMPTY_SHIPMENT_ROW()]);

  // Edit Shipment Modal
  const [editingShipment, setEditingShipment] = useState(null);

  // Shipment Logs Modal
  const [logModalTarget, setLogModalTarget] = useState(null);

  // Custody Modal
  const [showCustodyModal, setShowCustodyModal] = useState(false);
  const [custodyForm, setCustodyForm] = useState({
    type: 'advance',
    amount: '',
    description: '',
    affectSafe: true,
  });

  // Settlement Builder Selections
  const [selectedStlShipIds, setSelectedStlShipIds] = useState([]);
  const [selectedStlCustIds, setSelectedStlCustIds] = useState([]);
  const [stlNotes, setStlNotes] = useState('');
  const [settlingNow, setSettlingNow] = useState(false);

  // Print Payload State (triggers window.print after render)
  const [printPayload, setPrintPayload] = useState(null);

  const triggerPrint = (payload) => {
    setPrintPayload(payload);
    setTimeout(() => {
      window.print();
    }, 260);
  };

  // ── Enriched Partner Calculations ──────────────────────────────────────────
  const enrichedPartners = useMemo(() => {
    return (cooperatingPartners || []).map((p) => {
      const fin = computePartnerFinancials(p.id, partnerShipments, partnerCustodies, partnerSettlements);
      const trips = (partnerTrips || [])
        .filter((t) => t.partnerId === p.id)
        .sort((a, b) => Number(b.tripNumber || 0) - Number(a.tripNumber || 0));
      return { ...p, financials: fin, trips };
    });
  }, [cooperatingPartners, partnerTrips, partnerShipments, partnerCustodies, partnerSettlements]);

  const activePartner = useMemo(
    () => enrichedPartners.find((p) => p.id === selectedPartnerId) || null,
    [enrichedPartners, selectedPartnerId]
  );

  // Global KPI Totals across all Cooperating Entities
  const globalTotals = useMemo(() => {
    return enrichedPartners.reduce(
      (acc, p) => {
        acc.totalPartners += 1;
        if (p.entityType === 'driver') acc.driversCount += 1;
        else acc.companiesCount += 1;
        acc.totalTrips += p.trips.length;
        acc.totalShipments += p.financials.totalShipments;
        acc.totalDueToPartners += p.financials.totalDueToPartner;
        acc.totalOwedByPartners += p.financials.owedByPartner;
        acc.totalNetPayable += p.financials.netPayableNow;
        acc.totalSettledPaid += p.financials.totalSettledPaid;
        return acc;
      },
      {
        totalPartners: 0,
        driversCount: 0,
        companiesCount: 0,
        totalTrips: 0,
        totalShipments: 0,
        totalDueToPartners: 0,
        totalOwedByPartners: 0,
        totalNetPayable: 0,
        totalSettledPaid: 0,
      }
    );
  }, [enrichedPartners]);

  // Pre-select all unsettled shipments & custodies when opening the Settlements tab
  const openPartnerProfile = (partner, options = {}) => {
    setSelectedPartnerId(partner.id);
    setPartnerTab(options.tab || 'trips');
    setJustCreatedTripBanner(null);
    const targetTripId = options.tripId || partner.trips[0]?.id || null;
    setExpandedTripId(targetTripId);
    setShipmentSearch('');
    syncSettlementDefaults(partner.id);
  };

  // Global search results across ALL partners' shipments
  const globalShipmentResults = useMemo(() => {
    const q = globalShipmentQuery.trim();
    if (!q) return [];
    const partnerMap = new Map((cooperatingPartners || []).map((p) => [p.id, p]));
    const tripMap = new Map((partnerTrips || []).map((t) => [t.id, t]));
    return (partnerShipments || [])
      .filter((s) => matchesPartnerShipmentQuery(s, q))
      .map((s) => ({
        shipment: s,
        partner: partnerMap.get(s.partnerId) || null,
        trip: tripMap.get(s.tripId) || null,
      }))
      .slice(0, 60);
  }, [globalShipmentQuery, partnerShipments, cooperatingPartners, partnerTrips]);

  const syncSettlementDefaults = (pId) => {
    const fin = computePartnerFinancials(pId, partnerShipments, partnerCustodies, partnerSettlements);
    setSelectedStlShipIds([
      ...fin.unsettledDeliveredShipments.map((s) => s.id),
      ...fin.unsettledReviewShipments.map((s) => s.id),
    ]);
    setSelectedStlCustIds(fin.unsettledCustodies.map((c) => c.id));
  };

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSavePartner = async (e) => {
    e.preventDefault();
    try {
      await saveCoopPartner(partnerForm);
      setShowPartnerModal(false);
      showToast('success', partnerForm.id ? 'تم تحديث بيانات الجهة المتعاونة بنجاح' : 'تم إنشاء حساب الجهة المتعاونة بنجاح');
    } catch (err) {
      showToast('error', err.message || 'حدث خطأ أثناء حفظ البيانات');
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    if (!activePartner) return;
    setSavingTrip(true);
    try {
      const result = await createCoopTrip({
        partnerId: activePartner.id,
        deliveredByName: tripForm.deliveredByName,
        deliveredByPhone: tripForm.deliveredByPhone,
        notes: tripForm.notes,
        shipments: tripForm.shipments,
      });
      setShowTripModal(false);
      setTripForm({
        deliveredByName: activePartner.name || '',
        deliveredByPhone: activePartner.phone || '',
        notes: '',
        shipments: [EMPTY_SHIPMENT_ROW()],
      });
      if (result?.trip) {
        setExpandedTripId(result.trip.id);
        setJustCreatedTripBanner({
          trip: result.trip,
          shipments: result.shipments || [],
        });
      }
      showToast('success', `تم إنشاء الرحلة رقم #${result?.trip?.tripNumber || ''} بنجاح! يمكنك طباعة المونيفيست الآن.`);
    } catch (err) {
      showToast('error', err.message || 'تعذر إنشاء الرحلة');
    } finally {
      setSavingTrip(false);
    }
  };

  const handleAddExtraShipments = async (e) => {
    e.preventDefault();
    if (!addShipsTargetTrip) return;
    try {
      await addShipmentsToCoopTrip({
        tripId: addShipsTargetTrip.id,
        shipments: extraShipRows,
      });
      setAddShipsTargetTrip(null);
      setExtraShipRows([EMPTY_SHIPMENT_ROW()]);
      showToast('success', 'تمت إضافة الشحنات الجديدة إلى الرحلة بنجاح');
    } catch (err) {
      showToast('error', err.message || 'تعذر إضافة الشحنات');
    }
  };

  const handleChangeShipmentStatus = async (shipment, newStatus) => {
    try {
      await updateCoopShipmentStatus({
        shipmentId: shipment.id,
        newStatus,
        safeId: mainSafe.id,
      });
      if (newStatus === 'Delivered' && !shipment.isPrepaid && Number(shipment.amount || 0) > 0) {
        showToast(
          'success',
          `تم التسليم وإيداع ${Number(shipment.amount).toLocaleString('ar-LY')} د.ل تلقائياً في الخزينة الرئيسية`
        );
      } else {
        showToast('success', `تم تحديث حالة الشحنة إلى: ${PARTNER_STATUS_META[newStatus]?.ar || newStatus}`);
      }
    } catch (err) {
      showToast('error', err.message || 'تعذر تحديث حالة الشحنة');
    }
  };

  const handleAddCustody = async (e) => {
    e.preventDefault();
    if (!activePartner) return;
    try {
      await addCoopCustody({
        partnerId: activePartner.id,
        type: custodyForm.type,
        amount: Number(custodyForm.amount),
        description: custodyForm.description,
        affectSafe: custodyForm.type === 'advance' ? custodyForm.affectSafe : false,
        safeId: mainSafe.id,
      });
      setShowCustodyModal(false);
      setCustodyForm({ type: 'advance', amount: '', description: '', affectSafe: true });
      showToast('success', 'تم تسجيل القيد المالي / العُهدة في حساب الجهة المتعاونة');
    } catch (err) {
      showToast('error', err.message || 'تعذر تسجيل العُهدة');
    }
  };

  const handleExecuteSettlement = async () => {
    if (!activePartner || settlingNow) return;
    setSettlingNow(true);
    try {
      const settlement = await createCoopSettlement({
        partnerId: activePartner.id,
        shipmentIds: selectedStlShipIds,
        custodyIds: selectedStlCustIds,
        safeId: mainSafe.id,
        notes: stlNotes,
      });
      setSelectedStlShipIds([]);
      setSelectedStlCustIds([]);
      setStlNotes('');
      showToast(
        'success',
        `تم اعتماد التسوية (${settlement?.settlementCode || ''}) وخصم ${Number(settlement?.netPayableAmount || 0).toLocaleString('ar-LY')} د.ل من الخزينة الرئيسية`
      );
      if (settlement) {
        triggerPrint({
          mode: 'statement',
          partner: activePartner,
          settlement,
        });
      }
    } catch (err) {
      showToast('error', err.message || 'تعذر تنفيذ التسوية المالية');
    } finally {
      setSettlingNow(false);
    }
  };

  const handlePrintAccountStatement = () => {
    if (!activePartner) return;
    let list = (partnerShipments || []).filter((s) => s.partnerId === activePartner.id);
    let label = 'كامل الحساب';
    if (statementTripFilter !== 'ALL') {
      list = list.filter((s) => s.tripId === statementTripFilter);
      const t = activePartner.trips.find((tr) => tr.id === statementTripFilter);
      label = t ? `رحلة رقم #${t.tripNumber}` : 'رحلة محددة';
    }
    if (statementDateFrom) {
      const fromD = new Date(statementDateFrom);
      fromD.setHours(0, 0, 0, 0);
      list = list.filter((s) => s.createdAt && new Date(s.createdAt) >= fromD);
      label += ` — من ${statementDateFrom}`;
    }
    if (statementDateTo) {
      const toD = new Date(statementDateTo);
      toD.setHours(23, 59, 59, 999);
      list = list.filter((s) => s.createdAt && new Date(s.createdAt) <= toD);
      label += ` إلى ${statementDateTo}`;
    }
    const custs = (partnerCustodies || []).filter((c) => c.partnerId === activePartner.id);
    triggerPrint({
      mode: 'statement',
      partner: activePartner,
      financials: activePartner.financials,
      shipments: list,
      custodies: custs,
      periodLabel: label,
    });
  };

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER HELPER: TOAST NOTIFICATION
  // ══════════════════════════════════════════════════════════════════════════
  const ToastBar = toast && (
    <div
      role="status"
      style={{
        position: 'fixed',
        top: '22px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999,
        padding: '13px 24px',
        borderRadius: '14px',
        fontWeight: 800,
        fontSize: '13.5px',
        color: '#fff',
        background: toast.type === 'error' ? '#DC2626' : '#059669',
        boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      {toast.type === 'error' ? Icon.x : Icon.check}
      <span>{toast.text}</span>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW B: PARTNER DETAIL WORKSPACE (ملف الجهة المتعاونة الكامل)
  // ══════════════════════════════════════════════════════════════════════════
  if (activePartner) {
    const p = activePartner;
    const fin = p.financials;
    const nextTripNumber =
      p.trips.reduce((m, t) => Math.max(m, Number(t.tripNumber || 0)), 0) + 1;

    const pAllShipments = (partnerShipments || []).filter((s) => s.partnerId === p.id);
    const pAllLogs = (partnerLogs || []).filter((l) => l.partnerId === p.id);
    const pAllCustodies = (partnerCustodies || []).filter((c) => c.partnerId === p.id);
    const pAllSettlements = (partnerSettlements || []).filter((st) => st.partnerId === p.id);

    // Filtered All Shipments tab
    const filteredPartnerShipments = pAllShipments.filter((s) => {
      if (shipmentStatusFilter !== 'ALL' && s.status !== shipmentStatusFilter) return false;
      if (shipmentSearch.trim()) {
        return matchesPartnerShipmentQuery(s, shipmentSearch);
      }
      return true;
    });

    // Quick partner-level shipment search matches (visible from any tab inside partner workspace)
    const quickPartnerSearchMatches = shipmentSearch.trim()
      ? pAllShipments
          .filter((s) => matchesPartnerShipmentQuery(s, shipmentSearch))
          .map((s) => ({
            shipment: s,
            trip: p.trips.find((t) => t.id === s.tripId) || null,
          }))
          .slice(0, 40)
      : [];

    // Live Settlement Builder calculation based on checkboxes
    const selShips = pAllShipments.filter((s) => !s.isSettled && selectedStlShipIds.includes(s.id));
    const selCusts = pAllCustodies.filter((c) => !c.isSettled && selectedStlCustIds.includes(c.id));
    const stlDeliveredShips = selShips.filter((s) => s.status === 'Delivered');
    const stlReviewShips = selShips.filter((s) => s.status === 'Delivery Failed' || s.status === 'Returned to Partner');
    const stlGrossDelivered = stlDeliveredShips
      .filter((s) => !s.isPrepaid)
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);
    const stlCustodyNet = selCusts.reduce(
      (sum, c) => sum + (c.type === 'credit' ? -Number(c.amount || 0) : Number(c.amount || 0)),
      0
    );
    const stlNetPayable = Math.max(0, stlGrossDelivered - stlCustodyNet);
    const hasEnoughLiquidity = Number(mainSafe.balance || 0) >= stlNetPayable;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {ToastBar}
        <PartnerPrintTemplates printPayload={printPayload} />

        {/* Partner Workspace Top Header */}
        <div
          className="glass-panel"
          style={{
            padding: '22px 26px',
            borderRadius: '22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
            background: 'linear-gradient(135deg, rgba(16,185,129,0.10), rgba(99,102,241,0.08))',
            border: '1px solid rgba(16,185,129,0.28)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                setSelectedPartnerId(null);
                setJustCreatedTripBanner(null);
              }}
              className="pro-btn-secondary"
              style={{ padding: '10px 16px' }}
            >
              {Icon.back}
              <span>{isAr ? 'العودة للجهات المتعاونة' : 'Back to Partners'}</span>
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 900, color: 'var(--text-primary)' }}>
                  {p.name}
                </h1>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 11px',
                    borderRadius: '99px',
                    fontSize: '11px',
                    fontWeight: 800,
                    background: p.entityType === 'company' ? 'rgba(99,102,241,0.15)' : 'rgba(6,182,212,0.15)',
                    color: p.entityType === 'company' ? '#818CF8' : '#22D3EE',
                  }}
                >
                  {p.entityType === 'company' ? Icon.company : Icon.driver}
                  {ENTITY_TYPES[p.entityType]?.ar}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  fontSize: '12.5px',
                  color: 'var(--text-secondary)',
                  marginTop: '6px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} dir="ltr">
                  {Icon.phone} {p.phone}
                </span>
                {p.address && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    {Icon.pin} {p.address}
                  </span>
                )}
                <span>• {p.trips.length} رحلة مسجلة</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                setTripForm({
                  deliveredByName: p.name || '',
                  deliveredByPhone: p.phone || '',
                  notes: '',
                  shipments: [EMPTY_SHIPMENT_ROW()],
                });
                setShowTripModal(true);
              }}
              className="glass-button"
              style={{
                padding: '11px 20px',
                background: 'linear-gradient(135deg, #10B981, #059669)',
              }}
            >
              {Icon.plus}
              <span>إنشاء رحلة (#{nextTripNumber})</span>
            </button>

            <button
              onClick={handlePrintAccountStatement}
              className="pro-btn-secondary"
              style={{ padding: '10px 16px' }}
            >
              {Icon.print}
              <span>كشف حساب (A4)</span>
            </button>

            <button
              onClick={() => {
                setPartnerForm({
                  id: p.id,
                  name: p.name,
                  phone: p.phone,
                  address: p.address || '',
                  entityType: p.entityType || 'driver',
                  notes: p.notes || '',
                });
                setShowPartnerModal(true);
              }}
              className="pro-btn-secondary"
              style={{ padding: '10px 14px' }}
              title="تعديل بيانات الجهة"
            >
              {Icon.edit}
            </button>
          </div>
        </div>

        {/* Immediate Post-Save Manifest Print Banner */}
        {justCreatedTripBanner && (
          <div
            className="glass-card"
            style={{
              padding: '16px 22px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(16,185,129,0.16), rgba(6,182,212,0.08))',
              border: '1px solid rgba(16,185,129,0.4)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: '#10B981',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {Icon.check}
              </div>
              <div>
                <div style={{ fontWeight: 900, fontSize: '14px', color: 'var(--text-primary)' }}>
                  تم حفظ الرحلة رقم #{justCreatedTripBanner.trip.tripNumber} بنجاح ({justCreatedTripBanner.shipments.length} شحنة)
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  يمكنك الآن طباعة مونيفيست الرحلة (مقاس A4) لتسليمه للمُسلّم ({justCreatedTripBanner.trip.deliveredByName}) كإثبات استلام رسمي.
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() =>
                  triggerPrint({
                    mode: 'manifest',
                    partner: p,
                    trip: justCreatedTripBanner.trip,
                    shipments: (partnerShipments || []).filter((s) => s.tripId === justCreatedTripBanner.trip.id),
                  })
                }
                className="glass-button"
                style={{ padding: '10px 18px', fontSize: '13px' }}
              >
                {Icon.print}
                <span>طباعة مونيفيست الرحلة (A4)</span>
              </button>
              <button
                onClick={() => setJustCreatedTripBanner(null)}
                className="pro-btn-secondary"
                style={{ padding: '10px 12px' }}
                title="إغلاق"
              >
                {Icon.x}
              </button>
            </div>
          </div>
        )}

        {/* Partner Financial Summary KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
          <div className="glass-card" style={{ padding: '18px', borderColor: 'rgba(16,185,129,0.28)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>إجمالي المستحقات للجهة (لها)</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#10B981', marginTop: '6px' }} dir="ltr">
              {fmt(fin.totalDueToPartner)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {fin.deliveredUnsettledCount} شحنة مسلمة غير مسوّاة
            </div>
          </div>

          <div className="glass-card" style={{ padding: '18px', borderColor: 'rgba(245,158,11,0.28)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>ما عليها (عُهد / سلف / خصومات)</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#F59E0B', marginTop: '6px' }} dir="ltr">
              {fmt(fin.owedByPartner)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {fin.unsettledCustodies.length} قيود عُهد مفتوحة
            </div>
          </div>

          <div className="glass-card" style={{ padding: '18px', borderColor: 'rgba(99,102,241,0.32)' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>صافي الرصيد القابل للتسوية</div>
            <div
              style={{
                fontSize: '22px',
                fontWeight: 900,
                color: fin.netBalance >= 0 ? '#818CF8' : '#EF4444',
                marginTop: '6px',
              }}
              dir="ltr"
            >
              {fmt(fin.netBalance)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {fin.netBalance > 0 ? 'مستحق للدفع من الخزينة الرئيسية' : fin.netBalance < 0 ? 'رصيد مدين على الجهة' : 'الحساب مصفّر حالياً'}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>إجمالي المدفوع بالتسويات</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#22D3EE', marginTop: '6px' }} dir="ltr">
              {fmt(fin.totalSettledPaid)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {fin.settlementsCount} سندات تسوية معتمدة
            </div>
          </div>

          <div className="glass-card" style={{ padding: '18px' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>قيد التوصيل (تم الاستلام)</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '6px' }} dir="ltr">
              {fmt(fin.inProgressCodValue)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {fin.receivedCount} شحنة جارية • {fin.failedReturnedUnsettledCount} متعذرة/مرتجعة
            </div>
          </div>
        </div>

        {/* Quick Partner Shipment Search Bar (works from any tab) */}
        <div
          className="glass-card"
          style={{
            padding: '14px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            borderColor: shipmentSearch.trim() ? 'rgba(16,185,129,0.4)' : 'var(--card-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 280px' }}>
              <input
                type="text"
                className="glass-input"
                style={{ width: '100%', paddingRight: '38px', paddingLeft: shipmentSearch ? '36px' : '14px' }}
                placeholder={`بحث سريع في شحنات ${p.name}: اسم المستلم، رقم الهاتف، أو كود الشحنة...`}
                value={shipmentSearch}
                onChange={(e) => setShipmentSearch(e.target.value)}
                aria-label="بحث سريع في شحنات الجهة"
              />
              <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
                {Icon.search}
              </span>
              {shipmentSearch && (
                <button
                  type="button"
                  onClick={() => setShipmentSearch('')}
                  style={{
                    position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)',
                    background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '4px',
                    display: 'inline-flex', alignItems: 'center'
                  }}
                  title="مسح البحث"
                >
                  {Icon.x}
                </button>
              )}
            </div>
            {shipmentSearch.trim() && (
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#10B981', whiteSpace: 'nowrap' }}>
                {quickPartnerSearchMatches.length} نتيجة مطابقة
              </span>
            )}
          </div>

          {shipmentSearch.trim() && partnerTab !== 'shipments' && (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="نتائج البحث في شحنات الجهة">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>كود الشحنة</th>
                    <th>المستلم</th>
                    <th>رقم الهاتف</th>
                    <th>القيمة</th>
                    <th>رقم الرحلة</th>
                    <th>الحالة الحالية</th>
                    <th>إجراءات سريعة</th>
                  </tr>
                </thead>
                <tbody>
                  {quickPartnerSearchMatches.map(({ shipment: sh, trip: tr }) => (
                    <tr key={sh.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">{sh.trackingCode}</td>
                      <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                      <td dir="ltr">{sh.receiverPhone}</td>
                      <td style={{ fontWeight: 800 }} dir="ltr">{sh.isPrepaid ? '0 د.ل (خالصة)' : fmt(sh.amount)}</td>
                      <td style={{ fontWeight: 800 }}>{tr ? `رحلة #${tr.tripNumber}` : '—'}</td>
                      <td>
                        <select
                          className="glass-input"
                          disabled={sh.isSettled}
                          style={{
                            padding: '5px 8px',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            width: 'auto',
                            minWidth: '155px',
                            color: PARTNER_STATUS_META[sh.status]?.color,
                            borderColor: PARTNER_STATUS_META[sh.status]?.border,
                          }}
                          value={sh.status}
                          onChange={(e) => handleChangeShipmentStatus(sh, e.target.value)}
                        >
                          {PARTNER_STATUSES.map((st) => (
                            <option key={st} value={st}>{PARTNER_STATUS_META[st].ar}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {tr && (
                            <button
                              type="button"
                              onClick={() => {
                                setPartnerTab('trips');
                                setExpandedTripId(tr.id);
                              }}
                              className="pro-btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '11.5px' }}
                            >
                              {Icon.trip}
                              <span>فتح الرحلة</span>
                            </button>
                          )}
                          {!sh.isSettled && sh.status !== 'Delivered' && (
                            <button
                              type="button"
                              onClick={() => setEditingShipment({ ...sh })}
                              className="pro-btn-secondary"
                              style={{ padding: '6px 8px' }}
                              title="تعديل بيانات الشحنة"
                            >
                              {Icon.edit}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {quickPartnerSearchMatches.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '18px', color: 'var(--text-tertiary)' }}>
                        لا توجد شحنات مطابقة للبحث داخل حساب {p.name}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Sub-Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'trips', icon: Icon.trip, label: `الرحلات والشحنات (${p.trips.length})` },
            { id: 'settlements', icon: Icon.wallet, label: `العُهد والتسويات المالية (${pAllSettlements.length})` },
            { id: 'shipments', icon: Icon.box, label: `كل شحنات الجهة (${pAllShipments.length})` },
            { id: 'logs', icon: Icon.clock, label: `سجل الحالات والتدقيق (${pAllLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setPartnerTab(tab.id);
                if (tab.id === 'settlements') syncSettlementDefaults(p.id);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 18px',
                borderRadius: '13px',
                border: '1px solid',
                borderColor: partnerTab === tab.id ? 'transparent' : 'var(--glass-border)',
                background:
                  partnerTab === tab.id
                    ? 'linear-gradient(135deg, var(--primary-color), #059669)'
                    : 'rgba(128,128,128,0.08)',
                color: partnerTab === tab.id ? '#fff' : 'var(--text-secondary)',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: partnerTab === tab.id ? '0 4px 16px rgba(16,185,129,0.3)' : 'none',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════════════
            TAB 1: PARTNER TRIPS & SHIPMENTS
        ════════════════════════════════════════════════════════════════ */}
        {partnerTab === 'trips' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {p.trips.length === 0 ? (
              <div className="glass-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
                <div style={{ color: 'var(--text-tertiary)', marginBottom: '12px', display: 'flex', justifyContent: 'center' }}>
                  {Icon.trip}
                </div>
                <h3 style={{ margin: '0 0 6px', fontWeight: 800, fontSize: '16px' }}>لا توجد رحلات مسجلة لهذه الجهة بعد</h3>
                <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  ابدأ بإنشاء أول رحلة (سيتم ترقيمها تلقائياً كـ رحلة #1 خاصة بهذه الجهة) وإضافة شحناتها وطباعة المونيفيست.
                </p>
                <button
                  onClick={() => {
                    setTripForm({
                      deliveredByName: p.name || '',
                      deliveredByPhone: p.phone || '',
                      notes: '',
                      shipments: [EMPTY_SHIPMENT_ROW()],
                    });
                    setShowTripModal(true);
                  }}
                  className="glass-button"
                >
                  {Icon.plus}
                  <span>إنشاء رحلة #1 الآن</span>
                </button>
              </div>
            ) : (
              p.trips.map((trip) => {
                const tShipments = pAllShipments.filter((s) => s.tripId === trip.id);
                const isExpanded = expandedTripId === trip.id;
                const deliveredCnt = tShipments.filter((s) => s.status === 'Delivered' || s.status === 'Closed').length;
                const collectibleSum = tShipments
                  .filter((s) => !s.isPrepaid)
                  .reduce((sum, s) => sum + Number(s.amount || 0), 0);

                return (
                  <div
                    key={trip.id}
                    className="glass-card"
                    style={{
                      padding: 0,
                      overflow: 'hidden',
                      borderColor: isExpanded ? 'rgba(16,185,129,0.38)' : 'var(--card-border)',
                    }}
                  >
                    {/* Trip Summary Header */}
                    <div
                      onClick={() => setExpandedTripId(isExpanded ? null : trip.id)}
                      style={{
                        padding: '18px 22px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '14px',
                        cursor: 'pointer',
                        background: isExpanded ? 'rgba(16,185,129,0.05)' : 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '14px',
                            background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
                            color: '#fff',
                            fontWeight: 900,
                            fontSize: '15px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          #{trip.tripNumber}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 900, fontSize: '15.5px', color: 'var(--text-primary)' }}>
                              رحلة رقم {trip.tripNumber}
                            </span>
                            <StatusPill status={trip.status} isAr={isAr} />
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '3px 9px',
                                borderRadius: '99px',
                                background: 'rgba(128,128,128,0.12)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {tShipments.length} شحنة ({deliveredCnt} مسلمة)
                            </span>
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            المُسلّم: <strong>{trip.deliveredByName}</strong> (<span dir="ltr">{trip.deliveredByPhone}</span>) •{' '}
                            <span>{fmtDateTime(trip.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ textAlign: 'left', marginLeft: '8px' }}>
                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 700 }}>إجمالي التحصيل</div>
                          <div style={{ fontSize: '15px', fontWeight: 900, color: '#10B981' }} dir="ltr">
                            {fmt(collectibleSum)}
                          </div>
                        </div>

                        <select
                          className="glass-input"
                          style={{ width: 'auto', padding: '7px 12px', fontSize: '12px', fontWeight: 700 }}
                          value={trip.status}
                          onChange={(e) =>
                            updateCoopTripStatus({ tripId: trip.id, newStatus: e.target.value })
                              .then(() => showToast('success', 'تم تحديث حالة الرحلة بنجاح'))
                              .catch((err) => showToast('error', err.message))
                          }
                          aria-label="تغيير حالة الرحلة"
                        >
                          {PARTNER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {PARTNER_STATUS_META[st].ar}
                            </option>
                          ))}
                        </select>

                        <button
                          onClick={() => {
                            setExtraShipRows([EMPTY_SHIPMENT_ROW()]);
                            setAddShipsTargetTrip(trip);
                          }}
                          className="pro-btn-secondary"
                          style={{ padding: '8px 12px', fontSize: '12px' }}
                        >
                          {Icon.plus}
                          <span>إضافة شحنات</span>
                        </button>

                        <button
                          onClick={() =>
                            triggerPrint({
                              mode: 'manifest',
                              partner: p,
                              trip,
                              shipments: tShipments,
                            })
                          }
                          className="glass-button"
                          style={{ padding: '8px 14px', fontSize: '12px' }}
                        >
                          {Icon.print}
                          <span>مونيفيست (A4)</span>
                        </button>

                        <button
                          onClick={() => setExpandedTripId(isExpanded ? null : trip.id)}
                          className="pro-btn-secondary"
                          style={{
                            padding: '8px',
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease',
                          }}
                          aria-label="توسيع الرحلة"
                        >
                          {Icon.chevron}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Trip Shipments Table */}
                    {isExpanded && (
                      <div style={{ borderTop: '1px solid var(--card-border)' }}>
                        <div
                          className="table-wrapper"
                          tabIndex={0}
                          role="region"
                          aria-label={`شحنات رحلة رقم ${trip.tripNumber}`}
                        >
                          <table className="custom-table">
                            <thead>
                              <tr>
                                <th>كود الشحنة</th>
                                <th>المستلم</th>
                                <th>هاتف المستلم</th>
                                <th>القيمة المالية</th>
                                <th>الدفع المسبق</th>
                                <th>الحالة والتأثير المالي</th>
                                <th>آخر تحديث</th>
                                <th>إجراءات</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tShipments.map((sh) => (
                                <tr key={sh.id}>
                                  <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">
                                    {sh.trackingCode}
                                  </td>
                                  <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                                  <td dir="ltr">{sh.receiverPhone}</td>
                                  <td style={{ fontWeight: 900 }} dir="ltr">
                                    {sh.isPrepaid ? (
                                      <span style={{ color: 'var(--text-tertiary)', textDecoration: 'line-through', fontSize: '12px' }}>
                                        {fmt(sh.amount)}
                                      </span>
                                    ) : (
                                      fmt(sh.amount)
                                    )}
                                  </td>
                                  <td>
                                    {sh.isPrepaid ? (
                                      <span
                                        style={{
                                          padding: '3px 9px',
                                          borderRadius: '7px',
                                          fontSize: '11px',
                                          fontWeight: 800,
                                          background: 'rgba(16,185,129,0.14)',
                                          color: '#10B981',
                                        }}
                                      >
                                        خالصة (0 تحصيل)
                                      </span>
                                    ) : (
                                      <span
                                        style={{
                                          padding: '3px 9px',
                                          borderRadius: '7px',
                                          fontSize: '11px',
                                          fontWeight: 700,
                                          background: 'rgba(128,128,128,0.1)',
                                          color: 'var(--text-secondary)',
                                        }}
                                      >
                                        تحصيل كامل
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      <select
                                        className="glass-input"
                                        disabled={sh.isSettled}
                                        style={{
                                          padding: '6px 10px',
                                          fontSize: '11.5px',
                                          fontWeight: 800,
                                          width: 'auto',
                                          minWidth: '175px',
                                          color: PARTNER_STATUS_META[sh.status]?.color,
                                          borderColor: PARTNER_STATUS_META[sh.status]?.border,
                                          opacity: sh.isSettled ? 0.7 : 1,
                                        }}
                                        value={sh.status}
                                        onChange={(e) => handleChangeShipmentStatus(sh, e.target.value)}
                                      >
                                        {PARTNER_STATUSES.map((st) => (
                                          <option key={st} value={st}>
                                            {PARTNER_STATUS_META[st].ar}
                                          </option>
                                        ))}
                                      </select>
                                      {sh.treasuryTxId && (
                                        <span style={{ fontSize: '10px', color: '#10B981', fontWeight: 700 }}>
                                          مُرحّلة للخزينة الرئيسية
                                        </span>
                                      )}
                                      {sh.isSettled && (
                                        <span style={{ fontSize: '10px', color: '#22D3EE', fontWeight: 700 }}>
                                          تمت التسوية والإقفال
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                    {fmtDateTime(sh.updatedAt || sh.createdAt)}
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        onClick={() =>
                                          triggerPrint({
                                            mode: 'waybill',
                                            partner: p,
                                            trip,
                                            shipment: sh,
                                          })
                                        }
                                        className="pro-btn-secondary"
                                        style={{ padding: '6px 10px', fontSize: '11px' }}
                                        title="طباعة بوليصة شحنة مفردة (A5)"
                                      >
                                        {Icon.print}
                                        <span>A5</span>
                                      </button>
                                      <button
                                        onClick={() => setLogModalTarget({ type: 'shipment', item: sh })}
                                        className="pro-btn-secondary"
                                        style={{ padding: '6px 8px' }}
                                        title="سجل تغييرات الحالة"
                                      >
                                        {Icon.clock}
                                      </button>
                                      {!sh.isSettled && sh.status !== 'Delivered' && (
                                        <>
                                          <button
                                            onClick={() => setEditingShipment({ ...sh })}
                                            className="pro-btn-secondary"
                                            style={{ padding: '6px 8px' }}
                                            title="تعديل الشحنة"
                                          >
                                            {Icon.edit}
                                          </button>
                                          <button
                                            onClick={() => {
                                              if (window.confirm(`حذف الشحنة ${sh.trackingCode}؟`)) {
                                                deleteCoopShipment(sh.id)
                                                  .then(() => showToast('success', 'تم حذف الشحنة'))
                                                  .catch((err) => showToast('error', err.message));
                                              }
                                            }}
                                            className="pro-btn-danger"
                                            style={{ padding: '6px 8px' }}
                                            title="حذف الشحنة"
                                          >
                                            {Icon.trash}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                              {tShipments.length === 0 && (
                                <tr>
                                  <td colSpan="8" style={{ textAlign: 'center', padding: '26px', color: 'var(--text-tertiary)' }}>
                                    لا توجد شحنات داخل هذه الرحلة بعد. اضغط "إضافة شحنات" لإضافة شحنة أو أكثر.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 2: CUSTODY & FINANCIAL SETTLEMENTS (العُهد والتسويات المالية)
        ════════════════════════════════════════════════════════════════ */}
        {partnerTab === 'settlements' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Top Row: Live Settlement Builder + Custody Recording */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(300px, 0.9fr)', gap: '18px', alignItems: 'start' }} className="pro-responsive-split">
              {/* Interactive Settlement Builder */}
              <div className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontWeight: 900, fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {Icon.wallet} تصفية الحساب واعتماد تسوية جديدة
                    </h3>
                    <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      اختر الشحنات المسلمة والمتعذرة/المرتجعة والعُهد المطلوب إقفالها لصرف الرصيد المستحق تلقائياً من الخزينة الرئيسية.
                    </p>
                  </div>
                  <div
                    style={{
                      padding: '8px 14px',
                      borderRadius: '12px',
                      background: 'rgba(16,185,129,0.1)',
                      border: '1px solid rgba(16,185,129,0.28)',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ color: 'var(--text-secondary)' }}>الخزينة الرئيسية ({mainSafe.name}): </span>
                    <strong style={{ color: '#10B981' }} dir="ltr">{fmt(mainSafe.balance)}</strong>
                  </div>
                </div>

                {/* Unsettled Shipments Checklist */}
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    1. الشحنات الجاهزة للتسوية والمراجعة ({fin.unsettledDeliveredShipments.length} مسلمة • {fin.unsettledReviewShipments.length} متعذرة/مرتجعة):
                  </div>
                  <div
                    className="table-wrapper"
                    tabIndex={0}
                    role="region"
                    aria-label="الشحنات الجاهزة للتسوية"
                    style={{ maxHeight: '240px', border: '1px solid var(--card-border)', borderRadius: '12px' }}
                  >
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th style={{ width: '40px' }}>تحديد</th>
                          <th>كود الشحنة</th>
                          <th>المستلم</th>
                          <th>الحالة</th>
                          <th>القيمة المستحقة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...fin.unsettledDeliveredShipments, ...fin.unsettledReviewShipments].map((s) => {
                          const checked = selectedStlShipIds.includes(s.id);
                          return (
                            <tr key={s.id}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedStlShipIds((prev) =>
                                      checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                                    )
                                  }
                                />
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 700 }} dir="ltr">{s.trackingCode}</td>
                              <td>{s.receiverName}</td>
                              <td><StatusPill status={s.status} isAr={isAr} /></td>
                              <td style={{ fontWeight: 800, color: s.status === 'Delivered' && !s.isPrepaid ? '#10B981' : 'var(--text-tertiary)' }} dir="ltr">
                                {s.status === 'Delivered'
                                  ? s.isPrepaid
                                    ? '0 د.ل (خالصة)'
                                    : fmt(s.amount)
                                  : '0 د.ل (غير مسلمة)'}
                              </td>
                            </tr>
                          );
                        })}
                        {fin.unsettledDeliveredShipments.length === 0 && fin.unsettledReviewShipments.length === 0 && (
                          <tr>
                            <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-tertiary)' }}>
                              لا توجد شحنات مسلمة أو مرتجعة بانتظار التسوية حالياً.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Unsettled Custodies Checklist */}
                {fin.unsettledCustodies.length > 0 && (
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                      2. العُهد والسلف والخصومات المفتوحة ({fin.unsettledCustodies.length}):
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {fin.unsettledCustodies.map((c) => {
                        const checked = selectedStlCustIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '10px 14px',
                              borderRadius: '10px',
                              background: 'rgba(245,158,11,0.08)',
                              border: '1px solid rgba(245,158,11,0.22)',
                              cursor: 'pointer',
                              fontSize: '12.5px',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedStlCustIds((prev) =>
                                    checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                                  )
                                }
                              />
                              <strong>{c.type === 'advance' ? 'سلفة نقدية' : c.type === 'deduction' ? 'خصم / مطلوب' : 'مستحق إضافي'}</strong>
                              <span style={{ color: 'var(--text-secondary)' }}>— {c.description || 'بدون وصف'}</span>
                            </span>
                            <strong style={{ color: c.type === 'credit' ? '#10B981' : '#F59E0B' }} dir="ltr">
                              {c.type === 'credit' ? '+' : '-'}{fmt(c.amount)}
                            </strong>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Settlement Summary & Execute */}
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    background: 'rgba(128,128,128,0.06)',
                    border: '1px solid var(--glass-border)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>الشحنات المحددة</div>
                    <div style={{ fontSize: '14px', fontWeight: 800, marginTop: '2px' }}>
                      {stlDeliveredShips.length} مسلمة • {stlReviewShips.length} مرتجعة
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>إجمالي المستحق للجهة</div>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#10B981', marginTop: '2px' }} dir="ltr">
                      {fmt(stlGrossDelivered)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>صافي العُهد والخصومات</div>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#F59E0B', marginTop: '2px' }} dir="ltr">
                      {fmt(stlCustodyNet)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>صافي الدفع من الخزينة</div>
                    <div style={{ fontSize: '18px', fontWeight: 900, color: '#818CF8', marginTop: '2px' }} dir="ltr">
                      {fmt(stlNetPayable)}
                    </div>
                  </div>
                </div>

                {!hasEnoughLiquidity && stlNetPayable > 0 && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'rgba(239,68,68,0.12)',
                      border: '1px solid rgba(239,68,68,0.3)',
                      color: '#F87171',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    تنبيه: رصيد الخزينة الرئيسية الحالي ({fmt(mainSafe.balance)}) أقل من صافي التسوية المطلوب ({fmt(stlNetPayable)}). يرجى تغذية الخزينة الرئيسية قبل الاعتماد.
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="glass-input"
                    style={{ flex: 1, minWidth: '200px' }}
                    placeholder="ملاحظات التسوية / رقم الحوالة (اختياري)..."
                    value={stlNotes}
                    onChange={(e) => setStlNotes(e.target.value)}
                  />
                  <button
                    disabled={settlingNow || (selectedStlShipIds.length === 0 && selectedStlCustIds.length === 0) || !hasEnoughLiquidity}
                    onClick={handleExecuteSettlement}
                    className="glass-button"
                    style={{
                      opacity:
                        settlingNow || (selectedStlShipIds.length === 0 && selectedStlCustIds.length === 0) || !hasEnoughLiquidity
                          ? 0.5
                          : 1,
                    }}
                  >
                    {Icon.check}
                    <span>{settlingNow ? 'جاري اعتماد التسوية...' : `اعتماد التسوية وصرف ${fmt(stlNetPayable)}`}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Custodies & Account Statement Print Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Add Custody Card */}
                <div className="glass-card" style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h4 style={{ margin: 0, fontWeight: 800, fontSize: '14.5px' }}>العُهد والسلف المالية</h4>
                    <button
                      onClick={() => setShowCustodyModal(true)}
                      className="pro-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                    >
                      {Icon.plus}
                      <span>تسجيل عُهدة</span>
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                    {pAllCustodies.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          background: 'rgba(128,128,128,0.06)',
                          border: '1px solid var(--card-border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 800 }}>
                            {c.type === 'advance' ? 'سلفة نقدية' : c.type === 'deduction' ? 'خصم على الجهة' : 'مستحق إضافي'}
                            {c.isSettled && <span style={{ color: '#22D3EE', marginRight: '6px', fontSize: '10px' }}>(مسوّاة)</span>}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{c.description || fmtDateTime(c.createdAt)}</div>
                        </div>
                        <strong style={{ fontSize: '13px', color: c.type === 'credit' ? '#10B981' : '#F59E0B' }} dir="ltr">
                          {fmt(c.amount)}
                        </strong>
                      </div>
                    ))}
                    {pAllCustodies.length === 0 && (
                      <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '14px 0' }}>
                        لا توجد عُهد أو سلف مسجلة على هذه الجهة.
                      </p>
                    )}
                  </div>
                </div>

                {/* Custom Period / Trip Account Statement Print Box */}
                <div className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h4 style={{ margin: 0, fontWeight: 800, fontSize: '14.5px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    {Icon.receipt} طباعة كشف حساب مفصل (A4)
                  </h4>
                  <select
                    className="glass-input"
                    value={statementTripFilter}
                    onChange={(e) => setStatementTripFilter(e.target.value)}
                  >
                    <option value="ALL">جميع رحلات الجهة</option>
                    {p.trips.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        رحلة رقم #{tr.tripNumber} ({new Date(tr.createdAt).toLocaleDateString('ar-LY')})
                      </option>
                    ))}
                  </select>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <input
                      type="date"
                      className="glass-input"
                      value={statementDateFrom}
                      onChange={(e) => setStatementDateFrom(e.target.value)}
                      aria-label="من تاريخ"
                    />
                    <input
                      type="date"
                      className="glass-input"
                      value={statementDateTo}
                      onChange={(e) => setStatementDateTo(e.target.value)}
                      aria-label="إلى تاريخ"
                    />
                  </div>
                  <button onClick={handlePrintAccountStatement} className="glass-button" style={{ width: '100%', padding: '10px' }}>
                    {Icon.print}
                    <span>طباعة كشف الحساب المحدد (A4)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Settlements History Table */}
            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--card-border)', fontWeight: 800, fontSize: '14.5px' }}>
                سجل سندات وفواتير التسوية السابقة ({pAllSettlements.length})
              </div>
              <div className="table-wrapper" tabIndex={0} role="region" aria-label="سجل التسويات السابقة">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>رقم السند</th>
                      <th>تاريخ التسوية</th>
                      <th>شحنات مسلمة</th>
                      <th>متعذرة / مرتجعة</th>
                      <th>إجمالي المسلّم</th>
                      <th>العُهد المخصومة</th>
                      <th>صافي المدفوع</th>
                      <th>طباعة الفاتورة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pAllSettlements.map((st) => (
                      <tr key={st.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">
                          {st.settlementCode}
                        </td>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{fmtDateTime(st.settledAt)}</td>
                        <td style={{ fontWeight: 700 }}>{st.deliveredCount}</td>
                        <td style={{ fontWeight: 700 }}>{st.failedReturnedCount}</td>
                        <td dir="ltr">{fmt(st.grossDeliveredAmount)}</td>
                        <td style={{ color: '#F59E0B' }} dir="ltr">{fmt(st.custodyDeductions)}</td>
                        <td style={{ fontWeight: 900, color: '#10B981' }} dir="ltr">{fmt(st.netPayableAmount)}</td>
                        <td>
                          <button
                            onClick={() => triggerPrint({ mode: 'statement', partner: p, settlement: st })}
                            className="pro-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '11.5px' }}
                          >
                            {Icon.print}
                            <span>فاتورة A4</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {pAllSettlements.length === 0 && (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-tertiary)' }}>
                          لم يتم إصدار سندات تسوية لهذه الجهة حتى الآن.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 3: ALL PARTNER SHIPMENTS (FILTERABLE TABLE)
        ════════════════════════════════════════════════════════════════ */}
        {partnerTab === 'shipments' && (
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid var(--card-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setShipmentStatusFilter('ALL')}
                  className={shipmentStatusFilter === 'ALL' ? 'glass-button' : 'pro-btn-secondary'}
                  style={{ padding: '7px 14px', fontSize: '12px' }}
                >
                  الكل ({pAllShipments.length})
                </button>
                {PARTNER_STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => setShipmentStatusFilter(st)}
                    className={shipmentStatusFilter === st ? 'glass-button' : 'pro-btn-secondary'}
                    style={{ padding: '7px 12px', fontSize: '12px' }}
                  >
                    {PARTNER_STATUS_META[st].ar} ({pAllShipments.filter((s) => s.status === st).length})
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="glass-input"
                style={{ width: '240px', padding: '8px 12px' }}
                placeholder="بحث بالكود أو المستلم أو الهاتف..."
                value={shipmentSearch}
                onChange={(e) => setShipmentSearch(e.target.value)}
              />
            </div>

            <div className="table-wrapper" tabIndex={0} role="region" aria-label="جميع شحنات الجهة">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>كود الشحنة</th>
                    <th>الرحلة</th>
                    <th>المستلم</th>
                    <th>الهاتف</th>
                    <th>القيمة</th>
                    <th>الدفع</th>
                    <th>الحالة</th>
                    <th>بوليصة A5</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPartnerShipments.map((sh) => {
                    const tr = p.trips.find((t) => t.id === sh.tripId);
                    return (
                      <tr key={sh.id}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">
                          {sh.trackingCode}
                        </td>
                        <td style={{ fontWeight: 700 }}>رحلة #{tr?.tripNumber || '-'}</td>
                        <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                        <td dir="ltr">{sh.receiverPhone}</td>
                        <td style={{ fontWeight: 800 }} dir="ltr">{sh.isPrepaid ? '0 د.ل' : fmt(sh.amount)}</td>
                        <td>{sh.isPrepaid ? 'خالصة' : 'تحصيل'}</td>
                        <td><StatusPill status={sh.status} isAr={isAr} /></td>
                        <td>
                          <button
                            onClick={() => triggerPrint({ mode: 'waybill', partner: p, trip: tr, shipment: sh })}
                            className="pro-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '11.5px' }}
                          >
                            {Icon.print}
                            <span>بوليصة A5</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPartnerShipments.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-tertiary)' }}>
                        لا توجد شحنات مطابقة للفلتر المحدد.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 4: STATUS AUDIT LOGS TIMELINE
        ════════════════════════════════════════════════════════════════ */}
        {partnerTab === 'logs' && (
          <div className="glass-card" style={{ padding: '22px' }}>
            <h3 style={{ margin: '0 0 16px', fontWeight: 800, fontSize: '15px' }}>
              سجل تغييرات حالات الشحنات والرحلات ({pAllLogs.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pAllLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '12px',
                    background: 'rgba(128,128,128,0.06)',
                    border: '1px solid var(--card-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-tertiary)' }}>
                      {log.entityScope === 'trip' ? 'رحلة' : 'شحنة'}
                    </span>
                    {log.oldStatus && (
                      <>
                        <StatusPill status={log.oldStatus} isAr={isAr} />
                        <span style={{ color: 'var(--text-tertiary)' }}>←</span>
                      </>
                    )}
                    <StatusPill status={log.newStatus} isAr={isAr} />
                    {log.note && <span style={{ fontSize: '12.5px', color: 'var(--text-primary)' }}>{log.note}</span>}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
                    {log.actor} • {fmtDateTime(log.changedAt)}
                  </div>
                </div>
              ))}
              {pAllLogs.length === 0 && (
                <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>لا توجد سجلات بعد.</p>
              )}
            </div>
          </div>
        )}

        {/* ── MODAL: CREATE NEW PARTNER TRIP WITH DYNAMIC SHIPMENTS ── */}
        {showTripModal && (
          <div className="modal-overlay" onClick={() => !savingTrip && setShowTripModal(false)}>
            <div
              className="modal-content glass-panel"
              style={{ maxWidth: '780px', maxHeight: '90vh', overflowY: 'auto', padding: '28px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>
                    إنشاء رحلة جديدة — {p.name}
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#10B981', fontWeight: 700 }}>
                    الترقيم التلقائي المستقل لهذه الجهة: رحلة رقم #{nextTripNumber}
                  </p>
                </div>
                <button onClick={() => setShowTripModal(false)} className="pro-btn-secondary" style={{ padding: '7px' }}>
                  {Icon.x}
                </button>
              </div>

              <form onSubmit={handleCreateTrip} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* Handover Details */}
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'rgba(99,102,241,0.07)',
                    border: '1px solid rgba(99,102,241,0.22)',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                  }}
                >
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                      تم استلامها عن طريق (اسم المُسلّم) *
                    </label>
                    <input
                      required
                      className="glass-input"
                      placeholder="اسم السائق أو المندوب المُسلّم"
                      value={tripForm.deliveredByName}
                      onChange={(e) => setTripForm((prev) => ({ ...prev, deliveredByName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                      رقم هاتف المُسلّم *
                    </label>
                    <input
                      required
                      className="glass-input"
                      placeholder="09XXXXXXXX"
                      dir="ltr"
                      value={tripForm.deliveredByPhone}
                      onChange={(e) => setTripForm((prev) => ({ ...prev, deliveredByPhone: e.target.value }))}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                      ملاحظات الرحلة (اختياري)
                    </label>
                    <input
                      className="glass-input"
                      placeholder="أي ملاحظات إضافية عن الرحلة..."
                      value={tripForm.notes}
                      onChange={(e) => setTripForm((prev) => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Dynamic Multi-Shipment Section */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong style={{ fontSize: '13.5px' }}>
                      الشحنات داخل الرحلة ({tripForm.shipments.length})
                    </strong>
                    <button
                      type="button"
                      onClick={() =>
                        setTripForm((prev) => ({ ...prev, shipments: [...prev.shipments, EMPTY_SHIPMENT_ROW()] }))
                      }
                      className="pro-btn-secondary"
                      style={{ padding: '7px 14px', fontSize: '12px' }}
                    >
                      {Icon.plus}
                      <span>إضافة شحنة أخرى</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tripForm.shipments.map((row, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '12px',
                          borderRadius: '12px',
                          background: 'rgba(128,128,128,0.06)',
                          border: '1px solid var(--card-border)',
                          display: 'grid',
                          gridTemplateColumns: '1.2fr 1fr 0.85fr auto auto',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          required
                          className="glass-input"
                          placeholder={`اسم المستلم (#${idx + 1})`}
                          value={row.receiverName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTripForm((prev) => ({
                              ...prev,
                              shipments: prev.shipments.map((s, i) => (i === idx ? { ...s, receiverName: val } : s)),
                            }));
                          }}
                        />
                        <input
                          required
                          className="glass-input"
                          placeholder="هاتف المستلم"
                          dir="ltr"
                          value={row.receiverPhone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTripForm((prev) => ({
                              ...prev,
                              shipments: prev.shipments.map((s, i) => (i === idx ? { ...s, receiverPhone: val } : s)),
                            }));
                          }}
                        />
                        <input
                          required={!row.isPrepaid}
                          type="number"
                          min="0"
                          step="0.5"
                          className="glass-input"
                          placeholder="القيمة (د.ل)"
                          dir="ltr"
                          value={row.amount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTripForm((prev) => ({
                              ...prev,
                              shipments: prev.shipments.map((s, i) => (i === idx ? { ...s, amount: val } : s)),
                            }));
                          }}
                        />
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '12px',
                            fontWeight: 800,
                            padding: '8px 10px',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            background: row.isPrepaid ? 'rgba(16,185,129,0.16)' : 'rgba(128,128,128,0.08)',
                            color: row.isPrepaid ? '#10B981' : 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={row.isPrepaid}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setTripForm((prev) => ({
                                ...prev,
                                shipments: prev.shipments.map((s, i) => (i === idx ? { ...s, isPrepaid: checked } : s)),
                              }));
                            }}
                          />
                          <span>خالصة</span>
                        </label>
                        <button
                          type="button"
                          disabled={tripForm.shipments.length === 1}
                          onClick={() =>
                            setTripForm((prev) => ({
                              ...prev,
                              shipments: prev.shipments.filter((_, i) => i !== idx),
                            }))
                          }
                          className="pro-btn-danger"
                          style={{ padding: '8px', opacity: tripForm.shipments.length === 1 ? 0.35 : 1 }}
                          title="حذف السطر"
                        >
                          {Icon.trash}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                  <button type="button" onClick={() => setShowTripModal(false)} className="pro-btn-secondary">
                    إلغاء
                  </button>
                  <button type="submit" disabled={savingTrip} className="glass-button">
                    {Icon.check}
                    <span>{savingTrip ? 'جاري حفظ الرحلة...' : `حفظ رحلة رقم #${nextTripNumber}`}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL: ADD SHIPMENTS TO EXISTING TRIP AFTER SAVE ── */}
        {addShipsTargetTrip && (
          <div className="modal-overlay" onClick={() => setAddShipsTargetTrip(null)}>
            <div
              className="modal-content glass-panel"
              style={{ maxWidth: '720px', maxHeight: '88vh', overflowY: 'auto', padding: '26px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontWeight: 900 }}>
                  إضافة شحنات جديدة إلى رحلة رقم #{addShipsTargetTrip.tripNumber}
                </h3>
                <button onClick={() => setAddShipsTargetTrip(null)} className="pro-btn-secondary" style={{ padding: '6px' }}>
                  {Icon.x}
                </button>
              </div>
              <form onSubmit={handleAddExtraShipments} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {extraShipRows.map((row, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.2fr 1fr 0.85fr auto auto',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <input
                      required
                      className="glass-input"
                      placeholder="اسم المستلم"
                      value={row.receiverName}
                      onChange={(e) =>
                        setExtraShipRows((prev) => prev.map((r, i) => (i === idx ? { ...r, receiverName: e.target.value } : r)))
                      }
                    />
                    <input
                      required
                      className="glass-input"
                      placeholder="هاتف المستلم"
                      dir="ltr"
                      value={row.receiverPhone}
                      onChange={(e) =>
                        setExtraShipRows((prev) => prev.map((r, i) => (i === idx ? { ...r, receiverPhone: e.target.value } : r)))
                      }
                    />
                    <input
                      required={!row.isPrepaid}
                      type="number"
                      min="0"
                      step="0.5"
                      className="glass-input"
                      placeholder="القيمة (د.ل)"
                      dir="ltr"
                      value={row.amount}
                      onChange={(e) =>
                        setExtraShipRows((prev) => prev.map((r, i) => (i === idx ? { ...r, amount: e.target.value } : r)))
                      }
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={row.isPrepaid}
                        onChange={(e) =>
                          setExtraShipRows((prev) => prev.map((r, i) => (i === idx ? { ...r, isPrepaid: e.target.checked } : r)))
                        }
                      />
                      <span>خالصة</span>
                    </label>
                    <button
                      type="button"
                      disabled={extraShipRows.length === 1}
                      onClick={() => setExtraShipRows((prev) => prev.filter((_, i) => i !== idx))}
                      className="pro-btn-danger"
                      style={{ padding: '8px' }}
                    >
                      {Icon.trash}
                    </button>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setExtraShipRows((prev) => [...prev, EMPTY_SHIPMENT_ROW()])}
                    className="pro-btn-secondary"
                  >
                    {Icon.plus}
                    <span>سطر شحنة جديد</span>
                  </button>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" onClick={() => setAddShipsTargetTrip(null)} className="pro-btn-secondary">
                      إلغاء
                    </button>
                    <button type="submit" className="glass-button">
                      {Icon.check}
                      <span>حفظ الشحنات في الرحلة</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL: EDIT SHIPMENT ── */}
        {editingShipment && (
          <div className="modal-overlay" onClick={() => setEditingShipment(null)}>
            <div className="modal-content glass-panel" style={{ maxWidth: '460px', padding: '26px' }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: '0 0 16px', fontWeight: 900 }}>تعديل شحنة ({editingShipment.trackingCode})</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await updateCoopShipmentDetails({
                      shipmentId: editingShipment.id,
                      receiverName: editingShipment.receiverName,
                      receiverPhone: editingShipment.receiverPhone,
                      amount: editingShipment.amount,
                      isPrepaid: editingShipment.isPrepaid,
                      notes: editingShipment.notes,
                    });
                    setEditingShipment(null);
                    showToast('success', 'تم تحديث بيانات الشحنة');
                  } catch (err) {
                    showToast('error', err.message);
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                <input
                  required
                  className="glass-input"
                  placeholder="اسم المستلم"
                  value={editingShipment.receiverName}
                  onChange={(e) => setEditingShipment((prev) => ({ ...prev, receiverName: e.target.value }))}
                />
                <input
                  required
                  className="glass-input"
                  placeholder="هاتف المستلم"
                  dir="ltr"
                  value={editingShipment.receiverPhone}
                  onChange={(e) => setEditingShipment((prev) => ({ ...prev, receiverPhone: e.target.value }))}
                />
                <input
                  required
                  type="number"
                  min="0"
                  step="0.5"
                  className="glass-input"
                  placeholder="القيمة المالية"
                  dir="ltr"
                  value={editingShipment.amount}
                  onChange={(e) => setEditingShipment((prev) => ({ ...prev, amount: e.target.value }))}
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 800, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!editingShipment.isPrepaid}
                    onChange={(e) => setEditingShipment((prev) => ({ ...prev, isPrepaid: e.target.checked }))}
                  />
                  <span>شحنة خالصة (مدفوعة مسبقاً — لا يُحصّل مبلغها)</span>
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                  <button type="button" onClick={() => setEditingShipment(null)} className="pro-btn-secondary">إلغاء</button>
                  <button type="submit" className="glass-button">حفظ التعديل</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL: ADD CUSTODY / ADVANCE ── */}
        {showCustodyModal && (
          <div className="modal-overlay" onClick={() => setShowCustodyModal(false)}>
            <div className="modal-content glass-panel" style={{ maxWidth: '460px', padding: '26px' }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: '0 0 16px', fontWeight: 900 }}>تسجيل عُهدة أو قيد مالي — {p.name}</h3>
              <form onSubmit={handleAddCustody} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <select
                  className="glass-input"
                  value={custodyForm.type}
                  onChange={(e) => setCustodyForm((prev) => ({ ...prev, type: e.target.value }))}
                >
                  <option value="advance">سلفة / عُهدة نقدية على الجهة (تُخصم عند التسوية)</option>
                  <option value="deduction">خصم / مبلغ مطلوب على الجهة</option>
                  <option value="credit">مستحق إضافي للجهة المتعاونة</option>
                </select>
                <input
                  required
                  type="number"
                  min="0.5"
                  step="0.5"
                  className="glass-input"
                  placeholder="المبلغ (د.ل)"
                  dir="ltr"
                  value={custodyForm.amount}
                  onChange={(e) => setCustodyForm((prev) => ({ ...prev, amount: e.target.value }))}
                />
                <input
                  required
                  className="glass-input"
                  placeholder="البيان / السبب..."
                  value={custodyForm.description}
                  onChange={(e) => setCustodyForm((prev) => ({ ...prev, description: e.target.value }))}
                />
                {custodyForm.type === 'advance' && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={custodyForm.affectSafe}
                      onChange={(e) => setCustodyForm((prev) => ({ ...prev, affectSafe: e.target.checked }))}
                    />
                    <span>خصم السلفة نقداً من الخزينة الرئيسية فوراً ({mainSafe.name})</span>
                  </label>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                  <button type="button" onClick={() => setShowCustodyModal(false)} className="pro-btn-secondary">إلغاء</button>
                  <button type="submit" className="glass-button">اعتماد القيد</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL: SHIPMENT STATUS HISTORY ── */}
        {logModalTarget && (
          <div className="modal-overlay" onClick={() => setLogModalTarget(null)}>
            <div className="modal-content glass-panel" style={{ maxWidth: '500px', padding: '26px' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontWeight: 900 }}>
                  سجل حالات الشحنة ({logModalTarget.item.trackingCode})
                </h3>
                <button onClick={() => setLogModalTarget(null)} className="pro-btn-secondary" style={{ padding: '6px' }}>
                  {Icon.x}
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '340px', overflowY: 'auto' }}>
                {pAllLogs
                  .filter((l) => l.targetId === logModalTarget.item.id)
                  .map((l) => (
                    <div
                      key={l.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: 'rgba(128,128,128,0.06)',
                        border: '1px solid var(--card-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <StatusPill status={l.newStatus} isAr={isAr} />
                        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{fmtDateTime(l.changedAt)}</span>
                      </div>
                      {l.note && <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--text-secondary)' }}>{l.note}</div>}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW A: ALL COOPERATING ENTITIES DIRECTORY (القسم المستقل الرئيسي)
  // ══════════════════════════════════════════════════════════════════════════
  const filteredPartners = enrichedPartners.filter((p) => {
    if (typeFilter !== 'all' && p.entityType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.phone && p.phone.includes(q)) ||
        (p.address && p.address.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {ToastBar}
      <PartnerPrintTemplates printPayload={printPayload} />

      {/* Header Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '24px 28px',
          borderRadius: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          background: 'linear-gradient(135deg, rgba(16,185,129,0.10), rgba(99,102,241,0.07))',
          border: '1px solid rgba(16,185,129,0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #10B981, #059669)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 22px rgba(16,185,129,0.35)',
              flexShrink: 0,
            }}
          >
            {Icon.partners}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {isAr ? 'الجهات المتعاونة (الشركات والمناديب)' : 'Cooperating Entities'}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
              قسم مستقل لإدارة حسابات الشركات والمكاتب والسائقين المتعاونين، رحلاتهم المرقمة تلقائياً، التسويات والعُهد، والربط المباشر بالخزينة الرئيسية.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setPartnerForm({ id: '', name: '', phone: '', address: '', entityType: 'driver', notes: '' });
            setShowPartnerModal(true);
          }}
          className="glass-button"
        >
          {Icon.plus}
          <span>إضافة جهة متعاونة جديدة</span>
        </button>
      </div>

      {/* Global KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>إجمالي الجهات المتعاونة</div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '6px' }}>
            {globalTotals.totalPartners}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {globalTotals.driversCount} مندوب/سائق • {globalTotals.companiesCount} شركة/مكتب
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(16,185,129,0.28)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>مستحقات الجهات (غير المسوّاة)</div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#10B981', marginTop: '6px' }} dir="ltr">
            {fmt(globalTotals.totalDueToPartners)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {globalTotals.totalTrips} رحلة • {globalTotals.totalShipments} شحنة
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(245,158,11,0.28)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>العُهد والمبالغ على الجهات</div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#F59E0B', marginTop: '6px' }} dir="ltr">
            {fmt(globalTotals.totalOwedByPartners)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            صافي المستحق للدفع: <strong dir="ltr">{fmt(globalTotals.totalNetPayable)}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(99,102,241,0.3)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {Icon.safe} رصيد الخزينة الرئيسية (الربط المباشر)
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#818CF8', marginTop: '6px' }} dir="ltr">
            {fmt(mainSafe.balance)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            مدفوع بالتسويات السابقة: <strong dir="ltr">{fmt(globalTotals.totalSettledPaid)}</strong>
          </div>
        </div>
      </div>

      {/* Global Partner Shipments Search Engine (All Partners) */}
      <div
        className="glass-card"
        style={{
          padding: '18px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          borderColor: globalShipmentQuery.trim() ? 'rgba(16,185,129,0.42)' : 'rgba(99,102,241,0.22)',
          background: globalShipmentQuery.trim() ? 'rgba(16,185,129,0.04)' : undefined,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: '#10B981', display: 'inline-flex' }}>{Icon.search}</span>
            <strong style={{ fontSize: '14.5px', color: 'var(--text-primary)' }}>
              بحث شامل في جميع طلبيات الجهات المتعاونة
            </strong>
          </div>
          {globalShipmentQuery.trim() && (
            <span
              style={{
                padding: '4px 11px',
                borderRadius: '99px',
                fontSize: '11.5px',
                fontWeight: 800,
                background: 'rgba(16,185,129,0.14)',
                color: '#10B981',
              }}
            >
              {globalShipmentResults.length} نتيجة مطابقة
            </span>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingRight: '40px', paddingLeft: globalShipmentQuery ? '40px' : '14px', fontSize: '13.5px' }}
            placeholder="ابحث فوراً باسم المستلم، رقم الهاتف، أو كود الشحنة (مثال: CP-2-001-8637)..."
            value={globalShipmentQuery}
            onChange={(e) => setGlobalShipmentQuery(e.target.value)}
            aria-label="بحث شامل عن طلبيات الجهات المتعاونة"
          />
          <span style={{ position: 'absolute', right: '13px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            {Icon.search}
          </span>
          {globalShipmentQuery && (
            <button
              type="button"
              onClick={() => setGlobalShipmentQuery('')}
              style={{
                position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)',
                background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '4px',
                display: 'inline-flex', alignItems: 'center'
              }}
              title="مسح البحث"
            >
              {Icon.x}
            </button>
          )}
        </div>

        {globalShipmentQuery.trim() && (
          <div
            className="table-wrapper"
            tabIndex={0}
            role="region"
            aria-label="نتائج البحث الشامل في طلبيات الجهات المتعاونة"
            style={{ border: '1px solid var(--card-border)', borderRadius: '14px' }}
          >
            <table className="custom-table">
              <thead>
                <tr>
                  <th>كود الشحنة</th>
                  <th>المستلم</th>
                  <th>رقم الهاتف</th>
                  <th>القيمة</th>
                  <th>الحالة الحالية</th>
                  <th>الجهة المتعاونة</th>
                  <th>الرحلة</th>
                  <th>إجراءات سريعة</th>
                </tr>
              </thead>
              <tbody>
                {globalShipmentResults.map(({ shipment: sh, partner: pr, trip: tr }) => {
                  const enrichedPr = pr ? enrichedPartners.find((ep) => ep.id === pr.id) : null;
                  return (
                    <tr key={sh.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">
                        {sh.trackingCode}
                      </td>
                      <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                      <td dir="ltr">{sh.receiverPhone}</td>
                      <td style={{ fontWeight: 800 }} dir="ltr">
                        {sh.isPrepaid ? '0 د.ل (خالصة)' : fmt(sh.amount)}
                      </td>
                      <td>
                        <select
                          className="glass-input"
                          disabled={sh.isSettled}
                          style={{
                            padding: '5px 8px',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            width: 'auto',
                            minWidth: '155px',
                            color: PARTNER_STATUS_META[sh.status]?.color,
                            borderColor: PARTNER_STATUS_META[sh.status]?.border,
                            opacity: sh.isSettled ? 0.7 : 1,
                          }}
                          value={sh.status}
                          onChange={(e) => handleChangeShipmentStatus(sh, e.target.value)}
                          aria-label={`تحديث حالة الشحنة ${sh.trackingCode}`}
                        >
                          {PARTNER_STATUSES.map((st) => (
                            <option key={st} value={st}>{PARTNER_STATUS_META[st].ar}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ fontWeight: 700 }}>{pr?.name || '—'}</td>
                      <td style={{ fontWeight: 800 }}>{tr ? `رحلة #${tr.tripNumber}` : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {enrichedPr && (
                            <button
                              type="button"
                              onClick={() => {
                                openPartnerProfile(enrichedPr, { tab: 'trips', tripId: tr?.id || null });
                                setGlobalShipmentQuery('');
                              }}
                              className="glass-button"
                              style={{ padding: '6px 12px', fontSize: '11.5px' }}
                            >
                              {Icon.trip}
                              <span>الانتقال للرحلة</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => triggerPrint({ mode: 'waybill', partner: pr, trip: tr, shipment: sh })}
                            className="pro-btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '11px' }}
                            title="طباعة بوليصة A5"
                          >
                            {Icon.print}
                            <span>A5</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {globalShipmentResults.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                      لا توجد طلبيات مطابقة لـ "{globalShipmentQuery}" في أي جهة متعاونة.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div
        className="glass-card"
        style={{
          padding: '14px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: `الكل (${enrichedPartners.length})` },
            { id: 'driver', label: `سائقون / مناديب (${globalTotals.driversCount})` },
            { id: 'company', label: `شركات / مكاتب (${globalTotals.companiesCount})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setTypeFilter(f.id)}
              className={typeFilter === f.id ? 'glass-button' : 'pro-btn-secondary'}
              style={{ padding: '8px 15px', fontSize: '12.5px' }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '260px', flex: '0 1 320px' }}>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingRight: '38px' }}
            placeholder="بحث باسم الجهة، الهاتف، أو العنوان..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            {Icon.search}
          </span>
        </div>
      </div>

      {/* Cooperating Entities Grid */}
      {filteredPartners.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '64px 24px' }}>
          <div style={{ color: 'var(--text-tertiary)', marginBottom: '12px', display: 'flex', justifyContent: 'center' }}>
            {Icon.partners}
          </div>
          <h3 style={{ margin: '0 0 8px', fontWeight: 900, fontSize: '17px' }}>لا توجد جهات متعاونة مسجلة بعد</h3>
          <p style={{ margin: '0 0 22px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            أضف أول شركة شحن، مكتب، أو مندوب متعاون لبدء إنشاء رحلاتهم المرقمة تلقائياً وتتبع التحصيلات والتسويات.
          </p>
          <button
            onClick={() => {
              setPartnerForm({ id: '', name: '', phone: '', address: '', entityType: 'driver', notes: '' });
              setShowPartnerModal(true);
            }}
            className="glass-button"
          >
            {Icon.plus}
            <span>إنشاء أول جهة متعاونة</span>
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '18px' }}>
          {filteredPartners.map((p) => (
            <div
              key={p.id}
              className="glass-card"
              style={{
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                transition: 'transform 0.2s ease, border-color 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 900, color: 'var(--text-primary)' }}>{p.name}</h3>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '3px 9px',
                        borderRadius: '99px',
                        fontSize: '11px',
                        fontWeight: 800,
                        background: p.entityType === 'company' ? 'rgba(99,102,241,0.14)' : 'rgba(6,182,212,0.14)',
                        color: p.entityType === 'company' ? '#818CF8' : '#22D3EE',
                      }}
                    >
                      {p.entityType === 'company' ? Icon.company : Icon.driver}
                      {ENTITY_TYPES[p.entityType]?.ar}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }} dir="ltr">
                      {Icon.phone} {p.phone}
                    </span>
                    {p.address && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        {Icon.pin} {p.address}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Financial Mini Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                <div style={{ padding: '10px', borderRadius: '11px', background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.18)' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 700 }}>لها (مستحق)</div>
                  <div style={{ fontSize: '14px', fontWeight: 900, color: '#10B981', marginTop: '2px' }} dir="ltr">
                    {fmt(p.financials.totalDueToPartner)}
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: '11px', background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.18)' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 700 }}>عليها (عُهد)</div>
                  <div style={{ fontSize: '14px', fontWeight: 900, color: '#F59E0B', marginTop: '2px' }} dir="ltr">
                    {fmt(p.financials.owedByPartner)}
                  </div>
                </div>
                <div style={{ padding: '10px', borderRadius: '11px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 700 }}>صافي الرصيد</div>
                  <div style={{ fontSize: '14px', fontWeight: 900, color: '#818CF8', marginTop: '2px' }} dir="ltr">
                    {fmt(p.financials.netBalance)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)', padding: '0 2px' }}>
                <span>الرحلات: <strong>{p.trips.length}</strong></span>
                <span>الشحنات: <strong>{p.financials.totalShipments}</strong></span>
                <span>التسويات: <strong>{p.financials.settlementsCount}</strong></span>
              </div>

              {/* Card Actions */}
              <div style={{ display: 'flex', gap: '8px', paddingTop: '10px', borderTop: '1px solid var(--card-border)' }}>
                <button
                  onClick={() => openPartnerProfile(p)}
                  className="glass-button"
                  style={{ flex: 1, padding: '10px 14px', fontSize: '12.5px' }}
                >
                  {Icon.trip}
                  <span>فتح الحساب والرحلات</span>
                </button>

                <button
                  onClick={() => {
                    setPartnerForm({
                      id: p.id,
                      name: p.name,
                      phone: p.phone,
                      address: p.address || '',
                      entityType: p.entityType || 'driver',
                      notes: p.notes || '',
                    });
                    setShowPartnerModal(true);
                  }}
                  className="pro-btn-secondary"
                  style={{ padding: '10px 12px' }}
                  title="تعديل"
                >
                  {Icon.edit}
                </button>

                <button
                  onClick={() => {
                    if (window.confirm(`هل أنت متأكد من حذف الجهة المتعاونة "${p.name}"؟`)) {
                      deleteCoopPartner(p.id)
                        .then(() => showToast('success', 'تم حذف الجهة المتعاونة'))
                        .catch((err) => showToast('error', err.message));
                    }
                  }}
                  className="pro-btn-danger"
                  style={{ padding: '10px 12px' }}
                  title="حذف"
                >
                  {Icon.trash}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── MODAL: CREATE / EDIT COOPERATING ENTITY ── */}
      {showPartnerModal && (
        <div className="modal-overlay" onClick={() => setShowPartnerModal(false)}>
          <div className="modal-content glass-panel" style={{ maxWidth: '500px', padding: '28px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>
                {partnerForm.id ? 'تعديل حساب الجهة المتعاونة' : 'إنشاء حساب جهة متعاونة جديدة'}
              </h2>
              <button onClick={() => setShowPartnerModal(false)} className="pro-btn-secondary" style={{ padding: '6px' }}>
                {Icon.x}
              </button>
            </div>

            <form onSubmit={handleSavePartner} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                  نوع الجهة المتعاونة *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  {[
                    { id: 'driver', label: 'مندوب / سائق', icon: Icon.driver },
                    { id: 'company', label: 'شركة / مكتب', icon: Icon.company },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPartnerForm((prev) => ({ ...prev, entityType: opt.id }))}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: '1.5px solid',
                        borderColor: partnerForm.entityType === opt.id ? 'var(--primary-color)' : 'var(--glass-border)',
                        background:
                          partnerForm.entityType === opt.id ? 'rgba(16,185,129,0.12)' : 'rgba(128,128,128,0.06)',
                        color: partnerForm.entityType === opt.id ? 'var(--primary-color)' : 'var(--text-secondary)',
                        fontWeight: 800,
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                  اسم الجهة (السائق / المكتب / الشركة) *
                </label>
                <input
                  required
                  className="glass-input"
                  placeholder="مثال: مكتب الفجر للشحن أو السائق سالم"
                  value={partnerForm.name}
                  onChange={(e) => setPartnerForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                  رقم الهاتف *
                </label>
                <input
                  required
                  className="glass-input"
                  placeholder="09XXXXXXXX"
                  dir="ltr"
                  value={partnerForm.phone}
                  onChange={(e) => setPartnerForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                  العنوان
                </label>
                <input
                  className="glass-input"
                  placeholder="المدينة - المنطقة / الشارع"
                  value={partnerForm.address}
                  onChange={(e) => setPartnerForm((prev) => ({ ...prev, address: e.target.value }))}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, marginBottom: '6px' }}>
                  ملاحظات (اختياري)
                </label>
                <input
                  className="glass-input"
                  placeholder="أي تفاصيل إضافية..."
                  value={partnerForm.notes}
                  onChange={(e) => setPartnerForm((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowPartnerModal(false)} className="pro-btn-secondary">
                  إلغاء
                </button>
                <button type="submit" className="glass-button">
                  {Icon.check}
                  <span>{partnerForm.id ? 'حفظ التعديلات' : 'إنشاء الحساب'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
