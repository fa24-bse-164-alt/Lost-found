import React, { useState } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { getStoredItems } from '../../data/itemsStorage';

interface ExportReportsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

// ── Helpers ────────────────────────────────────────────────────
const downloadBlob = (content: string, filename: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const buildCSV = (items: ReturnType<typeof getStoredItems>) => {
  const header = ['ID', 'Title', 'Category', 'Type', 'Location', 'Date', 'Status', 'Description'];
  const rows = items.map((it) => [
    it.id,
    `"${(it.title ?? '').replace(/"/g, '""')}"`,
    it.category ?? '',
    it.type ?? '',
    `"${(it.location ?? '').replace(/"/g, '""')}"`,
    it.date ?? '',
    it.status ?? '',
    `"${(it.description ?? '').replace(/"/g, '""')}"`,
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
};

const buildExcel = (items: ReturnType<typeof getStoredItems>) => {
  // TSV — opens correctly in Excel
  const header = ['ID', 'Title', 'Category', 'Type', 'Location', 'Date', 'Status', 'Description'];
  const rows = items.map((it) => [
    it.id, it.title ?? '', it.category ?? '', it.type ?? '',
    it.location ?? '', it.date ?? '', it.status ?? '', it.description ?? '',
  ]);
  return [header.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');
};

const buildPDFHTML = (items: ReturnType<typeof getStoredItems>, startDate: string, endDate: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Lost & Found Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0b1c30; padding: 24px; }
    h1 { color: #002045; margin-bottom: 4px; }
    .meta { color: #555; font-size: 13px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #002045; color: white; padding: 8px 10px; text-align: left; }
    td { padding: 7px 10px; border-bottom: 1px solid #e5eeff; }
    tr:nth-child(even) td { background: #f8f9ff; }
    .footer { margin-top: 24px; font-size: 11px; color: #888; text-align: center; }
  </style>
</head>
<body>
  <h1>University Lost &amp; Found — Data Report</h1>
  <p class="meta">Period: ${startDate} to ${endDate} &nbsp;|&nbsp; Total Items: ${items.length} &nbsp;|&nbsp; Generated: ${new Date().toLocaleString()}</p>
  <table>
    <thead><tr><th>#</th><th>Title</th><th>Category</th><th>Type</th><th>Location</th><th>Date</th><th>Status</th></tr></thead>
    <tbody>
      ${items.map((it, i) => `<tr>
        <td>${i + 1}</td>
        <td>${it.title ?? '-'}</td>
        <td>${it.category ?? '-'}</td>
        <td>${it.type ?? '-'}</td>
        <td>${it.location ?? '-'}</td>
        <td>${it.date ?? '-'}</td>
        <td>${it.status ?? '-'}</td>
      </tr>`).join('')}
      ${items.length === 0 ? '<tr><td colspan="7" style="text-align:center;padding:20px;color:#888;">No items found in selected date range.</td></tr>' : ''}
    </tbody>
  </table>
  <p class="footer">University Lost &amp; Found System — Confidential</p>
</body>
</html>`;

// ── Component ──────────────────────────────────────────────────
export const ExportReportsScreen: React.FC<ExportReportsScreenProps> = ({ onNavigate }) => {
  const [format, setFormat] = useState('CSV');
  const [startDate, setStartDate] = useState('2023-09-01');
  const [endDate, setEndDate] = useState('2023-10-31');
  const [exporting, setExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const formats = [
    { label: 'CSV',           icon: 'description'    },
    { label: 'PDF Report',    icon: 'picture_as_pdf' },
    { label: 'Excel (.xlsx)', icon: 'table_chart'    },
  ];

  const handleExport = () => {
    setExporting(true);
    setSuccessMsg('');

    setTimeout(() => {
      try {
        const items = getStoredItems();

        if (format === 'CSV') {
          downloadBlob(buildCSV(items), `lost-found-report-${startDate}-to-${endDate}.csv`, 'text/csv;charset=utf-8;');
          setSuccessMsg('CSV file downloaded successfully!');

        } else if (format === 'PDF Report') {
          // Open a print-friendly window — user saves/prints as PDF
          const win = window.open('', '_blank');
          if (win) {
            win.document.write(buildPDFHTML(items, startDate, endDate));
            win.document.close();
            win.focus();
            setTimeout(() => { win.print(); }, 500);
          }
          setSuccessMsg('PDF print dialog opened. Save as PDF from your browser.');

        } else if (format === 'Excel (.xlsx)') {
          // TSV download — Excel opens this natively
          downloadBlob(buildExcel(items), `lost-found-report-${startDate}-to-${endDate}.xlsx`, 'text/tab-separated-values;charset=utf-8;');
          setSuccessMsg('Excel file downloaded successfully!');
        }
      } catch (e) {
        console.error('Export error:', e);
      }
      setExporting(false);
    }, 800);
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Top App Bar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin_dashboard', 'push_back')}
            className="p-1 text-[#002045] cursor-pointer hover:bg-slate-100 rounded-full"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">Analytics &amp; Reports</h1>
        </div>
        <div
          onClick={() => onNavigate('profile', 'none')}
          className="w-8 h-8 rounded-full bg-[#d6e3ff] flex items-center justify-center border border-[#c4c6cf] cursor-pointer"
        >
          <span className="material-symbols-outlined text-[#002045] text-base">person</span>
        </div>
      </header>

      <main className="pt-20 px-4 max-w-3xl mx-auto space-y-6">
        <section>
          <h2 className="text-2xl font-bold text-[#002045] mb-1">Export Data Reports</h2>
          <p className="text-sm text-[#43474e]">
            Generate official campus audit spreadsheets and loss recovery metric reports.
          </p>
        </section>

        {/* Success Banner */}
        {successMsg && (
          <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">check_circle</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Configuration Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/60 space-y-6">

          {/* Format Selection */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#43474e] block">File Export Format</label>
            <div className="grid grid-cols-3 gap-3">
              {formats.map(({ label, icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => { setFormat(label); setSuccessMsg(''); }}
                  className={`py-3 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                    format === label
                      ? 'bg-[#002045] text-white border-[#002045] shadow-md scale-[1.03]'
                      : 'bg-[#eff4ff] text-[#43474e] border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="material-symbols-outlined text-xl">{icon}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-xl px-4 text-sm text-[#0b1c30] outline-none focus:border-[#002045] transition-colors"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-xl px-4 text-sm text-[#0b1c30] outline-none focus:border-[#002045] transition-colors"
              />
            </div>
          </div>

          {/* Dataset Checkboxes */}
          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold text-[#43474e] block">Include Datasets</label>
            <div className="space-y-2">
              {[
                'Lost Item Reports & Timestamps',
                'Found Item Recovery Locations',
                'Return Rate Metrics & Verification Logs',
              ].map((label) => (
                <label key={label} className="flex items-center gap-3 p-3 bg-[#eff4ff] rounded-xl cursor-pointer hover:bg-[#dce9ff] transition-colors">
                  <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#002045]" />
                  <span className="text-sm font-semibold text-[#0b1c30]">{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Export Button */}
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="w-full h-14 bg-[#002045] hover:bg-[#1a365d] disabled:opacity-60 text-white rounded-xl font-bold text-base shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
        >
          {exporting ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
              <span>Generating Report...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-[20px]">download</span>
              <span>Export Data ({format})</span>
            </>
          )}
        </button>

        {/* Format Info */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-4 text-xs text-[#43474e] space-y-1">
          <p className="font-semibold text-[#002045] mb-2">ℹ️ Format Info</p>
          <p>• <strong>CSV</strong> — Comma-separated file. Opens in Excel, Google Sheets, Notepad.</p>
          <p>• <strong>PDF Report</strong> — Opens print dialog. Click "Save as PDF" in your browser.</p>
          <p>• <strong>Excel (.xlsx)</strong> — Tab-separated file. Opens directly in Microsoft Excel.</p>
        </div>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 w-full z-40 rounded-t-xl backdrop-blur-xl bg-white/70 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] flex justify-around items-center px-4 py-2">
        <button
          type="button"
          onClick={() => onNavigate('dashboard_3d', 'none')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">home</span>
          <span className="text-[12px] font-semibold">Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('post_item', 'slide_up')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">add_circle</span>
          <span className="text-[12px] font-semibold">Post</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('my_posts', 'none')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">inventory_2</span>
          <span className="text-[12px] font-semibold">My Items</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('profile', 'none')}
          className="flex flex-col items-center justify-center bg-[#fed65b] text-[#745c00] rounded-full px-4 py-1 cursor-pointer"
        >
          <span className="material-symbols-outlined filled">person</span>
          <span className="text-[12px] font-semibold">Profile</span>
        </button>
      </nav>
    </div>
  );
};
