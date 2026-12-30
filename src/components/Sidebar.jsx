'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';

const NAV_GROUPS = [
  {
    id: 'operations',
    ar: 'العمليات التشغيلية',
    en: 'Operations',
    items: [
      {
        id: 0, perm: 'overview', ar: 'لوحة التحكم الرئيسية', en: 'Dashboard',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
      },
      {
        id: 1, perm: 'shipments', ar: 'إدارة الشحنات', en: 'Shipments',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11a2 2 0 012 2v3m0 0h3l3 4v4h-3m-3-4H8m0 0a2 2 0 100 4 2 2 0 000-4zm9 0a2 2 0 100 4 2 2 0 000-4z"/></svg>,
      },
      {
        id: 13, perm: 'trips', ar: 'الرحلات', en: 'Trips', badgeKey: 'trips',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 000-7h-11a3.5 3.5 0 010-7H15"/><circle cx="18" cy="5" r="3"/></svg>,
      },
      {
        id: 12, perm: 'partners', ar: 'الجهات المتعاونة', en: 'Cooperating Entities', badgeKey: 'partners',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/></svg>,
      },
      {
        id: 3, perm: 'drivers', ar: 'إدارة السائقين', en: 'Drivers',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>,
      },
      {
        id: 4, perm: 'merchants', ar: 'المتاجر والتجار', en: 'Merchants',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
      },
    ],
  },
  {
    id: 'finance',
    ar: 'المالية والخزينة',
    en: 'Finance & Treasury',
    items: [
      {
        id: 8, perm: 'safes', ar: 'الخزائن المالية', en: 'Treasury & Safes',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>,
      },
      {
        id: 2, perm: 'wallet', ar: 'المحافظ والمدفوعات', en: 'Wallets & Payouts', badgeKey: 'payouts',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>,
      },
      {
        id: 14, perm: 'expenses', ar: 'المصاريف', en: 'Expenses',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>,
      },
      {
        id: 7, perm: 'reports', ar: 'التقارير المالية', en: 'Financial Reports',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
      },
      {
        id: 6, perm: 'pricing', ar: 'أسعار التوصيل', en: 'Pricing',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>,
      },
    ],
  },
  {
    id: 'system',
    ar: 'الإدارة والنظام',
    en: 'System & Admin',
    items: [
      {
        id: 5, perm: 'tickets', ar: 'تذاكر الدعم الفني', en: 'Support Tickets',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
      },
      {
        id: 9, perm: 'employees', ar: 'إدارة الموظفين', en: 'Employees',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87m-4-12a4 4 0 010 7.75"/></svg>,
      },
      {
        id: 11, perm: 'branches', ar: 'إدارة الفروع', en: 'Branches', superAdminOnly: true,
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/></svg>,
      },
      {
        id: 10, perm: 'logs', ar: 'سجل حركات النظام', en: 'System Logs',
        icon: <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M4 17l6-6-6-6M12 19h8"/></svg>,
      },
    ],
  },
];

export default function Sidebar({ activeTab, setActiveTab, isOpen = false, onClose }) {
  const {
    theme,
    lang,
    toggleTheme,
    toggleLang,
    currentUser,
    isSuperAdmin,
    activeBranchObj,
    activeBranchFilter,
    cooperatingPartners,
    coreTrips,
    dashboardStats,
    logout,
    updateAdminData,
    getAdminData,
  } = useApp();

  const [showSettings, setShowSettings] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: '', phone: '', password: '' });
  const isAr = lang === 'ar';

  const isItemAllowed = (item) => {
    if (item.superAdminOnly && !isSuperAdmin) return false;
    if (currentUser?.permissions?.includes('all')) return true;
    return currentUser?.permissions?.includes(item.perm);
  };

  const handleSelect = (id) => {
    setActiveTab(id);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop${isOpen ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar glass-panel${isOpen ? ' sidebar-open' : ''}`}>
        {/* ── Brand Header ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '18px',
            padding: '0 6px 16px',
            borderBottom: '1px solid var(--glass-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, justifyContent: 'center' }}>
            <img
              src={theme === 'dark' ? '/logo-white.png' : '/logo-color.png'}
              alt="Tamowil Delivery"
              style={{ height: '54px', objectFit: 'contain' }}
            />
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="pro-btn-secondary mobile-topbar"
              style={{ padding: '6px', marginBottom: 0, borderRadius: '10px' }}
              aria-label="إغلاق القائمة"
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* ── Grouped Navigation ── */}
        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto', paddingBottom: '12px' }}>
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(isItemAllowed);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.id} style={{ marginBottom: '6px' }}>
                <div className="nav-section-label">{isAr ? group.ar : group.en}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  {visibleItems.map((item) => {
                    const isActive = activeTab === item.id;
                    const badgeCount =
                      item.badgeKey === 'partners'
                        ? cooperatingPartners?.length || 0
                        : item.badgeKey === 'trips'
                        ? coreTrips?.length || 0
                        : item.badgeKey === 'payouts'
                        ? dashboardStats?.pendingPayoutsCount || 0
                        : 0;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.id)}
                        className={`nav-link${isActive ? ' active' : ''}`}
                        style={{
                          width: '100%',
                          border: 'none',
                          background: isActive ? 'var(--primary-color)' : 'transparent',
                          justifyContent: 'space-between',
                          padding: '10px 13px',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                          {item.icon}
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {isAr ? item.ar : item.en}
                          </span>
                        </span>
                        {badgeCount > 0 && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '99px',
                              background: isActive
                                ? 'rgba(255,255,255,0.22)'
                                : item.badgeKey === 'payouts'
                                ? 'rgba(239,68,68,0.18)'
                                : 'rgba(16,185,129,0.16)',
                              color: isActive ? '#fff' : item.badgeKey === 'payouts' ? '#F87171' : '#10B981',
                            }}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* ── Footer Controls ── */}
        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            {/* Language Toggle */}
            <button
              onClick={toggleLang}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 10px',
                borderRadius: '11px',
                border: '1px solid var(--glass-border)',
                background: 'rgba(128,128,128,0.07)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/>
              </svg>
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 10px',
                borderRadius: '11px',
                border: '1px solid var(--glass-border)',
                background: 'rgba(128,128,128,0.07)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              {theme === 'dark' ? (
                <svg width="14" height="14" fill="none" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                </svg>
              ) : (
                <svg width="14" height="14" fill="none" stroke="#818CF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
                </svg>
              )}
              <span>{theme === 'dark' ? (isAr ? 'نهاري' : 'Light') : (isAr ? 'ليلي' : 'Dark')}</span>
            </button>
          </div>

          {/* User Profile */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: '13px',
              background: 'var(--card-bg)',
              border: '1px solid var(--glass-border)',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
              <div
                style={{
                  flexShrink: 0,
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, var(--primary-color), #059669)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  fontWeight: 900,
                  fontSize: '13px',
                }}
              >
                {currentUser?.name?.substring(0, 2) || 'م'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentUser?.name || 'مستخدم'}
                </span>
                <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentUser?.id === 'admin'
                    ? activeBranchFilter !== 'MAIN' && activeBranchObj
                      ? `معاينة: ${activeBranchObj.name}`
                      : 'المدير العام (المركز)'
                    : currentUser?.role === 'branch_admin'
                    ? `مدير ${currentUser.branchName}`
                    : 'موظف'}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              {currentUser?.id === 'admin' && (
                <button
                  onClick={() => {
                    const currentData = getAdminData();
                    setAdminForm({ name: currentData.name, phone: currentData.phone, password: currentData.password });
                    setShowSettings(true);
                  }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '4px' }}
                  title={isAr ? 'الإعدادات' : 'Settings'}
                >
                  <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
                  </svg>
                </button>
              )}
              <button
                onClick={logout}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: '4px' }}
                title={isAr ? 'تسجيل الخروج' : 'Logout'}
              >
                <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Admin Settings Modal */}
        {showSettings && (
          <div className="modal-overlay" onClick={() => setShowSettings(false)}>
            <div className="modal-content glass-panel" style={{ width: '420px', maxWidth: '92%', padding: '26px' }} onClick={(e) => e.stopPropagation()}>
              <h2 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 900, color: 'var(--text-primary)' }}>
                {isAr ? 'إعدادات المدير العام' : 'Admin Settings'}
              </h2>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {isAr ? 'الاسم' : 'Name'}
                </label>
                <input
                  type="text"
                  className="glass-input"
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {isAr ? 'البريد الإلكتروني / اسم الدخول' : 'Login Email / Username'}
                </label>
                <input
                  type="text"
                  className="glass-input"
                  dir="ltr"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="text"
                  className="glass-input"
                  dir="ltr"
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: '20px', padding: '12px', borderRadius: '10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#EF4444', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                  {isAr ? 'تصفير ذاكرة المتصفح المؤقتة' : 'Clear Local Cache'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '8px' }}>
                  {isAr ? 'إعادة تحميل كافة البيانات الحية من قاعدة البيانات دون التأثير على حساب المدير.' : 'Clear local browser cache and reload live data.'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(isAr ? 'هل أنت متأكد من مسح الذاكرة المؤقتة للمتصفح وإعادة التحميل؟' : 'Clear browser cache and reload?')) {
                      const savedAdmin = localStorage.getItem('vanex_admin_data_prod_v1');
                      const savedUser = localStorage.getItem('vanex_current_user_prod_v1');
                      localStorage.clear();
                      if (savedAdmin) localStorage.setItem('vanex_admin_data_prod_v1', savedAdmin);
                      if (savedUser) localStorage.setItem('vanex_current_user_prod_v1', savedUser);
                      window.location.reload();
                    }
                  }}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: 'none', background: '#EF4444', color: '#fff', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {isAr ? 'تصفير الذاكرة المؤقتة وإعادة التحديث' : 'Clear Cache & Reload'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setShowSettings(false)} className="pro-btn-secondary">
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  onClick={() => {
                    if (adminForm.name.trim() && adminForm.phone.trim() && adminForm.password.trim()) {
                      updateAdminData(adminForm);
                      alert(isAr ? 'تم تعديل بيانات المدير بنجاح!' : 'Admin details updated successfully!');
                      setShowSettings(false);
                    } else {
                      alert(isAr ? 'الرجاء ملء كافة الحقول' : 'Please fill all fields');
                    }
                  }}
                  className="glass-button"
                >
                  {isAr ? 'حفظ التعديلات' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
