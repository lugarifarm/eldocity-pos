// FILE: src/components/invoices/print-styles.tsx
// PRINT STYLES FOR PROFESSIONAL INVOICE PRINTING

'use client'

export function PrintStyles() {
  return (
    <style jsx global>{`
      @media print {
        /* Hide everything except invoice content */
        body * {
          visibility: hidden;
        }
        
        .invoice-content,
        .invoice-content * {
          visibility: visible;
        }
        
        .invoice-content {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
        }
        
        /* Hide navigation, headers, buttons */
        header,
        nav,
        .no-print,
        button,
        .bg-gray-50,
        .border-b,
        .shadow-sm {
          display: none !important;
        }
        
        /* Optimize print layout */
        .invoice-template {
          max-width: none !important;
          padding: 0 !important;
          margin: 0 !important;
          box-shadow: none !important;
          border: none !important;
        }
        
        /* Ensure proper page breaks */
        .page-break {
          page-break-before: always;
        }
        
        .avoid-break {
          page-break-inside: avoid;
        }
        
        /* Print-specific styling */
        h1, h2, h3 {
          color: #000 !important;
        }
        
        .text-green-600 {
          color: #059669 !important;
        }
        
        .bg-green-600 {
          background-color: #059669 !important;
          color: white !important;
        }
        
        /* Table styling for print */
        table {
          border-collapse: collapse !important;
          width: 100% !important;
        }
        
        th, td {
          border: 1px solid #333 !important;
          padding: 8px !important;
        }
        
        th {
          background-color: #059669 !important;
          color: white !important;
        }
        
        /* Footer positioning */
        .invoice-footer {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          text-align: center;
          font-size: 12px;
          padding: 10px;
          border-top: 1px solid #ccc;
        }
        
        /* Watermark for drafts */
        .watermark {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(45deg);
          font-size: 72px;
          color: rgba(0, 0, 0, 0.1);
          z-index: -1;
          pointer-events: none;
        }
      }
      
      @page {
        margin: 1in;
        size: A4;
      }
    `}</style>
  )
}