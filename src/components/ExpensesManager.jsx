'use client';
import React, { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { PrintPortal, PrintHeader } from './PrintPortal';

const Svg = ({ children, size = 16, ...p }) => (
  <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" style={{ flexShrink: 0 }} {...p}>
    {children}
  </svg>
);

const Icon = {
  receipt: <Svg size={20}><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z" /><path d="M14 8H8" /><path d="M16 12H8" /><path d="M13 16H8" /></Svg>,
  plus: <Svg size={15}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Svg>,
  trash: <Svg size={14}><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Svg>,
  print: <Svg size={15}><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></Svg>,
  search: <Svg size={15}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></Svg>,
  x: <Svg size={15}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></Svg>,
  check: <Svg size={15}><polyline points="20 6 9 17 4 12" /></Svg>,
};

const EXPENSE_CATEGORIES = [
  'مصاريف الرحلة',
  'أجرة نقل رحلات فروع',
  'وقود وصيانة',
  'إيجار ومرافق',
  'رواتب وأجور',
  'تغليف ومستلزمات',
  'مصاريف تشغيلية أخرى',
];

export default function ExpensesManager() {
  const {
    lang,
    expenses,
    safes,
    coreTrips,
    dashboardStats,
    effectiveBranchId,
    activeBranchObj,
    addExpense,
    deleteExpense,
  } = useApp();

  const isAr = lang === 'ar';
  const fmt = (v) => `${Number(v || 0).toLocaleString('ar-LY')} ${isAr ? 'د.ل' : 'LYD'}`;
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('ar-LY') : '—');

  const defaultSafeId = useMemo(() => {
    const main = (safes || []).find(s => s.isMainSafe && !s.isCustodySafe) || (safes || []).find(s => !s.isCustodySafe) || safes?.[0];
    return main?.id || 'SAFE-001';
  }, [safes]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    category: EXPENSE_CATEGORIES[0],
    amount: '',
    description: '',
    safeId: '',
    deductFromSafe: true,
    tripId: '',
    date: new Date().toISOString().split('T')[0],
  });

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (expenses || []).filter((e) => {
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(e.id || '').toLowerCase().includes(q) ||
        String(e.category || '').toLowerCase().includes(q) ||
        String(e.description || '').toLowerCase().includes(q)
      );
    });
  }, [expenses, searchQuery, categoryFilter]);

  const totalExpenses = useMemo(
    () => (expenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses]
  );

  const tripTransportTotal = useMemo(
    () => (expenses || [])
      .filter((e) => e.category === 'مصاريف الرحلة' || e.category === 'أجرة نقل رحلات فروع')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses]
  );

  const netProfitAfterExpenses = Number(dashboardStats?.netCompanyProfits || 0) - totalExpenses;

  const getSafeName = (sId) => {
    if (!sId) return isAr ? 'غير مخصوم من خزينة' : 'Not deducted';
    return (safes || []).find((s) => s.id === sId)?.name || sId;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount || 0);
    if (amt <= 0) {
      showToast('error', isAr ? 'يرجى إدخال مبلغ صحيح' : 'Enter a valid amount');
      return;
    }
    setBusy(true);
    try {
      await addExpense({
        branchId: effectiveBranchId || 'MAIN',
        category: form.category,
        description: form.description.trim(),
        amount: amt,
        safeId: form.safeId || defaultSafeId,
        deductFromSafe: form.deductFromSafe,
        tripId: form.tripId || '',
        date: form.date,
      });
      setForm({
        category: EXPENSE_CATEGORIES[0],
        amount: '',
        description: '',
        safeId: defaultSafeId,
        deductFromSafe: true,
        tripId: '',
        date: new Date().toISOString().split('T')[0],
      });
      setShowAdd(false);
      showToast('success', isAr ? 'تم تسجيل المصروف بنجاح' : 'Expense recorded');
    } catch (err) {
      showToast('error', err?.message || 'تعذر تسجيل المصروف');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (exp) => {
    if (!confirm(isAr ? `هل تريد حذف المصروف (${exp.id}) بقيمة ${exp.amount} د.ل؟${exp.deductFromSafe ? ' سيتم إعادة المبلغ للخزينة.' : ''}` : `Delete expense ${exp.id}?`)) {
      return;
    }
    try {
      await deleteExpense(exp.id);
      showToast('success', isAr ? 'تم حذف المصروف' : 'Expense deleted');
    } catch (err) {
      showToast('error', err?.message || 'تعذر حذف المصروف');
    }
  };

  const branchTitle = effectiveBranchId && effectiveBranchId !== 'MAIN'
    ? ` — ${activeBranchObj?.name || effectiveBranchId}`
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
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
            borderRadius: '12px',
            fontWeight: 800,
            fontSize: '13px',
            color: '#fff',
            background: toast.type === 'error' ? '#EF4444' : '#10B981',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {toast.type === 'error' ? Icon.x : Icon.check}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="title-large" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {Icon.receipt}
            <span>{isAr ? `إدارة المصاريف والمصروفات${branchTitle}` : `Expenses${branchTitle}`}</span>
          </h1>
          <p className="subtitle">
            {isAr
              ? 'تسجيل المصاريف التشغيلية وأجور نقل رحلات الفروع المجمّعة مع خيار الخصم المباشر من الخزينة وحساب صافي الربح.'
              : 'Track operational expenses and bulk trip transport fees with optional safe deduction.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="pro-btn-secondary" onClick={() => window.print()}>
            {Icon.print}
            <span>{isAr ? 'طباعة كشف المصاريف (A4)' : 'Print Report'}</span>
          </button>
          <button
            type="button"
            className="glass-button"
            onClick={() => {
              setForm(p => ({ ...p, safeId: defaultSafeId }));
              setShowAdd(true);
            }}
          >
            {Icon.plus}
            <span>{isAr ? 'إضافة مصروف جديد' : 'Add Expense'}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-tertiary)' }}>
            {isAr ? 'إجمالي المصاريف' : 'Total Expenses'}
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#EF4444', marginTop: '6px' }} dir="ltr">
            {fmt(totalExpenses)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {(expenses || []).length} {isAr ? 'حركة مسجّلة' : 'records'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-tertiary)' }}>
            {isAr ? 'مصاريف الرحلات' : 'Trip Expenses'}
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#F59E0B', marginTop: '6px' }} dir="ltr">
            {fmt(tripTransportTotal)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {isAr ? 'مصاريف النقل المجمّع (الشكارة)' : 'Bulk sack transport costs'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-tertiary)' }}>
            {isAr ? 'إجمالي مكاسب التوصيل' : 'Gross Delivery Profit'}
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#3B82F6', marginTop: '6px' }} dir="ltr">
            {fmt(dashboardStats?.netCompanyProfits || 0)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {isAr ? 'شامل كامل رسوم رحلات الفروع' : 'Incl. full branch trip fees'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px', borderColor: netProfitAfterExpenses >= 0 ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-tertiary)' }}>
            {isAr ? 'صافي الربح بعد المصاريف' : 'Net Profit After Expenses'}
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: netProfitAfterExpenses >= 0 ? '#10B981' : '#EF4444', marginTop: '6px' }} dir="ltr">
            {fmt(netProfitAfterExpenses)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {isAr ? 'المكاسب − المصاريف' : 'Revenue minus expenses'}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: '14px 18px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '360px' }}>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingRight: '36px' }}
            placeholder={isAr ? 'ابحث بالمرجع، التصنيف، أو البيان...' : 'Search expenses...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span style={{ position: 'absolute', right: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
            {Icon.search}
          </span>
        </div>

        <select
          className="glass-input"
          style={{ width: 'auto', minWidth: '200px' }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="ALL">{isAr ? 'كافة التصنيفات' : 'All Categories'}</option>
          {EXPENSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="سجل المصاريف">
          <table className="custom-table">
            <thead>
              <tr>
                <th>{isAr ? 'المرجع' : 'Ref'}</th>
                <th>{isAr ? 'التصنيف' : 'Category'}</th>
                <th>{isAr ? 'البيان / الوصف' : 'Description'}</th>
                <th>{isAr ? 'الخزينة' : 'Safe'}</th>
                <th>{isAr ? 'المبلغ' : 'Amount'}</th>
                <th>{isAr ? 'التاريخ' : 'Date'}</th>
                <th>{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((exp) => (
                <tr key={exp.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--primary-color)' }} dir="ltr">{exp.id}</td>
                  <td>
                    <span style={{ fontSize: '11.5px', fontWeight: 800, padding: '3px 9px', borderRadius: '7px', background: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.28)' }}>
                      {exp.category}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{exp.description || '—'}</td>
                  <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{getSafeName(exp.safeId)}</td>
                  <td style={{ fontWeight: 900, color: '#EF4444' }} dir="ltr">{fmt(exp.amount)}</td>
                  <td style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{fmtDate(exp.date)}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDelete(exp)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(239,68,68,0.3)',
                        background: 'rgba(239,68,68,0.1)',
                        color: '#EF4444',
                        fontWeight: 700,
                        fontSize: '11px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {Icon.trash} {isAr ? 'حذف' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-tertiary)' }}>
                    {isAr ? 'لا توجد مصاريف مسجّلة حتى الآن.' : 'No expenses recorded yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-content glass-panel" style={{ padding: '26px', maxWidth: '480px', width: '94%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 18px', fontSize: '17px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {isAr ? 'تسجيل مصروف جديد' : 'Record New Expense'}
            </h3>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                  {isAr ? 'تصنيف المصروف *' : 'Category *'}
                </label>
                <select
                  className="glass-input"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    {isAr ? 'المبلغ (د.ل) *' : 'Amount (LYD) *'}
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="any"
                    className="glass-input"
                    placeholder="30"
                    value={form.amount}
                    onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    {isAr ? 'التاريخ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    className="glass-input"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                  {isAr ? 'البيان / الوصف *' : 'Description *'}
                </label>
                <input
                  required
                  type="text"
                  className="glass-input"
                  placeholder={isAr ? 'مثال: أجرة مندوب نقل شكارة رحلة فرع طبرق 2' : 'e.g. Bulk trip transport fee'}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              {(coreTrips || []).length > 0 && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    {isAr ? 'ربط برحلة (اختياري)' : 'Link to Trip (optional)'}
                  </label>
                  <select
                    className="glass-input"
                    value={form.tripId}
                    onChange={(e) => setForm((p) => ({ ...p, tripId: e.target.value }))}
                  >
                    <option value="">{isAr ? '— بدون ربط برحلة —' : '— None —'}</option>
                    {(coreTrips || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {`رحلة #${t.tripNumber} — ${t.assigneeName}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 700, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.deductFromSafe}
                  onChange={(e) => setForm((p) => ({ ...p, deductFromSafe: e.target.checked }))}
                />
                {isAr ? 'خصم المبلغ مباشرة من الخزينة' : 'Deduct directly from safe'}
              </label>

              {form.deductFromSafe && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-secondary)' }}>
                    {isAr ? 'اختر الخزينة' : 'Select Safe'}
                  </label>
                  <select
                    className="glass-input"
                    value={form.safeId || defaultSafeId}
                    onChange={(e) => setForm((p) => ({ ...p, safeId: e.target.value }))}
                  >
                    {(safes || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({Number(s.balance || 0).toLocaleString('ar-LY')} د.ل)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  style={{ padding: '9px 18px', borderRadius: '10px', border: '1px solid var(--card-border)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 700, cursor: 'pointer' }}
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" disabled={busy} className="glass-button">
                  {busy ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ المصروف' : 'Save Expense')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* A4 RTL Printable Expenses Report */}
      <PrintPortal pageSize="A4">
        <div className="cp-print-a4" style={{ color: '#0F172A', background: '#FFFFFF' }}>
          <PrintHeader
            subtitle={`تقرير المصاريف والمصروفات التشغيلية${branchTitle}`}
            title="كشف المصاريف"
            referenceLabel="رقم الكشف"
            referenceValue={`EXP-RPT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}`}
          />

          <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>#</th>
                <th>المرجع</th>
                <th>التصنيف</th>
                <th>البيان</th>
                <th>التاريخ</th>
                <th>المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((exp, idx) => (
                <tr key={exp.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td style={{ fontFamily: 'monospace' }} dir="ltr">{exp.id}</td>
                  <td>{exp.category}</td>
                  <td>{exp.description || '—'}</td>
                  <td>{fmtDate(exp.date)}</td>
                  <td style={{ fontWeight: 800 }} dir="ltr">{fmt(exp.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cp-print-summary-strip">
            <div><span>عدد المصاريف:</span> <strong>{filteredExpenses.length}</strong></div>
            <div><span>إجمالي المصاريف:</span> <strong dir="ltr">{fmt(filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0))}</strong></div>
            <div style={{ color: '#0D7847' }}><span>صافي الربح بعد المصاريف:</span> <strong dir="ltr">{fmt(netProfitAfterExpenses)}</strong></div>
          </div>

          <div className="print-footer-note">
            كشف المصاريف الرسمي — شركة تمويل للتوصيل السريع — مقاس A4
          </div>
        </div>
      </PrintPortal>
    </div>
  );
}
