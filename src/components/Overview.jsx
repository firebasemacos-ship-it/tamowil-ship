'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { computePartnerFinancials } from '@/services/partnerService';

export default function Overview({ onNavigate }) {
  const {
    lang,
    currentUser,
    dashboardStats: stats,
    shipmentsList: shipments,
    safes,
    cooperatingPartners,
    partnerTrips,
    partnerShipments,
    partnerCustodies,
    partnerSettlements,
    partnerLogs,
    tickets,
    resetSystemData,
  } = useApp();

  const isAr = lang === 'ar';
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  async function handleConfirmReset() {
    setIsResetting(true);
    try {
      await resetSystemData();
      setShowResetModal(false);
    } catch (err) {
      alert(err.message || 'حدث خطأ أثناء تصفير النظام');
    } finally {
      setIsResetting(false);
    }
  }

  const fmt = (val) => `${Number(val || 0).toLocaleString('ar-LY')} ${isAr ? 'د.ل' : 'LYD'}`;

  // Main Safe & Custody Safe summary
  const mainSafe = useMemo(
    () =>
      (safes || []).find((s) => s.id === 'SAFE-001' || (s.isMainSafe && !s.isCustodySafe)) ||
      (safes || []).find((s) => !s.isCustodySafe) || { balance: 0, name: 'الخزينة الرئيسية' },
    [safes]
  );

  const custodySafe = useMemo(
    () => (safes || []).find((s) => s.id === 'SAFE-005' || s.isCustodySafe) || { balance: 0 },
    [safes]
  );

  // Cooperating Entities live KPI summary
  const coopSummary = useMemo(() => {
    let netDue = 0;
    for (const p of cooperatingPartners || []) {
      const f = computePartnerFinancials(p.id, partnerShipments, partnerCustodies, partnerSettlements);
      netDue += f.netPayableNow;
    }
    return {
      partnersCount: (cooperatingPartners || []).length,
      tripsCount: (partnerTrips || []).length,
      shipmentsCount: (partnerShipments || []).length,
      netDue,
    };
  }, [cooperatingPartners, partnerTrips, partnerShipments, partnerCustodies, partnerSettlements]);

  // Unified recent activity (Core Shipments + Cooperating Entities)
  const recentActivity = useMemo(() => {
    const coreLogs = (shipments || []).flatMap((s) =>
      (s.history || []).map((h) => ({
        scope: 'core',
        code: s.trackingNumber,
        details: isAr ? h.detailsAr : h.detailsEn,
        location: h.location || '',
        timestamp: h.timestamp ? new Date(h.timestamp).getTime() : 0,
      }))
    );

    const coopRecent = (partnerLogs || []).slice(0, 8).map((l) => ({
      scope: 'partner',
      code: l.entityScope === 'trip' ? 'رحلة متعاونة' : 'شحنة متعاونة',
      details: l.note || `تحديث الحالة إلى ${l.newStatus}`,
      location: l.actor || 'الجهات المتعاونة',
      timestamp: l.changedAt ? new Date(l.changedAt).getTime() : 0,
    }));

    return [...coreLogs, ...coopRecent]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 6);
  }, [shipments, partnerLogs, isAr]);

  const totalBase = stats.total || 1;
  const deliveredPct = Math.round((stats.delivered / totalBase) * 100);
  const progressPct = Math.round((stats.progress / totalBase) * 100);
  const warehousePct = Math.round((stats.warehouse / totalBase) * 100);
  const registeredPct = Math.round((stats.registered / totalBase) * 100);
  const returnedPct = Math.round(((stats.returned || 0) / totalBase) * 100);

  const openTicketsCount = (tickets || []).filter((t) => t.status !== 'Closed' && t.status !== 'مغلقة').length;

  const primaryKPIs = [
    {
      titleAr: 'الخزينة الرئيسية (السيولة)',
      titleEn: 'Main Treasury Balance',
      value: fmt(mainSafe.balance),
      subAr: mainSafe.name || 'الرصيد النقدي المتاح الآن',
      subEn: 'Available main safe cash',
      accent: '#10B981',
      bg: 'rgba(16, 185, 129, 0.12)',
      tabId: 8,
      icon: (
        <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      ),
    },
    {
      titleAr: 'إجمالي الشحنات (القسم الرئيسي)',
      titleEn: 'Core Shipments',
      value: stats.total,
      subAr: `${stats.delivered} مكتملة • ${stats.progress} قيد التوصيل`,
      subEn: `${stats.delivered} delivered • ${stats.progress} active`,
      accent: '#6366F1',
      bg: 'rgba(99, 102, 241, 0.12)',
      tabId: 1,
      icon: (
        <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
        </svg>
      ),
    },
    {
      titleAr: 'الجهات المتعاونة والرحلات',
      titleEn: 'Cooperating Entities',
      value: `${coopSummary.partnersCount} ${isAr ? 'جهة' : 'Partners'}`,
      subAr: `${coopSummary.tripsCount} رحلة • مستحق: ${fmt(coopSummary.netDue)}`,
      subEn: `${coopSummary.tripsCount} trips • Due: ${fmt(coopSummary.netDue)}`,
      accent: '#06B6D4',
      bg: 'rgba(6, 182, 212, 0.12)',
      tabId: 12,
      icon: (
        <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>
        </svg>
      ),
    },
    {
      titleAr: 'صافي إيرادات الشحن',
      titleEn: 'Net Shipping Revenue',
      value: fmt(stats.netCompanyProfits ?? stats.totalRevenue ?? 0),
      subAr: `إجمالي COD المحصّل: ${fmt(stats.totalCodCollected)}`,
      subEn: `Total COD: ${fmt(stats.totalCodCollected)}`,
      accent: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.12)',
      tabId: 7,
      icon: (
        <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
        </svg>
      ),
    },
  ];

  const bars = [
    { labelAr: 'تم التسليم', labelEn: 'Delivered', pct: deliveredPct, count: stats.delivered, color: '#10B981' },
    { labelAr: 'خارج للتوصيل', labelEn: 'Out for Delivery', pct: progressPct, count: stats.progress, color: '#3B82F6' },
    { labelAr: 'في المستودع', labelEn: 'In Warehouse', pct: warehousePct, count: stats.warehouse, color: '#F59E0B' },
    { labelAr: 'مسجلة حديثاً', labelEn: 'Registered', pct: registeredPct, count: stats.registered, color: '#818CF8' },
    { labelAr: 'مرتجع / تعذر التسليم', labelEn: 'Returned', pct: returnedPct, count: stats.returned || 0, color: '#EF4444' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ── Executive Hero Header ── */}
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
          background: 'linear-gradient(135deg, rgba(16,185,129,0.09), rgba(99,102,241,0.06))',
          border: '1px solid var(--glass-border)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 10px',
                borderRadius: '99px',
                fontSize: '11px',
                fontWeight: 800,
                background: 'rgba(16,185,129,0.14)',
                color: '#10B981',
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981' }} />
              {isAr ? 'متصل بقاعدة البيانات الحية' : 'Live Database Sync'}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>
            {isAr ? `مرحباً بك، ${currentUser?.name || 'مدير النظام'}` : `Welcome back, ${currentUser?.name || 'Admin'}`}
          </h1>
          <p style={{ margin: '5px 0 0', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            {isAr
              ? 'ملخص تنفيذي فوري للخزينة الرئيسية، الشحنات، الجهات المتعاونة، والتسويات المالية.'
              : 'Real-time executive overview of treasury, shipments, cooperating entities, and settlements.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {onNavigate && (
            <button onClick={() => onNavigate(12)} className="glass-button" style={{ padding: '11px 18px', fontSize: '13px' }}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>
              </svg>
              <span>{isAr ? 'الجهات المتعاونة' : 'Cooperating Entities'}</span>
            </button>
          )}
          <button
            onClick={() => setShowResetModal(true)}
            className="pro-btn-danger"
            style={{ padding: '11px 16px', fontSize: '12.5px' }}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
            <span>{isAr ? 'تصفير النظام' : 'Reset System'}</span>
          </button>
        </div>
      </div>

      {/* ── Primary KPI Cards Grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
        {primaryKPIs.map((card, i) => (
          <div
            key={i}
            onClick={() => onNavigate && onNavigate(card.tabId)}
            className="glass-card"
            style={{
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              cursor: onNavigate ? 'pointer' : 'default',
              borderColor: `${card.accent}33`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-secondary)' }}>
                {isAr ? card.titleAr : card.titleEn}
              </span>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: card.bg,
                  color: card.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {card.icon}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1.15 }} dir="ltr">
                {card.value}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', marginTop: '6px', fontWeight: 600 }}>
                {isAr ? card.subAr : card.subEn}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Secondary Operational Pulse Strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
        <div
          onClick={() => onNavigate && onNavigate(3)}
          className="glass-card"
          style={{ padding: '16px 18px', cursor: onNavigate ? 'pointer' : 'default', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 700 }}>عُهد المناديب الميدانية</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#FBBF24', marginTop: '3px' }} dir="ltr">
              {fmt(custodySafe.balance)}
            </div>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-secondary)' }}>{stats.activeDrivers} سائق</span>
        </div>

        <div
          onClick={() => onNavigate && onNavigate(2)}
          className="glass-card"
          style={{ padding: '16px 18px', cursor: onNavigate ? 'pointer' : 'default', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 700 }}>أرصدة محافظ التجار</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#22D3EE', marginTop: '3px' }} dir="ltr">
              {fmt(stats.totalMerchantBalance)}
            </div>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 800, color: stats.pendingPayoutsCount > 0 ? '#F87171' : 'var(--text-secondary)' }}>
            {stats.pendingPayoutsCount} طلب سحب
          </span>
        </div>

        <div
          onClick={() => onNavigate && onNavigate(12)}
          className="glass-card"
          style={{ padding: '16px 18px', cursor: onNavigate ? 'pointer' : 'default', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 700 }}>شحنات الجهات المتعاونة</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#818CF8', marginTop: '3px' }}>
              {coopSummary.shipmentsCount} {isAr ? 'شحنة' : 'Items'}
            </div>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#10B981' }}>{coopSummary.tripsCount} رحلة</span>
        </div>

        <div
          onClick={() => onNavigate && onNavigate(5)}
          className="glass-card"
          style={{ padding: '16px 18px', cursor: onNavigate ? 'pointer' : 'default', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 700 }}>تذاكر الدعم المفتوحة</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: openTicketsCount > 0 ? '#F87171' : '#10B981', marginTop: '3px' }}>
              {openTicketsCount}
            </div>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {openTicketsCount === 0 ? 'مكتمل' : 'بحاجة لرد'}
          </span>
        </div>
      </div>

      {/* ── Analytics & Live Operations Row ── */}
      <div
        className="pro-responsive-split"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(300px, 0.85fr)', gap: '18px', alignItems: 'start' }}
      >
        {/* Status Distribution Card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '18px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '15.5px', color: 'var(--text-primary)' }}>
                {isAr ? 'توزيع حالات الشحنات (النظام الرئيسي)' : 'Shipment Status Distribution'}
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                {isAr ? 'النسب الفعلية لحالات التوصيل الحالية' : 'Current delivery progress breakdown'}
              </span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--primary-color)', background: 'rgba(16,185,129,0.12)', padding: '4px 10px', borderRadius: '8px' }}>
              {stats.total} {isAr ? 'شحنة' : 'total'}
            </span>
          </div>

          {bars.map((bar, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: bar.color }}>
                  {isAr ? bar.labelAr : bar.labelEn}
                </span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }} dir="ltr">
                  {bar.count} ({bar.pct}%)
                </span>
              </div>
              <div style={{ height: '9px', borderRadius: '99px', backgroundColor: 'rgba(128,128,128,0.12)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    borderRadius: '99px',
                    backgroundColor: bar.color,
                    width: `${bar.pct}%`,
                    transition: 'width 0.9s cubic-bezier(0.34,1.56,0.64,1)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Recent Operations Feed */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px' }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: '15.5px', color: 'var(--text-primary)' }}>
              {isAr ? 'آخر تحديثات العمليات' : 'Recent Operations'}
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
              {isAr ? 'الشحنات والجهات المتعاونة لحظة بلحظة' : 'Latest live operational events'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivity.map((log, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start',
                  paddingBottom: '12px',
                  borderBottom: i < recentActivity.length - 1 ? '1px solid var(--card-border)' : 'none',
                }}
              >
                <div
                  style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    backgroundColor: log.scope === 'partner' ? '#06B6D4' : 'var(--primary-color)',
                    marginTop: '5px',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: log.scope === 'partner' ? '#22D3EE' : 'var(--primary-color)' }}>
                      {log.code}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }} dir="ltr">
                      {log.timestamp
                        ? `${new Date(log.timestamp).getHours()}:${String(new Date(log.timestamp).getMinutes()).padStart(2, '0')}`
                        : ''}
                    </span>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {log.details}
                  </p>
                  <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>{log.location}</span>
                </div>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <div style={{ textAlign: 'center', padding: '28px 10px', color: 'var(--text-tertiary)', fontSize: '12.5px' }}>
                لا توجد عمليات مسجلة بعد — المنظومة جاهزة للعمل الفعلي.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ══ System Reset Confirmation Modal ══ */}
      {showResetModal && (
        <div className="modal-overlay" onClick={() => !isResetting && setShowResetModal(false)}>
          <div className="modal-content glass-panel" style={{ padding: '32px', maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '16px', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EF4444', flexShrink: 0 }}>
                <svg width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
              </div>
              <div>
                <h3 style={{ fontWeight: 900, fontSize: '17px', color: '#EF4444', margin: 0 }}>
                  {isAr ? 'تأكيد تصفير وإعادة تعيين النظام' : 'Confirm System Reset'}
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '4px 0 0' }}>
                  {isAr ? 'حذف المعاملات وتصفير الخزائن مع الحفاظ على الحسابات' : 'Purge transactions and zero safes while retaining accounts'}
                </p>
              </div>
            </div>

            <div
              style={{
                padding: '16px 18px',
                borderRadius: '14px',
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.25)',
                marginBottom: '24px',
                fontSize: '13px',
                color: 'var(--text-primary)',
                lineHeight: 1.6,
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <svg width="16" height="16" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: '3px' }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <span><b>تنبيه هام جداً:</b> سيتم حذف جميع الشحنات، المعاملات المالية، طلبات السحب، وتسويات المندوبين، وتصفير جميع الخزائن إلى <b>0.00 د.ل</b> بشكل نهائي.</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <svg width="16" height="16" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: '3px' }}>
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span><b>الحسابات المحتفظ بها:</b> حسابات المتاجر والمندوبين والموظفين والجهات المتعاونة ستبقى مسجلة في النظام.</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={isResetting}
                onClick={() => setShowResetModal(false)}
                className="pro-btn-secondary"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isResetting}
                onClick={handleConfirmReset}
                style={{
                  padding: '11px 26px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: isResetting ? 'wait' : 'pointer',
                  fontSize: '13px',
                  boxShadow: '0 4px 16px rgba(239,68,68,0.4)',
                  opacity: isResetting ? 0.7 : 1,
                }}
              >
                {isResetting ? (isAr ? 'جاري التصفير...' : 'Resetting...') : (isAr ? 'تأكيد تصفير النظام الآن' : 'Confirm Reset Now')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
