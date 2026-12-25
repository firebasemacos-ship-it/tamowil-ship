'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { PrintPortal, PrintHeader } from './PrintPortal';

export default function MerchantsList() {
  const {
    lang,
    merchants,
    toggleUserVerification,
    addMerchant,
    inspectMerchantRelations,
    deleteMerchant,
    shipmentsList,
    transactionLog,
    activeBranchObj,
  } = useApp();
  const isAr = lang === 'ar';

  const [selectedMerchantId, setSelectedMerchantId] = useState(null);
  const [showAddMerchant, setShowAddMerchant] = useState(false);
  const [newMerchantForm, setNewMerchantForm] = useState({ storeName: '', name: '', phone: '', email: '' });

  // Safe delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteRelations, setDeleteRelations] = useState(null);
  const [checkingRelations, setCheckingRelations] = useState(false);
  const [deletingNow, setDeletingNow] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const openDeleteModal = async (merchant) => {
    setDeleteTarget(merchant);
    setDeleteRelations(null);
    setCheckingRelations(true);
    try {
      const counts = await inspectMerchantRelations(merchant.id);
      setDeleteRelations(counts);
    } catch (err) {
      setDeleteRelations({ shipments: 0, transactions: 0, payouts: 0, tickets: 0, total: 0, error: err.message });
    } finally {
      setCheckingRelations(false);
    }
  };

  const confirmDeleteMerchant = async () => {
    if (!deleteTarget || deletingNow) return;
    setDeletingNow(true);
    try {
      const res = await deleteMerchant(deleteTarget.id);
      const name = deleteTarget.storeName;
      setDeleteTarget(null);
      setDeleteRelations(null);
      if (selectedMerchantId === deleteTarget.id) {
        setSelectedMerchantId(null);
      }
      if (res?.mode === 'archived') {
        showToast(
          'success',
          `تمت أرشفة المتجر "${name}" وإخفاؤه بأمان مع الحفاظ الكامل على سجل الشحنات والحسابات المالية التاريخية.`
        );
      } else {
        showToast('success', `تم حذف المتجر "${name}" نهائياً من النظام بنجاح.`);
      }
    } catch (err) {
      showToast('error', err.message || 'حدث خطأ أثناء حذف المتجر');
    } finally {
      setDeletingNow(false);
    }
  };

  const ToastBar = toast && (
    <div
      role="status"
      style={{
        position: 'fixed',
        top: '22px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999,
        padding: '13px 22px',
        borderRadius: '14px',
        fontWeight: 800,
        fontSize: '13px',
        color: '#fff',
        background: toast.type === 'error' ? 'rgba(239,68,68,0.96)' : 'rgba(16,185,129,0.96)',
        boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      {toast.type === 'error' ? (
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      ) : (
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
      )}
      <span>{toast.text}</span>
    </div>
  );

  const DeleteConfirmModal = deleteTarget && (
    <div className="modal-overlay" onClick={() => !deletingNow && setDeleteTarget(null)}>
      <div
        className="modal-content glass-panel"
        style={{ padding: '28px', maxWidth: '490px', width: '92%', borderRadius: '22px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              background: 'rgba(239,68,68,0.14)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#EF4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: '17px', color: 'var(--text-primary)' }}>
              {isAr ? 'تأكيد حذف متجر' : 'Confirm Delete Merchant'}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-tertiary)' }}>
              {isAr ? 'يرجى مراجعة التأثير قبل المتابعة' : 'Please review impact before proceeding'}
            </p>
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            background: 'rgba(128,128,128,0.08)',
            border: '1px solid var(--card-border)',
            marginBottom: '14px',
            fontSize: '13px',
          }}
        >
          <div><strong>{isAr ? 'اسم المتجر:' : 'Store:'}</strong> {deleteTarget.storeName}</div>
          <div style={{ marginTop: '4px', color: 'var(--text-secondary)' }}>
            <strong>{isAr ? 'المالك:' : 'Owner:'}</strong> {deleteTarget.name} • <span dir="ltr">{deleteTarget.id}</span>
          </div>
        </div>

        {checkingRelations ? (
          <div style={{ padding: '14px', fontSize: '12.5px', color: 'var(--text-secondary)', textAlign: 'center' }}>
            {isAr ? 'جاري فحص ارتباطات المتجر بالشحنات والسجلات المالية في قاعدة البيانات...' : 'Checking linked records in Supabase...'}
          </div>
        ) : deleteRelations && deleteRelations.total > 0 ? (
          <div
            style={{
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(245,158,11,0.12)',
              border: '1px solid rgba(245,158,11,0.35)',
              color: '#F59E0B',
              fontSize: '12.5px',
              lineHeight: 1.7,
              marginBottom: '18px',
            }}
          >
            <div style={{ fontWeight: 900, marginBottom: '4px' }}>
              {isAr ? 'تنبيه حماية السجلات التاريخية والمحاسبية:' : 'Historical Records Protection:'}
            </div>
            <div>
              {isAr
                ? `تم العثور على ارتباطات مسجلة لهذا المتجر: (${deleteRelations.shipments} شحنات • ${deleteRelations.transactions} حركات مالية • ${deleteRelations.payouts} طلبات سحب • ${deleteRelations.tickets} تذاكر).`
                : `Linked records found: ${deleteRelations.shipments} shipments, ${deleteRelations.transactions} transactions, ${deleteRelations.payouts} payouts, ${deleteRelations.tickets} tickets.`}
            </div>
            <div style={{ marginTop: '6px', color: 'var(--text-primary)', fontWeight: 700 }}>
              {isAr
                ? 'سيتم تنفيذ أرشفة آمنة (Soft Delete / إخفاء وإيقاف) لحفظ كافة الشحنات والقيود المالية دون حذفها أو كسر التقارير.'
                : 'A safe soft-delete/archive will be performed to preserve all historical records.'}
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(239,68,68,0.10)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#EF4444',
              fontSize: '12.5px',
              lineHeight: 1.7,
              marginBottom: '18px',
            }}
          >
            {isAr
              ? 'لا توجد شحنات أو حركات مالية مرتبطة بهذا المتجر. عند التأكيد سيتم حذفه نهائياً من قاعدة البيانات ولا يمكن التراجع عن هذا الإجراء.'
              : 'No linked shipments or financial records were found. This store will be permanently deleted.'}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            disabled={deletingNow}
            onClick={() => setDeleteTarget(null)}
            className="pro-btn-secondary"
            style={{ padding: '10px 18px' }}
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={checkingRelations || deletingNow}
            onClick={confirmDeleteMerchant}
            className="pro-btn-danger"
            style={{
              padding: '10px 20px',
              background: deleteRelations && deleteRelations.total > 0 ? '#D97706' : '#EF4444',
              borderColor: 'transparent',
              color: '#FFFFFF',
              opacity: checkingRelations || deletingNow ? 0.6 : 1,
            }}
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span>
              {deletingNow
                ? (isAr ? 'جاري التنفيذ...' : 'Processing...')
                : deleteRelations && deleteRelations.total > 0
                  ? (isAr ? 'تأكيد الأرشفة الآمنة' : 'Confirm Safe Archive')
                  : (isAr ? 'تأكيد الحذف النهائي' : 'Confirm Delete')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  const handleAddMerchantSubmit = async (e) => {
    e.preventDefault();
    if (!newMerchantForm.storeName || !newMerchantForm.phone) return;
    await addMerchant({ ...newMerchantForm, verified: true });
    setNewMerchantForm({ storeName: '', name: '', phone: '', email: '' });
    setShowAddMerchant(false);
  };

  const handleToggleVerify = (id) => {
    toggleUserVerification(id);
  };

  const handlePrint = () => {
    window.print();
  };

  if (selectedMerchantId) {
    const merchant = merchants.find(m => m.id === selectedMerchantId);
    if (!merchant) return null;

    const mShipments = shipmentsList.filter(s => s.merchantId === merchant.id);
    const mTransactions = transactionLog.filter(t => t.ref === merchant.id || t.type_ar?.includes(merchant.id));

    return (
      <div className="flex flex-col gap-6">
        {ToastBar}
        {DeleteConfirmModal}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <button onClick={() => setSelectedMerchantId(null)} className="text-xs px-3 py-1.5 rounded-lg border font-semibold cursor-pointer mb-2" style={{ background: 'rgba(128,128,128,0.08)', color: 'var(--text-secondary)' }}>
              {isAr ? '← العودة للقائمة' : '← Back to List'}
            </button>
            <h1 className="title-large">{isAr ? 'الملف الشخصي للتاجر' : 'Merchant Profile'}</h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => openDeleteModal(merchant)} className="pro-btn-danger" style={{ padding: '8px 14px', fontSize: '13px' }}>
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              <span>{isAr ? 'حذف المتجر' : 'Delete Store'}</span>
            </button>
            <button onClick={handlePrint} style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 700, background: '#6366F1', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              <span>{isAr ? 'طباعة الكشف المالي' : 'Print Financial Report'}</span>
            </button>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{isAr ? 'اسم المتجر' : 'Store Name'}</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary-color)' }}>{merchant.storeName}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{isAr ? 'المالك' : 'Owner'}</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{merchant.name}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{isAr ? 'رقم الهاتف' : 'Phone'}</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }} dir="ltr">{merchant.phone}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{isAr ? 'معرف التاجر' : 'Merchant ID'}</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-secondary)' }}>{merchant.id}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', borderTop: '1px solid var(--card-border)', paddingTop: '20px' }}>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(16,185,129,0.05)', flex: 1, minWidth: '150px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{isAr ? 'الرصيد المتاح' : 'Available Balance'}</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#10B981' }} dir="ltr">{Number(merchant.walletBalance || 0).toLocaleString()} {isAr ? 'د.ل' : 'LYD'}</div>
            </div>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(99,102,241,0.05)', flex: 1, minWidth: '150px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{isAr ? 'إجمالي الأرباح' : 'Total Earned'}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#6366F1' }} dir="ltr">{Number(merchant.totalEarned || 0).toLocaleString()} {isAr ? 'د.ل' : 'LYD'}</div>
            </div>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(239,68,68,0.05)', flex: 1, minWidth: '150px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{isAr ? 'إجمالي المسحوبات' : 'Total Withdrawn'}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#EF4444' }} dir="ltr">{Number(merchant.totalWithdrawn || 0).toLocaleString()} {isAr ? 'د.ل' : 'LYD'}</div>
            </div>
            <div style={{ padding: '16px', borderRadius: '12px', background: 'rgba(245,158,11,0.05)', flex: 1, minWidth: '150px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{isAr ? 'عدد الشحنات' : 'Total Shipments'}</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#F59E0B' }}>{mShipments.length}</div>
            </div>
          </div>
        </div>

        {/* ══════════════ PRINTABLE MERCHANT PROFILE (A4) ══════════════ */}
        <PrintPortal pageSize="A4">
          <div className="cp-print-a4">
            <PrintHeader
              subtitle="إدارة حسابات المتاجر والتجار"
              title="الملف المالي للتاجر"
              referenceLabel="معرف التاجر"
              referenceValue={merchant.id}
            />

          <div className="print-meta-info">
            <div>اسم المتجر: {merchant.storeName}</div>
            <div>معرف التاجر: {merchant.id}</div>
          </div>
          <div className="print-meta-info">
            <div>اسم المالك: {merchant.name}</div>
            <div>رقم الهاتف: <span dir="ltr">{merchant.phone}</span></div>
          </div>
          <div className="print-meta-info" style={{ borderTop: '1px solid #ccc', paddingTop: '10px' }}>
            <div>الرصيد المتاح: {Number(merchant.walletBalance || 0).toLocaleString()} د.ل</div>
            <div>إجمالي المسحوبات: {Number(merchant.totalWithdrawn || 0).toLocaleString()} د.ل</div>
          </div>

          <div style={{ marginTop: '30px', fontWeight: 'bold', marginBottom: '10px' }}>ملخص الشحنات:</div>
          <table className="print-table">
            <thead>
              <tr>
                <th>إجمالي الشحنات</th>
                <th>أرباح محققة (د.ل)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{mShipments.length}</td>
                <td dir="ltr">{Number(merchant.totalEarned || 0).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

                  <div className="print-footer-signatures">
          <div className="print-signature-box">
            <div className="print-signature-line">توقيع المستلم</div>
          </div>
          <div className="print-signature-box">
            <div className="print-signature-line">ختم الشركة</div>
          </div>
          <div className="print-signature-box">
            <div className="print-signature-line">المدير المالي</div>
          </div>
        </div>
        <div className="print-footer-note">
          شكراً لتعاملكم مع شركة تمويل للتوصيل السريع - نظام إدارة العمليات الذكي
        </div>
          </div>
        </PrintPortal>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {ToastBar}
      {DeleteConfirmModal}
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="title-large">{isAr ? 'إدارة والتحقق من حسابات التجار' : 'Verify Merchant Accounts'}</h1>
          <p className="subtitle">
            {isAr
              ? `مراجعة وإدارة حسابات المتاجر وتفعيلها ${activeBranchObj ? `(${activeBranchObj.name})` : '(النظام الرئيسي)'}.`
              : 'Review merchant signup requests and activate or deactivate their shop accounts.'}
          </p>
        </div>
        <button className="glass-button" onClick={() => setShowAddMerchant(true)}>
          + {isAr ? 'إضافة تاجر جديد' : 'Add Merchant'}
        </button>
      </div>

      {showAddMerchant && (
        <div className="modal-overlay" onClick={() => setShowAddMerchant(false)}>
          <div className="modal-content glass-panel" style={{ padding: '28px', maxWidth: '440px' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontWeight: 800, fontSize: '16px', color: 'var(--text-primary)', marginBottom: '20px' }}>
              {isAr ? 'إضافة حساب تاجر جديد' : 'Add New Merchant'}
            </h3>
            <form onSubmit={handleAddMerchantSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{isAr ? 'اسم المتجر' : 'Store Name'}</label>
                <input required type="text" className="glass-input" placeholder={isAr ? 'مثال: متجر الأناقة' : 'Store Name'} value={newMerchantForm.storeName} onChange={e => setNewMerchantForm(p => ({ ...p, storeName: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{isAr ? 'اسم المالك' : 'Owner Name'}</label>
                <input required type="text" className="glass-input" placeholder={isAr ? 'الاسم الكامل' : 'Owner Name'} value={newMerchantForm.name} onChange={e => setNewMerchantForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{isAr ? 'رقم الهاتف (لتسجيل الدخول بالتطبيق)' : 'Phone Number'}</label>
                <input required type="text" className="glass-input" placeholder="09xxxxxxxx" value={newMerchantForm.phone} onChange={e => setNewMerchantForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>{isAr ? 'البريد الإلكتروني (اختياري)' : 'Email (Optional)'}</label>
                <input type="email" className="glass-input" placeholder="store@example.com" value={newMerchantForm.email} onChange={e => setNewMerchantForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button type="button" onClick={() => setShowAddMerchant(false)} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer' }}>{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="glass-button">{isAr ? 'حفظ وتفعيل التاجر' : 'Save & Activate'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Merchants list table */}
      <div className="glass-card" style={{ padding: '0', overflowX: 'auto' }}>
        <table className="custom-table">
          <thead>
            <tr>
              <th>{isAr ? 'رمز التاجر' : 'Merchant ID'}</th>
              <th>{isAr ? 'اسم التاجر' : 'Owner Name'}</th>
              <th>{isAr ? 'اسم المتجر' : 'Store Name'}</th>
              <th>{isAr ? 'بيانات الاتصال' : 'Contact Details'}</th>
              <th>{isAr ? 'تاريخ الانضمام' : 'Join Date'}</th>
              <th>{isAr ? 'حالة الحساب' : 'Account Status'}</th>
              <th>{isAr ? 'الإجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {merchants.map(merchant => (
              <tr key={merchant.id}>
                <td className="font-bold">{merchant.id}</td>
                <td className="font-semibold" style={{ color: 'var(--text-primary)' }}>{merchant.name}</td>
                <td>
                  <span className="font-bold text-slate-500" style={{ color: 'var(--primary-color)' }}>
                    {merchant.storeName}
                  </span>
                </td>
                <td>
                  <div>{merchant.phone}</div>
                  <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{merchant.email}</div>
                </td>
                <td>{merchant.joinDate}</td>
                <td>
                  <span 
                    className="badge" 
                    style={{
                      backgroundColor: merchant.verified ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                      color: merchant.verified ? 'var(--accent-green)' : 'var(--text-secondary)'
                    }}
                  >
                    {merchant.verified 
                      ? (isAr ? 'نشط / مفعل' : 'Active / Verified') 
                      : (isAr ? 'معلق / قيد المراجعة' : 'Pending Review')}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => handleToggleVerify(merchant.id)}
                      className="text-xs px-3 py-1.5 rounded-lg border font-semibold cursor-pointer"
                      style={{
                        backgroundColor: merchant.verified ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        borderColor: merchant.verified ? 'var(--accent-red)' : 'var(--accent-green)',
                        color: merchant.verified ? 'var(--accent-red)' : 'var(--accent-green)'
                      }}
                    >
                      {merchant.verified 
                        ? (isAr ? 'إلغاء التفعيل' : 'Deactivate') 
                        : (isAr ? 'تفعيل وتأكيد' : 'Activate')}
                    </button>
                    <button
                      onClick={() => setSelectedMerchantId(merchant.id)}
                      className="text-xs px-3 py-1.5 rounded-lg border font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        borderColor: 'transparent',
                        color: '#6366F1'
                      }}
                    >
                      {isAr ? 'الملف الشخصي' : 'Profile'}
                    </button>
                    <button
                      onClick={() => openDeleteModal(merchant)}
                      className="text-xs px-3 py-1.5 rounded-lg border font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderColor: 'rgba(239, 68, 68, 0.35)',
                        color: '#EF4444',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                      title={isAr ? 'حذف المتجر' : 'Delete Store'}
                    >
                      <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                      <span>{isAr ? 'حذف متجر' : 'Delete'}</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
