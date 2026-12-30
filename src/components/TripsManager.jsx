'use client';
import React, { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { CORE_TRIP_STATUSES, getCoreTripStatusMeta } from '@/services/tripsService';
import { computeShipmentFinancials } from '@/services/mockData';
import { PrintPortal, PrintHeader } from './PrintPortal';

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
  trip: <Svg size={20}><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></Svg>,
  driver: <Svg size={16}><rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></Svg>,
  branch: <Svg size={16}><rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" /></Svg>,
  search: <Svg size={15}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></Svg>,
  print: <Svg size={15}><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></Svg>,
  chevron: <Svg size={15}><polyline points="6 9 12 15 18 9" /></Svg>,
  box: <Svg size={15}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></Svg>,
  phone: <Svg size={13}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></Svg>,
  pin: <Svg size={13}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Svg>,
  check: <Svg size={15}><polyline points="20 6 9 17 4 12" /></Svg>,
  x: <Svg size={15}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg>,
  arrowLeft: <Svg size={15}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></Svg>,
};

function shipmentStatusLabel(status, isAr) {
  if (!isAr) return status || '';
  const map = {
    Registered: 'في انتظار الموافقة',
    'In Warehouse': 'تم الاستلام في المكتب',
    Printed: 'تم الطباعة',
    'Driver Assigned': 'إسناد المندوب',
    'Out for Delivery': 'تم تسليم الشحنة للمندوب',
    Delivered: 'تم التسليم',
    Returned: 'مرتجعة / تعذر التسليم',
    Cancelled: 'ملغاة',
  };
  return map[status] || status || '';
}

const TRIP_SHIPMENT_STATUS_OPTIONS = [
  { key: 'Registered', ar: 'في انتظار الموافقة', en: 'Pending Approval' },
  { key: 'In Warehouse', ar: 'تم الاستلام في المكتب', en: 'In Warehouse' },
  { key: 'Printed', ar: 'تم الطباعة', en: 'Printed' },
  { key: 'Out for Delivery', ar: 'تم تسليم الشحنة للمندوب', en: 'Out for Delivery' },
  { key: 'Delivered', ar: 'تم التسليم', en: 'Delivered' },
  { key: 'Returned', ar: 'مرتجعة / تعذر التسليم', en: 'Returned' },
];

export default function TripsManager({ onNavigate }) {
  const {
    lang,
    coreTrips,
    allShipments,
    shipmentsList,
    branches,
    effectiveBranchId,
    tripTransportFees,
    saveTripTransportFee,
    updateCoreTripStatus,
    updateShipmentStatus,
  } = useApp();

  const isAr = lang === 'ar';
  const fmt = (v) => `${Number(v || 0).toLocaleString('ar-LY')} ${isAr ? 'د.ل' : 'LYD'}`;
  const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('ar-LY') : '—');
  const getBranchName = (bId) => {
    if (!bId || bId === 'MAIN') return isAr ? 'المركز الرئيسي' : 'Main HQ';
    return (branches || []).find((b) => b.id === bId)?.name || bId;
  };

  // Category tabs: 'all' | 'driver' | 'branch'
  const [categoryTab, setCategoryTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTripId, setExpandedTripId] = useState(null);
  const [printTripPayload, setPrintTripPayload] = useState(null);
  const [updatingTracking, setUpdatingTracking] = useState(null);
  const [transportFeeDrafts, setTransportFeeDrafts] = useState({});
  const [transportNoteDrafts, setTransportNoteDrafts] = useState({});
  const [transportDeductSafe, setTransportDeductSafe] = useState({});
  const [savingTransportFeeId, setSavingTransportFeeId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Enrich each visible trip with its linked shipments strictly matched by trip.id
  // (using allShipments so both sending and receiving branches see trip shipments in sync!)
  const enrichedTrips = useMemo(() => {
    const shipmentPool = Array.isArray(allShipments) && allShipments.length > 0 ? allShipments : (shipmentsList || []);
    return (coreTrips || []).map((trip) => {
      const tripShipments = shipmentPool.filter((s) => s.tripId === trip.id);
      const finList = tripShipments.map(computeShipmentFinancials);
      const totalCod = finList.reduce((sum, f) => sum + f.collectFromReceiver, 0);
      const totalFees = finList.reduce((sum, f) => sum + f.totalFees, 0);
      const transportFee = Number(tripTransportFees?.[trip.id] || 0);
      const deliveredCount = tripShipments.filter(
        (s) => s.status === 'Delivered' || s.status === 'تم التسليم'
      ).length;
      return {
        ...trip,
        shipments: tripShipments,
        shipmentsCount: tripShipments.length,
        deliveredCount,
        totalCod,
        totalFees,
        transportFee,
      };
    });
  }, [coreTrips, allShipments, shipmentsList, tripTransportFees]);

  const handleSaveTransportFee = async (trip) => {
    const tripId = trip.id;
    const raw = transportFeeDrafts[tripId];
    const amt = Math.max(0, Number(raw !== undefined ? raw : (tripTransportFees?.[tripId] || 0)));
    setSavingTransportFeeId(tripId);
    try {
      await saveTripTransportFee(tripId, amt, {
        tripNumber: trip.tripNumber,
        assigneeName: trip.assigneeName,
        note: transportNoteDrafts[tripId] || '',
        deductFromSafe: !!transportDeductSafe[tripId],
      });
      showToast(
        'success',
        amt > 0
          ? (isAr ? `تم حفظ مصاريف رحلة #${trip.tripNumber} (${amt} د.ل) وإدراجها في قسم المصاريف` : `Saved trip #${trip.tripNumber} expense (${amt})`)
          : (isAr ? `تم تصفير مصاريف رحلة #${trip.tripNumber}` : `Cleared trip expense`)
      );
    } catch (err) {
      showToast('error', err?.message || 'تعذر حفظ مصاريف الرحلة');
    } finally {
      setSavingTransportFeeId(null);
    }
  };

  const handleUpdateTripShipmentStatus = async (sh, nextStatus, trip) => {
    if (!sh?.trackingNumber || !nextStatus || sh.status === nextStatus) return;
    setUpdatingTracking(sh.trackingNumber);
    try {
      const locLabel = trip?.assigneeCity || trip?.assigneeName || (isAr ? 'الفرع' : 'Branch');
      const detailsMap = {
        Registered: ['تم إرجاع الشحنة إلى حالة في انتظار الموافقة', 'Shipment reverted to pending approval'],
        'In Warehouse': [`تم استلام الشحنة في ${locLabel}`, `Shipment received at ${locLabel}`],
        Printed: ['تم طباعة بوليصة الشحنة', 'Waybill printed'],
        'Out for Delivery': [`الشحنة خارج للتوصيل (${locLabel})`, `Shipment out for delivery (${locLabel})`],
        Delivered: [`تم تسليم الشحنة للمستلم بنجاح (${locLabel})`, `Shipment delivered successfully (${locLabel})`],
        Returned: [`تعذر التسليم / شحنة مرتجعة (${locLabel})`, `Delivery failed / Returned (${locLabel})`],
      };
      const [detailsAr, detailsEn] = detailsMap[nextStatus] || [`تم تحديث الحالة إلى ${nextStatus}`, `Status updated to ${nextStatus}`];
      await updateShipmentStatus(sh.trackingNumber, nextStatus, locLabel, detailsAr, detailsEn);
      showToast('success', `${sh.trackingNumber}: ${shipmentStatusLabel(nextStatus, isAr)}`);
    } catch (err) {
      showToast('error', err?.message || 'تعذر تحديث حالة الشحنة');
    } finally {
      setUpdatingTracking(null);
    }
  };

  const driverTrips = useMemo(
    () => enrichedTrips.filter((t) => t.assignmentType === 'driver'),
    [enrichedTrips]
  );

  const branchTrips = useMemo(
    () => enrichedTrips.filter((t) => t.assignmentType === 'branch'),
    [enrichedTrips]
  );

  const filteredTrips = useMemo(() => {
    let list = enrichedTrips;
    if (categoryTab === 'driver') list = driverTrips;
    else if (categoryTab === 'branch') list = branchTrips;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (t) =>
        String(t.tripNumber).includes(q) ||
        `رحلة ${t.tripNumber}`.includes(q) ||
        (t.assigneeName && t.assigneeName.toLowerCase().includes(q)) ||
        (t.assigneePhone && t.assigneePhone.includes(q)) ||
        (t.assigneeCity && t.assigneeCity.toLowerCase().includes(q)) ||
        t.shipments.some((s) => s.trackingNumber && s.trackingNumber.toLowerCase().includes(q))
    );
  }, [enrichedTrips, driverTrips, branchTrips, categoryTab, searchQuery]);

  const totals = useMemo(() => {
    return enrichedTrips.reduce(
      (acc, t) => {
        acc.totalShipments += t.shipmentsCount;
        acc.totalCod += t.totalCod;
        return acc;
      },
      { totalShipments: 0, totalCod: 0 }
    );
  }, [enrichedTrips]);

  const handlePrintManifest = (trip) => {
    setPrintTripPayload(trip);
    setTimeout(() => {
      window.print();
    }, 180);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '22px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            padding: '12px 22px',
            borderRadius: '14px',
            fontWeight: 800,
            fontSize: '13px',
            color: '#fff',
            background: toast.type === 'error' ? 'rgba(239,68,68,0.96)' : 'rgba(16,185,129,0.96)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {toast.type === 'error' ? Icon.x : Icon.check}
          <span>{toast.text}</span>
        </div>
      )}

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
          background: 'var(--card-bg)',
          border: '1px solid rgba(99,102,241,0.28)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 22px rgba(99,102,241,0.35)',
              flexShrink: 0,
            }}
          >
            {Icon.trip}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {isAr ? 'الرحلات الأساسية (المناديب والفروع)' : 'Core Trips (Drivers & Branches)'}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {isAr
                ? 'تُنشأ الرحلات تلقائياً بترقيم تسلسلي عند تنفيذ الإسناد الجماعي للشحنات إلى مندوب أو إلى فرع، مع إمكانية طباعة مونيفيست A4 كامل.'
                : 'Trips are automatically created on bulk assignment to a driver or branch with full A4 RTL manifest printing.'}
            </p>
          </div>
        </div>

        {onNavigate && (
          <button onClick={() => onNavigate(1)} className="glass-button">
            {Icon.box}
            <span>{isAr ? 'الانتقال لإدارة الشحنات والإسناد' : 'Go to Shipments & Assign'}</span>
            {Icon.arrowLeft}
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="glass-card" style={{ padding: '20px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>
            {isAr ? 'إجمالي الرحلات' : 'Total Trips'}
          </div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '6px' }}>
            {enrichedTrips.length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {totals.totalShipments} {isAr ? 'شحنة مرتبطة' : 'linked shipments'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(16,185,129,0.28)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {Icon.driver} {isAr ? 'رحلات المناديب' : 'Driver Trips'}
          </div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#10B981', marginTop: '6px' }}>
            {driverTrips.length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {driverTrips.reduce((s, t) => s + t.shipmentsCount, 0)} {isAr ? 'شحنة مع المناديب' : 'shipments'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(99,102,241,0.3)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {Icon.branch} {isAr ? 'رحلات الفروع' : 'Branch Trips'}
          </div>
          <div style={{ fontSize: '26px', fontWeight: 900, color: '#818CF8', marginTop: '6px' }}>
            {branchTrips.length}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {branchTrips.reduce((s, t) => s + t.shipmentsCount, 0)} {isAr ? 'شحنة محولة للفروع' : 'shipments'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderColor: 'rgba(6,182,212,0.28)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-tertiary)' }}>
            {isAr ? 'إجمالي قيم الشحنات بالرحلات' : 'Total Trips COD Value'}
          </div>
          <div style={{ fontSize: '22px', fontWeight: 900, color: '#22D3EE', marginTop: '8px' }} dir="ltr">
            {fmt(totals.totalCod)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {isAr ? 'كافة الرحلات المسجلة' : 'All registered trips'}
          </div>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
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
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }} role="tablist" aria-label="تصنيف الرحلات">
          {[
            { id: 'all', icon: Icon.trip, label: isAr ? `الكل (${enrichedTrips.length})` : `All (${enrichedTrips.length})` },
            { id: 'driver', icon: Icon.driver, label: isAr ? `رحلات المناديب (${driverTrips.length})` : `Driver Trips (${driverTrips.length})` },
            { id: 'branch', icon: Icon.branch, label: isAr ? `رحلات الفروع (${branchTrips.length})` : `Branch Trips (${branchTrips.length})` },
          ].map((tab) => {
            const active = categoryTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryTab(tab.id)}
                className={active ? 'glass-button' : 'pro-btn-secondary'}
                style={{
                  padding: '9px 18px',
                  fontSize: '13px',
                  background: active
                    ? tab.id === 'branch'
                      ? 'linear-gradient(135deg, #6366F1, #4F46E5)'
                      : 'linear-gradient(135deg, #10B981, #059669)'
                    : undefined,
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: '250px', flex: '0 1 320px' }}>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingRight: '38px' }}
            placeholder={isAr ? 'بحث برقم الرحلة، المندوب، الفرع، أو التتبع...' : 'Search trip #, driver, branch, tracking...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            {Icon.search}
          </span>
        </div>
      </div>

      {/* Trips List */}
      {filteredTrips.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '58px 24px' }}>
          <div style={{ color: 'var(--text-tertiary)', display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            {Icon.trip}
          </div>
          <h3 style={{ margin: '0 0 8px', fontWeight: 900, fontSize: '17px' }}>
            {categoryTab === 'driver'
              ? 'لا توجد رحلات مناديب مسجلة بعد'
              : categoryTab === 'branch'
              ? 'لا توجد رحلات فروع مسجلة بعد'
              : 'لا توجد رحلات مسجلة بعد'}
          </h3>
          <p style={{ margin: '0 0 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            لإنشاء رحلة تلقائياً، افتح قسم <strong>إدارة الشحنات</strong>، حدد مجموعة من الشحنات (Bulk Select)، واختر <strong>إسناد إلى مندوب</strong> أو <strong>إسناد إلى فرع</strong>.
          </p>
          {onNavigate && (
            <button onClick={() => onNavigate(1)} className="glass-button">
              {Icon.box}
              <span>فتح إدارة الشحنات لإنشاء رحلة</span>
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredTrips.map((trip) => {
            const isExpanded = expandedTripId === trip.id;
            const isBranch = trip.assignmentType === 'branch';
            const stMeta = getCoreTripStatusMeta(trip.status);

            return (
              <div
                key={trip.id}
                className="glass-card"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  borderColor: isExpanded
                    ? isBranch
                      ? 'rgba(99,102,241,0.42)'
                      : 'rgba(16,185,129,0.42)'
                    : 'var(--card-border)',
                }}
              >
                {/* Trip Card Header */}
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
                    background: isExpanded ? 'rgba(128,128,128,0.04)' : 'transparent',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '14px',
                        background: isBranch
                          ? 'linear-gradient(135deg, #6366F1, #4F46E5)'
                          : 'linear-gradient(135deg, #10B981, #059669)',
                        color: '#fff',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: '15px',
                        flexShrink: 0,
                      }}
                    >
                      #{trip.tripNumber}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 900, fontSize: '16px', color: 'var(--text-primary)' }}>
                          {isAr ? `رحلة رقم ${trip.tripNumber}` : `Trip #${trip.tripNumber}`}
                        </span>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 10px',
                            borderRadius: '99px',
                            fontSize: '11px',
                            fontWeight: 800,
                            background: isBranch ? 'rgba(99,102,241,0.14)' : 'rgba(16,185,129,0.14)',
                            color: isBranch ? '#818CF8' : '#10B981',
                            border: `1px solid ${isBranch ? 'rgba(99,102,241,0.3)' : 'rgba(16,185,129,0.3)'}`,
                          }}
                        >
                          {isBranch ? Icon.branch : Icon.driver}
                          {isBranch ? 'رحلة فرع' : 'رحلة مندوب'}
                        </span>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 10px',
                            borderRadius: '8px',
                            fontSize: '11px',
                            fontWeight: 800,
                            background: stMeta.bg,
                            color: stMeta.color,
                            border: `1px solid ${stMeta.border}`,
                          }}
                        >
                          {isAr ? stMeta.ar : stMeta.en}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                          marginTop: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          {isBranch ? 'إلى الفرع:' : 'المندوب:'}{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>{trip.assigneeName}</strong>
                        </span>
                        {isBranch && trip.sourceBranchId && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 800,
                            background: trip.branchId === effectiveBranchId ? 'rgba(245,158,11,0.14)' : 'rgba(59,130,246,0.12)',
                            color: trip.branchId === effectiveBranchId ? '#F59E0B' : '#3B82F6',
                          }}>
                            {trip.branchId === effectiveBranchId
                              ? `واردة من: ${getBranchName(trip.sourceBranchId)}`
                              : `مرسلة من: ${getBranchName(trip.sourceBranchId)}`}
                          </span>
                        )}
                        {trip.assigneePhone && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }} dir="ltr">
                            {Icon.phone} {trip.assigneePhone}
                          </span>
                        )}
                        {trip.assigneeCity && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            {Icon.pin} {trip.assigneeCity}
                          </span>
                        )}
                        <span style={{ color: 'var(--text-tertiary)' }}>{fmtDateTime(trip.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Metrics & Actions */}
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ textAlign: 'left', marginLeft: '6px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 700 }}>
                        {trip.shipmentsCount} شحنة ({trip.deliveredCount} مسلمة)
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 900, color: '#22D3EE' }} dir="ltr">
                        {fmt(trip.totalCod)}
                      </div>
                    </div>

                    <select
                      className="glass-input"
                      style={{ width: 'auto', padding: '7px 10px', fontSize: '12px', fontWeight: 700 }}
                      value={trip.status}
                      onChange={(e) =>
                        updateCoreTripStatus(trip.id, e.target.value)
                          .then(() => showToast('success', `تم تحديث حالة رحلة رقم ${trip.tripNumber}`))
                          .catch((err) => showToast('error', err.message))
                      }
                      aria-label="تغيير حالة الرحلة"
                    >
                      {CORE_TRIP_STATUSES.map((st) => (
                        <option key={st.key} value={st.key}>
                          {isAr ? st.ar : st.en}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => handlePrintManifest(trip)}
                      className="glass-button"
                      style={{ padding: '8px 14px', fontSize: '12px' }}
                    >
                      {Icon.print}
                      <span>طباعة مونيفيست (A4)</span>
                    </button>

                    <button
                      onClick={() => setExpandedTripId(isExpanded ? null : trip.id)}
                      className="pro-btn-secondary"
                      style={{
                        padding: '8px',
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                      aria-label="عرض تفاصيل الشحنات"
                    >
                      {Icon.chevron}
                    </button>
                  </div>
                </div>

                {/* Expanded Shipments Inside Trip */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--card-border)' }}>
                    <div
                      style={{
                        padding: '12px 22px',
                        background: isBranch ? 'rgba(99,102,241,0.06)' : 'rgba(16,185,129,0.05)',
                        borderBottom: '1px solid var(--card-border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                        {isBranch && (
                          <div>
                            <span style={{ color: 'var(--text-tertiary)' }}>المطلوب من الفرع (شامل كامل الرسوم): </span>
                            <strong style={{ color: '#10B981', fontSize: '13.5px' }} dir="ltr">{fmt(trip.totalCod)}</strong>
                          </div>
                        )}
                        <div>
                          <span style={{ color: 'var(--text-tertiary)' }}>{isBranch ? 'إجمالي مكسب التوصيل: ' : 'إجمالي رسوم الرحلة: '}</span>
                          <strong style={{ color: '#818CF8' }} dir="ltr">{fmt(trip.totalFees)}</strong>
                        </div>
                        {trip.transportFee > 0 && (
                          <div>
                            <span style={{ color: 'var(--text-tertiary)' }}>صافي الرحلة بعد المصاريف: </span>
                            <strong style={{ color: '#22D3EE' }} dir="ltr">
                              {fmt((isBranch ? trip.totalFees : trip.shipments.reduce((s, sh) => s + computeShipmentFinancials(sh).officeCodRevenue, 0)) - trip.transportFee)}
                            </strong>
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <label style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          مصاريف الرحلة (د.ل):
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="glass-input"
                          style={{ width: '84px', padding: '5px 8px', fontSize: '12px' }}
                          placeholder="0"
                          value={transportFeeDrafts[trip.id] !== undefined ? transportFeeDrafts[trip.id] : (trip.transportFee > 0 ? String(trip.transportFee) : '')}
                          onChange={(e) => setTransportFeeDrafts((p) => ({ ...p, [trip.id]: e.target.value }))}
                        />
                        <input
                          type="text"
                          className="glass-input"
                          style={{ width: '150px', padding: '5px 8px', fontSize: '11.5px' }}
                          placeholder="البيان (مثلاً: نقل شكارة)"
                          value={transportNoteDrafts[trip.id] || ''}
                          onChange={(e) => setTransportNoteDrafts((p) => ({ ...p, [trip.id]: e.target.value }))}
                        />
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-tertiary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                          <input
                            type="checkbox"
                            checked={!!transportDeductSafe[trip.id]}
                            onChange={(e) => setTransportDeductSafe((p) => ({ ...p, [trip.id]: e.target.checked }))}
                          />
                          خصم من الخزينة
                        </label>
                        <button
                          type="button"
                          disabled={savingTransportFeeId === trip.id}
                          onClick={() => handleSaveTransportFee(trip)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '8px',
                            border: 'none',
                            background: '#6366F1',
                            color: '#fff',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            cursor: savingTransportFeeId === trip.id ? 'wait' : 'pointer',
                          }}
                        >
                          {savingTransportFeeId === trip.id ? '...' : 'حفظ في المصاريف'}
                        </button>
                      </div>
                    </div>
                    {trip.notes && (
                      <div
                        style={{
                          padding: '10px 22px',
                          background: 'rgba(245,158,11,0.06)',
                          borderBottom: '1px solid var(--card-border)',
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <strong>ملاحظات الرحلة:</strong> {trip.notes}
                      </div>
                    )}
                    <div
                      className="table-wrapper"
                      tabIndex={0}
                      role="region"
                      aria-label={`شحنات رحلة رقم ${trip.tripNumber}`}
                    >
                      <table className="custom-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>رقم التتبع</th>
                            <th>المرسل / المتجر</th>
                            <th>المستلم</th>
                            <th>هاتف المستلم</th>
                            <th>المدينة</th>
                            <th>القيمة الإجمالية</th>
                            <th>الحالة</th>
                            <th>تحديث حالة الشحنة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {trip.shipments.map((sh, idx) => {
                            const isBusy = updatingTracking === sh.trackingNumber;
                            const isDelivered = sh.status === 'Delivered' || sh.status === 'تم التسليم';
                            const isReceived = sh.status === 'In Warehouse' || sh.status === 'تم الاستلام';
                            return (
                            <tr key={sh.trackingNumber}>
                              <td style={{ fontWeight: 700, color: 'var(--text-tertiary)' }}>{idx + 1}</td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">
                                {sh.trackingNumber}
                              </td>
                              <td style={{ fontWeight: 700 }}>{sh.senderName}</td>
                              <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                              <td dir="ltr">{sh.receiverPhone}</td>
                              <td>{sh.receiverCity}</td>
                              <td style={{ fontWeight: 900 }} dir="ltr">{fmt(computeShipmentFinancials(sh).collectFromReceiver)}</td>
                              <td>
                                <span className={`badge badge-${(sh.status || '').toLowerCase().replace(/\s+/g, '')}`}>
                                  {shipmentStatusLabel(sh.status, isAr)}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  {!isReceived && !isDelivered && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleUpdateTripShipmentStatus(sh, 'In Warehouse', trip)}
                                      style={{
                                        padding: '4px 9px',
                                        borderRadius: '7px',
                                        border: '1px solid rgba(245,158,11,0.35)',
                                        background: 'rgba(245,158,11,0.12)',
                                        color: '#F59E0B',
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        cursor: isBusy ? 'wait' : 'pointer',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      تم الاستلام
                                    </button>
                                  )}
                                  {!isDelivered && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleUpdateTripShipmentStatus(sh, 'Delivered', trip)}
                                      style={{
                                        padding: '4px 9px',
                                        borderRadius: '7px',
                                        border: '1px solid rgba(16,185,129,0.35)',
                                        background: 'rgba(16,185,129,0.12)',
                                        color: '#10B981',
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        cursor: isBusy ? 'wait' : 'pointer',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      تم التسليم
                                    </button>
                                  )}
                                  <select
                                    className="glass-input"
                                    disabled={isBusy}
                                    value={sh.status || 'Registered'}
                                    onChange={(e) => handleUpdateTripShipmentStatus(sh, e.target.value, trip)}
                                    style={{ width: 'auto', padding: '4px 8px', fontSize: '11px', fontWeight: 700, minWidth: '125px' }}
                                    aria-label={`تحديث حالة ${sh.trackingNumber}`}
                                  >
                                    {TRIP_SHIPMENT_STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.key} value={opt.key}>
                                        {isAr ? opt.ar : opt.en}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                          {trip.shipments.length === 0 && (
                            <tr>
                              <td colSpan="9" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                                لا توجد شحنات مرتبطة حالياً بهذه الرحلة (قد تكون حُذفت أو أُعيد إسنادها لرحلة أخرى).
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
          })}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          PRINTABLE A4 RTL TRIP MANIFEST
      ══════════════════════════════════════════════════════════════════ */}
      {printTripPayload && (
        <PrintPortal pageSize="A4">
          <div className="cp-print-a4">
            <PrintHeader
              subtitle={`كشف ومونيفيست رحلة — ${printTripPayload.assignmentType === 'branch' ? 'تحويل وإسناد لفرع' : 'تسليم لمندوب'}`}
              title={`رحلة رقم #${printTripPayload.tripNumber}`}
              referenceLabel="رقم الرحلة"
              referenceValue={`#${printTripPayload.tripNumber}`}
              dateTime={fmtDateTime(printTripPayload.createdAt)}
              extraMeta={
                <>
                  الحالة: <strong>{getCoreTripStatusMeta(printTripPayload.status).ar}</strong>
                </>
              }
            />

            <div className="cp-print-meta-grid">
              <div className="cp-print-meta-box">
                <div className="cp-print-meta-title">
                  {printTripPayload.assignmentType === 'branch' ? 'بيانات الفرع المُسنَد إليه' : 'بيانات المندوب المُسنَد إليه'}
                </div>
                <div className="cp-print-meta-row">
                  <span>{printTripPayload.assignmentType === 'branch' ? 'اسم الفرع:' : 'اسم المندوب:'}</span>
                  <strong>{printTripPayload.assigneeName}</strong>
                </div>
                <div className="cp-print-meta-row">
                  <span>رقم الهاتف:</span>
                  <strong dir="ltr">{printTripPayload.assigneePhone || '—'}</strong>
                </div>
                <div className="cp-print-meta-row">
                  <span>المدينة / المنطقة:</span>
                  <strong>{printTripPayload.assigneeCity || '—'}</strong>
                </div>
              </div>

              <div className="cp-print-meta-box">
                <div className="cp-print-meta-title">ملخص الرحلة</div>
                <div className="cp-print-meta-row"><span>رقم الرحلة:</span><strong>#{printTripPayload.tripNumber}</strong></div>
                <div className="cp-print-meta-row"><span>عدد الطلبيات / الشحنات:</span><strong>{printTripPayload.shipmentsCount} شحنة</strong></div>
                <div className="cp-print-meta-row"><span>إجمالي القيمة المالية (COD):</span><strong dir="ltr">{fmt(printTripPayload.totalCod)}</strong></div>
                <div className="cp-print-meta-row"><span>تاريخ الطباعة:</span><strong>{new Date().toLocaleDateString('ar-LY')}</strong></div>
              </div>
            </div>

            <table className="print-table" style={{ marginTop: '14px' }}>
              <thead>
                <tr>
                  <th style={{ width: '32px', textAlign: 'center' }}>#</th>
                  <th>رقم التتبع</th>
                  <th>المرسل</th>
                  <th>المستلم</th>
                  <th>الهاتف</th>
                  <th>المدينة</th>
                  <th>البضاعة</th>
                  <th>التوصيل</th>
                  <th>الدفع على</th>
                  <th>المحصّل</th>
                  <th>التوقيع</th>
                </tr>
              </thead>
              <tbody>
                {printTripPayload.shipments.map((s, idx) => {
                  const fin = computeShipmentFinancials(s);
                  return (
                    <tr key={s.trackingNumber}>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }} dir="ltr">{s.trackingNumber}</td>
                      <td>{s.senderName}</td>
                      <td style={{ fontWeight: 700 }}>{s.receiverName}</td>
                      <td dir="ltr">{s.receiverPhone}</td>
                      <td>{s.receiverCity}</td>
                      <td dir="ltr">{fin.productPrice.toLocaleString('ar-LY')} د.ل</td>
                      <td dir="ltr">{fin.totalFees.toLocaleString('ar-LY')} د.ل</td>
                      <td style={{ fontWeight: 700 }}>{fin.chargeLabelAr}</td>
                      <td style={{ fontWeight: 800 }} dir="ltr">{fin.collectFromReceiver.toLocaleString('ar-LY')} د.ل</td>
                      <td style={{ width: '64px' }}></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {(() => {
              const finRows = printTripPayload.shipments.map(computeShipmentFinancials);
              const totalGoods = finRows.reduce((a, r) => a + r.productPrice, 0);
              const totalFees = finRows.reduce((a, r) => a + r.totalFees, 0);
              const totalCollect = finRows.reduce((a, r) => a + r.collectFromReceiver, 0);
              return (
                <div className="cp-print-summary-strip">
                  <div><span>إجمالي الشحنات:</span> <strong>{printTripPayload.shipmentsCount}</strong></div>
                  <div><span>إجمالي البضاعة:</span> <strong dir="ltr">{fmt(totalGoods)}</strong></div>
                  <div><span>إجمالي التوصيل + COD:</span> <strong dir="ltr">{fmt(totalFees)}</strong></div>
                  <div style={{ color: '#0D7847' }}>
                    <span>
                      {printTripPayload.assignmentType === 'branch'
                        ? 'المطلوب من الفرع (شامل كامل الرسوم):'
                        : 'إجمالي المطلوب تحصيله:'}
                    </span>{' '}
                    <strong dir="ltr">{fmt(totalCollect)}</strong>
                  </div>
                  {printTripPayload.transportFee > 0 && (
                    <div>
                      <span>مصاريف الرحلة:</span>{' '}
                      <strong dir="ltr">{fmt(printTripPayload.transportFee)}</strong>
                    </div>
                  )}
                </div>
              );
            })()}

            {printTripPayload.notes && (
              <div style={{ marginTop: '10px', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px' }}>
                <strong>ملاحظات:</strong> {printTripPayload.notes}
              </div>
            )}

            <div className="print-footer-signatures">
              <div className="print-signature-box">
                <div className="print-signature-line">
                  {printTripPayload.assignmentType === 'branch' ? 'توقيع مستلم الفرع' : 'توقيع المندوب'}
                </div>
              </div>
              <div className="print-signature-box">
                <div className="print-signature-line">توقيع مسؤول العمليات</div>
              </div>
              <div className="print-signature-box">
                <div className="print-signature-line">ختم الشركة</div>
              </div>
            </div>

            <div className="print-footer-note">
              مونيفيست رحلة رسمي — شركة تمويل للتوصيل السريع — مقاس A4
            </div>
          </div>
        </PrintPortal>
      )}
    </div>
  );
}
