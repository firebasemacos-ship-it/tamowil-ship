'use client';
import React, { useEffect } from 'react';
import { PARTNER_STATUS_META, ENTITY_TYPES } from '@/services/partnerService';

/**
 * Dedicated RTL Print Templates for Cooperating Entities:
 * - mode === 'manifest'   -> A4 Portrait (Trip Handover Manifest)
 * - mode === 'statement'  -> A4 Portrait (Account Statement / Settlement Invoice)
 * - mode === 'waybill'    -> A5 Portrait STRICTLY (Individual Shipment Waybill)
 */
export default function PartnerPrintTemplates({ printPayload }) {
  const mode = printPayload?.mode || null;
  const trackingCode = printPayload?.shipment?.trackingCode;

  useEffect(() => {
    if (mode === 'waybill' && trackingCode && typeof window !== 'undefined' && window.JsBarcode) {
      try {
        window.JsBarcode('#partner-waybill-barcode', trackingCode, {
          format: 'CODE128',
          lineColor: '#000000',
          width: 1.8,
          height: 52,
          displayValue: true,
          fontSize: 13,
          margin: 4,
        });
      } catch {}
    }
  }, [mode, trackingCode]);

  if (!printPayload || !mode) return null;

  const isA5 = mode === 'waybill';
  const fmtMoney = (v) => `${Number(v || 0).toLocaleString('ar-LY')} د.ل`;
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('ar-LY') : new Date().toLocaleDateString('ar-LY'));
  const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('ar-LY') : new Date().toLocaleString('ar-LY'));

  return (
    <div className={`printable-area hide-on-screen ${isA5 ? 'print-sheet-a5' : 'print-sheet-a4'}`} dir="rtl">
      {/* Dynamic @page rule enforcing strict A5 for individual waybill and A4 for manifests/invoices */}
      <style>{`
        @media print {
          @page {
            size: ${isA5 ? 'A5 portrait' : 'A4 portrait'} !important;
            margin: ${isA5 ? '6mm' : '12mm'} !important;
          }
        }
      `}</style>

      {/* ══════════════════════════════════════════════════════════════════
          1. TRIP MANIFEST (A4 PORTRAIT)
      ══════════════════════════════════════════════════════════════════ */}
      {mode === 'manifest' && printPayload.trip && (
        <div className="cp-print-a4">
          <div className="cp-print-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img src="/logo-color.png" alt="Tamowil Logo" style={{ height: '54px', objectFit: 'contain' }} />
              <div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: '#0D7847' }}>تمويل للتوصيل السريع</div>
                <div style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>قسم الجهات المتعاونة — سند ومونيفيست استلام رحلة</div>
              </div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '19px', fontWeight: 900, color: '#0F172A' }}>
                مونيفيست رحلة رقم #{printPayload.trip.tripNumber}
              </div>
              <div style={{ fontSize: '12px', color: '#334155', marginTop: '3px' }}>
                تاريخ الإنشاء: <strong>{fmtDateTime(printPayload.trip.createdAt)}</strong>
              </div>
              <div style={{ fontSize: '12px', color: '#334155' }}>
                حالة الرحلة: <strong>{PARTNER_STATUS_META[printPayload.trip.status]?.ar || printPayload.trip.status}</strong>
              </div>
            </div>
          </div>

          {/* Partner & Handover Details */}
          <div className="cp-print-meta-grid">
            <div className="cp-print-meta-box">
              <div className="cp-print-meta-title">بيانات الجهة المتعاونة</div>
              <div className="cp-print-meta-row"><span>الاسم:</span><strong>{printPayload.partner?.name}</strong></div>
              <div className="cp-print-meta-row"><span>نوع الجهة:</span><strong>{ENTITY_TYPES[printPayload.partner?.entityType]?.ar || 'جهة متعاونة'}</strong></div>
              <div className="cp-print-meta-row"><span>رقم الهاتف:</span><strong dir="ltr">{printPayload.partner?.phone}</strong></div>
              {printPayload.partner?.address && (
                <div className="cp-print-meta-row"><span>العنوان:</span><strong>{printPayload.partner.address}</strong></div>
              )}
            </div>

            <div className="cp-print-meta-box">
              <div className="cp-print-meta-title">بيانات استلام الرحلة</div>
              <div className="cp-print-meta-row"><span>تم استلامها عن طريق:</span><strong>{printPayload.trip.deliveredByName}</strong></div>
              <div className="cp-print-meta-row"><span>رقم هاتف المُسلّم:</span><strong dir="ltr">{printPayload.trip.deliveredByPhone}</strong></div>
              <div className="cp-print-meta-row"><span>عدد الشحنات بالرحلة:</span><strong>{(printPayload.shipments || []).length} شحنة</strong></div>
              <div className="cp-print-meta-row"><span>تاريخ الطباعة:</span><strong>{fmtDate(new Date())}</strong></div>
            </div>
          </div>

          {/* Shipments Table */}
          <table className="print-table" style={{ marginTop: '14px' }}>
            <thead>
              <tr>
                <th style={{ width: '36px', textAlign: 'center' }}>#</th>
                <th>كود الشحنة</th>
                <th>اسم المستلم</th>
                <th>رقم هاتف المستلم</th>
                <th>القيمة المالية</th>
                <th>حالة الدفع</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {(printPayload.shipments || []).map((sh, idx) => (
                <tr key={sh.id}>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700 }} dir="ltr">{sh.trackingCode}</td>
                  <td style={{ fontWeight: 700 }}>{sh.receiverName}</td>
                  <td dir="ltr">{sh.receiverPhone}</td>
                  <td style={{ fontWeight: 800 }} dir="ltr">{sh.isPrepaid ? '0 د.ل (خالصة)' : fmtMoney(sh.amount)}</td>
                  <td style={{ fontWeight: 700, color: sh.isPrepaid ? '#0D7847' : '#0F172A' }}>
                    {sh.isPrepaid ? 'خالصة (مدفوعة مسبقاً)' : 'تحصيل عند الاستلام'}
                  </td>
                  <td>{PARTNER_STATUS_META[sh.status]?.ar || sh.status}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Box */}
          {(() => {
            const list = printPayload.shipments || [];
            const prepaidCount = list.filter((s) => s.isPrepaid).length;
            const codTotal = list.filter((s) => !s.isPrepaid).reduce((sum, s) => sum + Number(s.amount || 0), 0);
            const rawTotal = list.reduce((sum, s) => sum + Number(s.amount || 0), 0);
            return (
              <div className="cp-print-summary-strip">
                <div><span>إجمالي الشحنات:</span> <strong>{list.length}</strong></div>
                <div><span>شحنات خالصة:</span> <strong>{prepaidCount}</strong></div>
                <div><span>إجمالي القيم المسجلة:</span> <strong dir="ltr">{fmtMoney(rawTotal)}</strong></div>
                <div style={{ color: '#0D7847' }}><span>المطلوب تحصيله (غير خالصة):</span> <strong dir="ltr">{fmtMoney(codTotal)}</strong></div>
              </div>
            );
          })()}

          {printPayload.trip.notes && (
            <div style={{ marginTop: '12px', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '12px' }}>
              <strong>ملاحظات الرحلة:</strong> {printPayload.trip.notes}
            </div>
          )}

          <div className="print-footer-signatures">
            <div className="print-signature-box">
              <div className="print-signature-line">توقيع المُسلّم ({printPayload.trip.deliveredByName})</div>
            </div>
            <div className="print-signature-box">
              <div className="print-signature-line">توقيع موظف الاستلام</div>
            </div>
            <div className="print-signature-box">
              <div className="print-signature-line">ختم الشركة</div>
            </div>
          </div>

          <div className="print-footer-note">
            يُعد هذا المونيفيست إثبات استلام رسمي للشحنات المذكورة أعلاه — شركة تمويل للتوصيل السريع
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          2. SETTLEMENT INVOICE / ACCOUNT STATEMENT (A4 PORTRAIT)
      ══════════════════════════════════════════════════════════════════ */}
      {mode === 'statement' && (
        <div className="cp-print-a4">
          <div className="cp-print-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img src="/logo-color.png" alt="Tamowil Logo" style={{ height: '54px', objectFit: 'contain' }} />
              <div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: '#0D7847' }}>تمويل للتوصيل السريع</div>
                <div style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                  {printPayload.settlement ? 'فاتورة وسند تسوية مالية — الجهات المتعاونة' : 'كشف حساب تفصيلي — الجهات المتعاونة'}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A' }}>
                {printPayload.settlement
                  ? `سند تسوية رقم: ${printPayload.settlement.settlementCode}`
                  : `كشف حساب: ${printPayload.partner?.name}`}
              </div>
              <div style={{ fontSize: '12px', color: '#334155', marginTop: '3px' }}>
                التاريخ: <strong>{fmtDateTime(printPayload.settlement?.settledAt || new Date())}</strong>
              </div>
              {printPayload.periodLabel && (
                <div style={{ fontSize: '12px', color: '#334155' }}>
                  النطاق: <strong>{printPayload.periodLabel}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="cp-print-meta-grid">
            <div className="cp-print-meta-box">
              <div className="cp-print-meta-title">بيانات الجهة المتعاونة</div>
              <div className="cp-print-meta-row"><span>الاسم:</span><strong>{printPayload.partner?.name}</strong></div>
              <div className="cp-print-meta-row"><span>النوع:</span><strong>{ENTITY_TYPES[printPayload.partner?.entityType]?.ar || '-'}</strong></div>
              <div className="cp-print-meta-row"><span>الهاتف:</span><strong dir="ltr">{printPayload.partner?.phone}</strong></div>
              <div className="cp-print-meta-row"><span>العنوان:</span><strong>{printPayload.partner?.address || 'غير محدد'}</strong></div>
            </div>

            {printPayload.settlement ? (
              <div className="cp-print-meta-box">
                <div className="cp-print-meta-title">ملخص سند التسوية</div>
                <div className="cp-print-meta-row"><span>شحنات مسلّمة مشمولة:</span><strong>{printPayload.settlement.deliveredCount}</strong></div>
                <div className="cp-print-meta-row"><span>شحنات متعذرة / مرتجعة:</span><strong>{printPayload.settlement.failedReturnedCount}</strong></div>
                <div className="cp-print-meta-row"><span>إجمالي المسلّم:</span><strong dir="ltr">{fmtMoney(printPayload.settlement.grossDeliveredAmount)}</strong></div>
                <div className="cp-print-meta-row"><span>العُهد والخصومات:</span><strong dir="ltr">{fmtMoney(printPayload.settlement.custodyDeductions)}</strong></div>
                <div className="cp-print-meta-row" style={{ fontSize: '14px', color: '#0D7847' }}>
                  <span>صافي المبلغ المدفوع من الخزينة:</span>
                  <strong dir="ltr">{fmtMoney(printPayload.settlement.netPayableAmount)}</strong>
                </div>
              </div>
            ) : (
              <div className="cp-print-meta-box">
                <div className="cp-print-meta-title">الملخص المالي للحساب</div>
                <div className="cp-print-meta-row"><span>إجمالي المستحقات للجهة (غير مسوّاة):</span><strong dir="ltr">{fmtMoney(printPayload.financials?.totalDueToPartner)}</strong></div>
                <div className="cp-print-meta-row"><span>ما عليها (عُهد / خصومات):</span><strong dir="ltr">{fmtMoney(printPayload.financials?.owedByPartner)}</strong></div>
                <div className="cp-print-meta-row" style={{ color: '#0D7847' }}><span>صافي الرصيد الحالي:</span><strong dir="ltr">{fmtMoney(printPayload.financials?.netBalance)}</strong></div>
                <div className="cp-print-meta-row"><span>إجمالي التسويات المدفوعة سابقاً:</span><strong dir="ltr">{fmtMoney(printPayload.financials?.totalSettledPaid)}</strong></div>
              </div>
            )}
          </div>

          {/* Itemized Shipments Table */}
          <div style={{ marginTop: '16px', fontWeight: 800, fontSize: '13px', color: '#0F172A' }}>
            {printPayload.settlement ? 'تفاصيل الشحنات المشمولة في التسوية:' : 'كشف الشحنات:'}
          </div>
          <table className="print-table" style={{ marginTop: '6px' }}>
            <thead>
              <tr>
                <th style={{ width: '34px', textAlign: 'center' }}>#</th>
                <th>كود الشحنة</th>
                <th>المستلم</th>
                <th>الهاتف</th>
                <th>القيمة</th>
                <th>الدفع</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {(printPayload.settlement ? printPayload.settlement.items : printPayload.shipments || []).map((item, idx) => {
                const st = item.statusAtSettlement || item.status;
                return (
                  <tr key={item.id || item.shipmentId || idx}>
                    <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                    <td style={{ fontFamily: 'monospace' }} dir="ltr">{item.trackingCode}</td>
                    <td>{item.receiverName || '-'}</td>
                    <td dir="ltr">{item.receiverPhone || '-'}</td>
                    <td style={{ fontWeight: 800 }} dir="ltr">{item.isPrepaid ? '0 د.ل (خالصة)' : fmtMoney(item.amount)}</td>
                    <td>{item.isPrepaid ? 'خالصة' : 'تحصيل'}</td>
                    <td>{PARTNER_STATUS_META[st]?.ar || st}</td>
                  </tr>
                );
              })}
              {((printPayload.settlement ? printPayload.settlement.items : printPayload.shipments || []).length === 0) && (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '16px' }}>لا توجد شحنات ضمن هذا النطاق</td></tr>
              )}
            </tbody>
          </table>

          {/* Custodies & Deductions if any */}
          {((printPayload.settlement ? printPayload.settlement.custodyItems : printPayload.custodies) || []).length > 0 && (
            <>
              <div style={{ marginTop: '16px', fontWeight: 800, fontSize: '13px', color: '#0F172A' }}>
                العُهد والسلف والخصومات المالية:
              </div>
              <table className="print-table" style={{ marginTop: '6px' }}>
                <thead>
                  <tr>
                    <th>النوع</th>
                    <th>البيان</th>
                    <th>المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {(printPayload.settlement ? printPayload.settlement.custodyItems : printPayload.custodies).map((c, idx) => (
                    <tr key={c.id || idx}>
                      <td>{c.type === 'advance' ? 'سلفة نقدية' : c.type === 'deduction' ? 'خصم / مطلوب على الجهة' : 'مستحق إضافي للجهة'}</td>
                      <td>{c.description || '-'}</td>
                      <td style={{ fontWeight: 800 }} dir="ltr">{fmtMoney(c.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {printPayload.settlement && (
            <div style={{
              marginTop: '18px', padding: '14px 18px', borderRadius: '8px',
              background: '#f0fdf4', border: '2px solid #0D7847',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '15px', fontWeight: 900
            }}>
              <span>صافي المبلغ المسلّم للجهة المتعاونة (خروج من الخزينة الرئيسية):</span>
              <span style={{ color: '#0D7847', fontSize: '18px' }} dir="ltr">{fmtMoney(printPayload.settlement.netPayableAmount)}</span>
            </div>
          )}

          <div className="print-footer-signatures">
            <div className="print-signature-box">
              <div className="print-signature-line">توقيع الجهة المتعاونة</div>
            </div>
            <div className="print-signature-box">
              <div className="print-signature-line">المحاسب / الخزينة الرئيسية</div>
            </div>
            <div className="print-signature-box">
              <div className="print-signature-line">ختم الإدارة</div>
            </div>
          </div>

          <div className="print-footer-note">
            تم إصدار هذا الكشف إلكترونياً من منظومة تمويل لإدارة الشحن والجهات المتعاونة — مقاس A4
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          3. INDIVIDUAL SHIPMENT WAYBILL (A5 PORTRAIT STRICTLY)
      ══════════════════════════════════════════════════════════════════ */}
      {mode === 'waybill' && printPayload.shipment && (
        <div className="cp-waybill-a5">
          <div className="cp-wb5-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src="/logo-color.png" alt="Logo" style={{ height: '38px', objectFit: 'contain' }} />
              <div>
                <div style={{ fontSize: '16px', fontWeight: 900, color: '#0D7847', lineHeight: 1.15 }}>تمويل للتوصيل السريع</div>
                <div style={{ fontSize: '10px', color: '#475569', fontWeight: 700 }}>بوليصة شحنة — الجهات المتعاونة</div>
              </div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '13px', fontWeight: 900, fontFamily: 'monospace' }} dir="ltr">
                {printPayload.shipment.trackingCode}
              </div>
              <div style={{ fontSize: '10px', color: '#334155' }}>
                رحلة رقم: <strong>#{printPayload.trip?.tripNumber || '-'}</strong> • {fmtDate(printPayload.shipment.createdAt)}
              </div>
            </div>
          </div>

          {/* Partner + Receiver Grid */}
          <div className="cp-wb5-box">
            <div className="cp-wb5-box-title">بيانات الجهة المرسلة (المتعاونة)</div>
            <div className="cp-wb5-box-body">
              <div className="cp-wb5-row"><span>الجهة المتعاونة:</span><strong>{printPayload.partner?.name}</strong></div>
              <div className="cp-wb5-row"><span>هاتف الجهة:</span><strong dir="ltr">{printPayload.partner?.phone}</strong></div>
              {printPayload.trip?.deliveredByName && (
                <div className="cp-wb5-row"><span>المُسلّم:</span><strong>{printPayload.trip.deliveredByName}</strong></div>
              )}
            </div>
          </div>

          <div className="cp-wb5-box">
            <div className="cp-wb5-box-title">بيانات المستلم</div>
            <div className="cp-wb5-box-body">
              <div className="cp-wb5-row"><span>اسم المستلم:</span><strong style={{ fontSize: '14px' }}>{printPayload.shipment.receiverName}</strong></div>
              <div className="cp-wb5-row"><span>رقم الهاتف:</span><strong style={{ fontSize: '14px' }} dir="ltr">{printPayload.shipment.receiverPhone}</strong></div>
              <div className="cp-wb5-row"><span>الحالة الحالية:</span><strong>{PARTNER_STATUS_META[printPayload.shipment.status]?.ar || printPayload.shipment.status}</strong></div>
              {printPayload.shipment.notes && (
                <div className="cp-wb5-row"><span>ملاحظات:</span><strong>{printPayload.shipment.notes}</strong></div>
              )}
            </div>
          </div>

          {/* Payment / COD Box */}
          <div className={`cp-wb5-cod ${printPayload.shipment.isPrepaid ? 'prepaid' : ''}`}>
            {printPayload.shipment.isPrepaid ? (
              <>
                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>حالة الدفع</div>
                <div style={{ fontSize: '20px', fontWeight: 900, marginTop: '2px' }}>خالصة — مدفوعة مسبقاً (0 د.ل)</div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '11px', fontWeight: 700 }}>المبلغ المطلوب تحصيله من المستلم</div>
                <div style={{ fontSize: '22px', fontWeight: 900, marginTop: '2px' }} dir="ltr">
                  {fmtMoney(printPayload.shipment.amount)}
                </div>
              </>
            )}
          </div>

          {/* Barcode */}
          <div style={{ textAlign: 'center', marginTop: '10px', padding: '6px 0' }}>
            <svg id="partner-waybill-barcode" style={{ maxWidth: '100%' }} />
          </div>

          {/* Compact Signatures */}
          <div className="cp-wb5-footer">
            <div>توقيع المستلم: ______________</div>
            <div>التاريخ: ____ / ____ / ______</div>
          </div>
        </div>
      )}
    </div>
  );
}
