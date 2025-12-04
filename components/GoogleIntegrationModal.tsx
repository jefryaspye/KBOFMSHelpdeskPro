
import React, { useState } from 'react';
import { FileText, Table, Printer, Download, X, Loader2, CheckCircle2, Shield, FileSpreadsheet, RectangleHorizontal, RectangleVertical } from 'lucide-react';
import { ReportData } from '../types';
import { generateExcelReport } from '../services/Data';
import { useAppContext } from '../context/AppContext';

interface GoogleIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrint: () => void; // Trigger window.print
  currentReport: ReportData;
}

const GoogleIntegrationModal: React.FC<GoogleIntegrationModalProps> = ({ isOpen, onClose, onPrint, currentReport }) => {
  const { printOrientation, setPrintOrientation } = useAppContext();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [successAction, setSuccessAction] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExcelDownload = () => {
    setLoadingAction('excel');
    // Simulate brief delay for UX
    setTimeout(() => {
        try {
            generateExcelReport(currentReport);
            setSuccessAction('excel');
            setTimeout(() => setSuccessAction(null), 2000);
        } catch (e) {
            console.error(e);
            alert("Failed to generate Excel file.");
        } finally {
            setLoadingAction(null);
        }
    }, 800);
  };

  const handlePdfDownload = () => {
      onClose();
      // Delay print dialog slightly to allow modal to close smoothly
      setTimeout(onPrint, 300);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 dark:border-neutral-800 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-neutral-900 dark:to-neutral-900">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Download className="text-blue-600" /> Download Report
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Select your preferred format for the daily report.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={24} />
          </button>
        </div>

        {/* Grid */}
        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 dark:bg-black/20">
          
          {/* PDF Report */}
          <div className="flex flex-col gap-3">
            <button 
                onClick={handlePdfDownload}
                className="flex-1 relative bg-white dark:bg-neutral-800 p-6 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm hover:shadow-md hover:border-red-400 dark:hover:border-red-500 transition-all group text-left flex flex-col gap-4 h-40 w-full"
            >
                <div className="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 group-hover:scale-110 transition-transform">
                <FileText size={28} />
                </div>
                <div>
                <h3 className="font-bold text-gray-900 dark:text-white">PDF Document</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Professional print layout. Opens system print dialog to Save as PDF.</p>
                </div>
            </button>
            
            {/* Orientation Toggle */}
            <div className="bg-white dark:bg-neutral-800 p-2 rounded-lg border border-gray-200 dark:border-neutral-700 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 dark:text-gray-400 px-2 uppercase">Page Orientation</span>
                <div className="flex bg-gray-100 dark:bg-neutral-900 p-1 rounded-md">
                    <button 
                        onClick={() => setPrintOrientation('portrait')}
                        className={`p-1.5 rounded transition-colors ${printOrientation === 'portrait' ? 'bg-white dark:bg-neutral-700 shadow text-blue-600 dark:text-blue-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                        title="Portrait"
                    >
                        <RectangleVertical size={16} />
                    </button>
                    <button 
                        onClick={() => setPrintOrientation('landscape')}
                        className={`p-1.5 rounded transition-colors ${printOrientation === 'landscape' ? 'bg-white dark:bg-neutral-700 shadow text-blue-600 dark:text-blue-300' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                        title="Landscape (Recommended for wide tables)"
                    >
                        <RectangleHorizontal size={16} />
                    </button>
                </div>
            </div>
          </div>

          {/* Excel Report */}
          <button 
            onClick={handleExcelDownload}
            className="relative bg-white dark:bg-neutral-800 p-6 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm hover:shadow-md hover:border-green-400 dark:hover:border-green-500 transition-all group text-left flex flex-col gap-4 h-full"
          >
            <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 group-hover:scale-110 transition-transform">
              <FileSpreadsheet size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">Excel Spreadsheet</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Full .xlsx report with separate sheets for Main, Collab, Pending, and Metrics.</p>
            </div>
            {loadingAction === 'excel' && <div className="absolute inset-0 bg-white/80 dark:bg-neutral-800/80 flex items-center justify-center rounded-xl"><Loader2 className="animate-spin text-green-600" /></div>}
            {successAction === 'excel' && <div className="absolute inset-0 bg-green-50/90 dark:bg-green-900/90 flex items-center justify-center rounded-xl text-green-600 font-bold gap-2"><CheckCircle2 /> Downloaded</div>}
          </button>

        </div>

        {/* Footer */}
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/10 border-t border-yellow-100 dark:border-yellow-900/30 text-xs text-yellow-800 dark:text-yellow-200 flex items-start gap-3">
            <Shield className="shrink-0 mt-0.5 text-yellow-600 dark:text-yellow-400" size={16} />
            <p>
                <strong>Note:</strong> PDF generation relies on your browser's print engine. Ensure "Save as PDF" is selected in the destination dropdown. Landscape is recommended for data-heavy reports.
            </p>
        </div>

      </div>
    </div>
  );
};

export default GoogleIntegrationModal;
