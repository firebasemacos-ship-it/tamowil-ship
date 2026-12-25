'use client';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

let activePortalCount = 0;

/**
 * PrintPortal mounts printable content directly under document.body via React Portal.
 * This completely eliminates clipping, scroll-offset, backdrop-filter containing-block,
 * and overflow:hidden bugs that cause missing headers/tables during window.print().
 */
export function PrintPortal({ children, pageSize = 'A4', className = '' }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    activePortalCount += 1;
    document.body.classList.add('has-print-portal');
    return () => {
      activePortalCount = Math.max(0, activePortalCount - 1);
      if (activePortalCount === 0) {
        document.body.classList.remove('has-print-portal');
      }
    };
  }, []);

  if (!mounted || typeof document === 'undefined') return null;

  const isA5 = pageSize === 'A5';

  return createPortal(
    <div
      className={`print-portal-root printable-area hide-on-screen ${isA5 ? 'print-sheet-a5' : 'print-sheet-a4'} ${className}`}
      dir="rtl"
      data-page-size={isA5 ? 'A5' : 'A4'}
    >
      <style>{`
        @media print {
          @page {
            size: ${isA5 ? 'A5 portrait' : 'A4 portrait'} !important;
            margin: ${isA5 ? '8mm' : '16mm 14mm 16mm 14mm'} !important;
          }
        }
      `}</style>
      {children}
    </div>,
    document.body
  );
}

/**
 * Unified official RTL Print Header shared across all dashboard print documents.
 * Includes: Crisp Logo, Official Company Name, Document Title, Reference/#, and Date/Time.
 */
export function PrintHeader({
  title,
  subtitle,
  referenceLabel,
  referenceValue,
  dateTime,
  extraMeta,
  compact = false,
}) {
  const displayDate =
    dateTime ||
    new Date().toLocaleString('ar-LY', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div
      className={compact ? 'cp-wb5-header' : 'cp-print-header print-unified-header'}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: compact ? '2px solid #0F172A' : '2.5px solid #0D7847',
        paddingBottom: compact ? '8px' : '12px',
        marginBottom: compact ? '10px' : '16px',
        background: '#FFFFFF',
        gap: compact ? '8px' : '16px',
        pageBreakInside: 'avoid',
        breakInside: 'avoid',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: compact ? '10px' : '14px' }}>
        <img
          src="/logo-color.png"
          alt="شعار تمويل للتوصيل السريع"
          style={{
            height: compact ? '38px' : '54px',
            width: 'auto',
            objectFit: 'contain',
            background: '#FFFFFF',
            flexShrink: 0,
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div
            style={{
              fontSize: compact ? '15px' : '20px',
              fontWeight: 900,
              color: '#0D7847',
              lineHeight: 1.2,
            }}
          >
            تمويل للتوصيل السريع
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: compact ? '10px' : '12.5px',
                color: '#334155',
                fontWeight: 700,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div style={{ textAlign: 'left', flexShrink: 0 }}>
        {title && (
          <div
            style={{
              fontSize: compact ? '13px' : '18px',
              fontWeight: 900,
              color: '#0F172A',
              lineHeight: 1.25,
            }}
          >
            {title}
          </div>
        )}
        {referenceValue && (
          <div style={{ fontSize: compact ? '10.5px' : '12px', color: '#0F172A', marginTop: '2px' }}>
            {referenceLabel ? `${referenceLabel}: ` : ''}
            <strong dir="ltr" style={{ fontFamily: 'monospace' }}>
              {referenceValue}
            </strong>
          </div>
        )}
        <div style={{ fontSize: compact ? '10px' : '11.5px', color: '#334155', marginTop: '2px' }}>
          التاريخ والوقت: <strong>{displayDate}</strong>
        </div>
        {extraMeta && (
          <div style={{ fontSize: compact ? '10px' : '11.5px', color: '#334155', marginTop: '2px' }}>
            {extraMeta}
          </div>
        )}
      </div>
    </div>
  );
}

export default PrintPortal;
