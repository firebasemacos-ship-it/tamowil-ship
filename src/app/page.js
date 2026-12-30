'use client';
import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import Login from '@/components/Login';
import EmployeesManager from '@/components/EmployeesManager';
import Sidebar from '@/components/Sidebar';
import Overview from '@/components/Overview';
import ShipmentsTable from '@/components/ShipmentsTable';
import MerchantsList from '@/components/MerchantsList';
import TicketsList from '@/components/TicketsList';
import WalletManager from '@/components/WalletManager';
import DriversManager from '@/components/DriversManager';
import PricingManager from '@/components/PricingManager';
import ReportsView from '@/components/ReportsView';
import SafesManager from '@/components/SafesManager';
import SystemLogView from '@/components/SystemLogView';
import BranchesManager from '@/components/BranchesManager';
import CooperatingEntities from '@/components/CooperatingEntities';
import TripsManager from '@/components/TripsManager';
import ExpensesManager from '@/components/ExpensesManager';
import GlobalDateFilter from '@/components/GlobalDateFilter';

const TAB_TITLES = {
  0: { ar: 'لوحة التحكم الرئيسية', en: 'Dashboard Overview' },
  1: { ar: 'إدارة الشحنات', en: 'Shipments' },
  2: { ar: 'المحافظ والمدفوعات', en: 'Wallets & Payouts' },
  3: { ar: 'إدارة السائقين', en: 'Drivers Management' },
  4: { ar: 'المتاجر والتجار', en: 'Merchants' },
  5: { ar: 'تذاكر الدعم الفني', en: 'Support Tickets' },
  6: { ar: 'أسعار التوصيل', en: 'Delivery Pricing' },
  7: { ar: 'التقارير المالية', en: 'Financial Reports' },
  8: { ar: 'الخزائن المالية', en: 'Treasury & Safes' },
  9: { ar: 'إدارة الموظفين', en: 'Employees' },
  10: { ar: 'سجل حركات النظام', en: 'System Logs' },
  11: { ar: 'إدارة الفروع', en: 'Branches Management' },
  12: { ar: 'الجهات المتعاونة', en: 'Cooperating Entities' },
  13: { ar: 'الرحلات', en: 'Trips' },
  14: { ar: 'المصاريف', en: 'Expenses' },
};

export default function AdminPage() {
  const {
    lang,
    safes,
    currentUser,
    isSuperAdmin,
    activeBranchFilter,
    setActiveBranchFilter,
    activeBranchObj,
    loading,
  } = useApp();

  const [activeTab, setActiveTab] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAr = lang === 'ar';

  useEffect(() => {
    const saved = localStorage.getItem('admin_active_tab');
    if (saved !== null) {
      const parsed = parseInt(saved, 10);
      if (!Number.isNaN(parsed)) setActiveTab(parsed);
    }
  }, []);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    localStorage.setItem('admin_active_tab', String(tabId));
  };

  // Set default active tab based on permissions if default (0) is not allowed
  useEffect(() => {
    if (currentUser && currentUser.permissions && !currentUser.permissions.includes('all')) {
      const allowedViews = [
        { id: 0, perm: 'overview' },
        { id: 1, perm: 'shipments' },
        { id: 13, perm: 'trips' },
        { id: 12, perm: 'partners' },
        { id: 2, perm: 'wallet' },
        { id: 3, perm: 'drivers' },
        { id: 4, perm: 'merchants' },
        { id: 5, perm: 'tickets' },
        { id: 6, perm: 'pricing' },
        { id: 7, perm: 'reports' },
        { id: 8, perm: 'safes' },
        { id: 14, perm: 'expenses' },
        { id: 9, perm: 'employees' },
        { id: 10, perm: 'logs' },
      ];
      if (!currentUser.permissions.includes('overview')) {
        const firstAllowed = allowedViews.find((v) => currentUser.permissions.includes(v.perm));
        if (firstAllowed && activeTab === 0 && !localStorage.getItem('admin_active_tab')) {
          handleTabChange(firstAllowed.id);
        }
      }
    }
  }, [currentUser, activeTab]);

  if (loading) {
    return (
      <div className="flex flex-col h-screen items-center justify-center" style={{ backgroundColor: 'var(--bg-color)' }}>
        <div className="relative flex items-center justify-center mb-6">
          <div className="w-16 h-16 border-4 border-slate-200 dark:border-slate-800 border-t-[var(--primary-color)] rounded-full animate-spin" style={{ borderTopColor: 'var(--primary-color)' }} />
          <div className="absolute">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary-color)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
        </div>
        <div className="font-bold tracking-wide animate-pulse" style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
          جاري تحميل المنظومة...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login />;
  }

  const mainSafe =
    (safes || []).find((s) => s.id === 'SAFE-001' || (s.isMainSafe && !s.isCustodySafe)) ||
    (safes || []).find((s) => !s.isCustodySafe);

  const views = {
    0: <Overview onNavigate={handleTabChange} />,
    1: <ShipmentsTable onNavigate={handleTabChange} />,
    2: <WalletManager />,
    3: <DriversManager />,
    4: <MerchantsList />,
    5: <TicketsList />,
    6: <PricingManager />,
    7: <ReportsView />,
    8: <SafesManager />,
    9: <EmployeesManager />,
    10: <SystemLogView />,
    11: <BranchesManager />,
    12: <CooperatingEntities />,
    13: <TripsManager onNavigate={handleTabChange} />,
    14: <ExpensesManager />,
  };

  const activeTitle = TAB_TITLES[activeTab] || TAB_TITLES[0];

  return (
    <div className="dashboard-layout" style={{ flexDirection: 'row' }}>
      <main className="main-content">
        {/* Responsive Mobile Topbar */}
        <div className="mobile-topbar glass-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setSidebarOpen(true)}
              className="pro-btn-secondary"
              style={{ padding: '8px 10px' }}
              aria-label="فتح القائمة الجانبية"
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <strong style={{ fontSize: '14.5px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {isAr ? activeTitle.ar : activeTitle.en}
            </strong>
          </div>
          {mainSafe && (
            <button
              onClick={() => handleTabChange(8)}
              style={{
                padding: '6px 12px',
                borderRadius: '10px',
                border: '1px solid rgba(16,185,129,0.3)',
                background: 'rgba(16,185,129,0.12)',
                color: '#10B981',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
              dir="ltr"
            >
              {Number(mainSafe.balance || 0).toLocaleString('ar-LY')} د.ل
            </button>
          )}
        </div>

        {/* Active Branch Preview Banner (Super Admin) */}
        {isSuperAdmin && activeBranchFilter !== 'MAIN' && activeBranchObj && (
          <div
            style={{
              marginBottom: '16px',
              padding: '12px 20px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(16,185,129,0.12))',
              border: '1px solid rgba(99,102,241,0.4)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>
              </svg>
              <span>أنت تتصفح الآن البيانات المعزولة الخاصة بـ: <span style={{ color: '#10B981' }}>{activeBranchObj.name}</span></span>
            </div>
            <button
              onClick={() => setActiveBranchFilter('MAIN')}
              style={{
                padding: '7px 16px',
                borderRadius: '10px',
                border: 'none',
                background: '#F59E0B',
                color: '#fff',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>
              </svg>
              العودة لنظامك الرئيسي المستقل (المركز)
            </button>
          </div>
        )}

        {/* Branch Admin Scope Banner */}
        {currentUser?.role === 'branch_admin' && (
          <div
            style={{
              marginBottom: '16px',
              padding: '10px 18px',
              borderRadius: '14px',
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.25)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#10B981', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>
              </svg>
              نظام الفرع المستقل: {currentUser.branchName} ({currentUser.city})
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
              بيئة عمل وتسويات وخزائن خاصة بالفرع
            </span>
          </div>
        )}

        {/* Show Global Date Filter on analytics/core modules (hide on standalone Cooperating Entities & Trips) */}
        {activeTab !== 12 && activeTab !== 13 && <GlobalDateFilter />}
        {views[activeTab] ?? <Overview onNavigate={handleTabChange} />}
      </main>

      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
    </div>
  );
}
