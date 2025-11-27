import React, { useState } from 'react';
import { FileText, Table, Printer, Command, X, Loader2, CheckCircle2, Cloud, Info, Shield } from 'lucide-react';

interface GoogleIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrint: () => void; // Trigger window.print
}

const GoogleIntegrationModal: React.FC<GoogleIntegrationModalProps> = ({ isOpen, onClose, onPrint }) => {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [successAction, setSuccessAction] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSimulatedExport = (action: string) => {
    setLoadingAction(action);
    setTimeout(() => {
      setLoadingAction(null);
      setSuccessAction(action);
      setTimeout(() => setSuccessAction(null), 2000);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 dark:border-neutral-800 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-neutral-900 dark:to-neutral-900">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Cloud className="text-blue-600" /> Cloud Export & Integrations
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Save your report to Google Workspace or print to PDF.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={24} />
          </button>
        </div>

        {/* Grid */}
        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-black/20">
          
          {/* Google Docs */}
          <button 
            onClick={() => handleSimulatedExport('docs')}
            className="relative bg-white dark:bg-neutral-800 p-6 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 transition-all group text-left flex flex-col gap-4 h-40"
          >
            <div className="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <FileText size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">Google Docs</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Export report as a formatted document.</p>
            </div>
            {loadingAction === 'docs' && <div className="absolute inset-0 bg-white/80 dark:bg-neutral-800/80 flex items-center justify-center rounded-xl"><Loader2 className="animate-spin text-blue-600" /></div>}
            {successAction === 'docs' && <div className="absolute inset-0 bg-green-50/90 dark:bg-green-900/90 flex items-center justify-center rounded-xl text-green-600 font-bold gap-2"><CheckCircle2 /> Saved to Drive</div>}
          </button>

          {/* Google Sheets */}
          <button 
            onClick={() => handleSimulatedExport('sheets')}
            className="relative bg-white dark:bg-neutral-800 p-6 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm hover:shadow-md hover:border-green-400 dark:hover:border-green-500 transition-all group text-left flex flex-col gap-4 h-40"
          >
            <div className="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 group-hover:scale-110 transition-transform">
              <Table size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">Google Sheets</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Sync raw data tables to a spreadsheet.</p>
            </div>
            {loadingAction === 'sheets' && <div className="absolute inset-0 bg-white/80 dark:bg-neutral-800/80 flex items-center justify-center rounded-xl"><Loader2 className="animate-spin text-green-600" /></div>}
            {successAction === 'sheets' && <div className="absolute inset-0 bg-green-50/90 dark:bg-green-900/90 flex items-center justify-center rounded-xl text-green-600 font-bold gap-2"><CheckCircle2 /> Synced</div>}
          </button>

          {/* PDF Printer */}
          <button 
            onClick={() => { onClose(); setTimeout(onPrint, 300); }}
            className="relative bg-white dark:bg-neutral-800 p-6 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm hover:shadow-md hover:border-red-400 dark:hover:border-red-500 transition-all group text-left flex flex-col gap-4 h-40"
          >
            <div className="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 group-hover:scale-110 transition-transform">
              <Printer size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">PDF Printer</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Open system print dialog to Save as PDF.</p>
            </div>
          </button>

          {/* Apple (Coming Soon) */}
          <div className="relative bg-gray-50 dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 opacity-70 cursor-not-allowed text-left flex flex-col gap-4 h-40">
            <div className="w-12 h-12 rounded-lg bg-gray-200 dark:bg-neutral-800 flex items-center justify-center text-gray-400">
              <Command size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-500 dark:text-gray-400">Apple Ecosystem</h3>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Pages, Numbers & iCloud Sync.</p>
            </div>
            <div className="absolute top-4 right-4 bg-gray-200 dark:bg-neutral-800 text-gray-500 text-[10px] font-bold px-2 py-1 rounded-full">
              COMING SOON
            </div>
          </div>

        </div>

        {/* Data Retention Footer */}
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/10 border-t border-yellow-100 dark:border-yellow-900/30 text-xs text-yellow-800 dark:text-yellow-200 flex items-start gap-3">
            <Shield className="shrink-0 mt-0.5 text-yellow-600 dark:text-yellow-400" size={16} />
            <p>
                <strong>Data Retention Policy:</strong> All data is recorded only for dispute cases. 
                Records are retained for more than <strong>3 years</strong> before being archived to Google Drive or other available storage solutions.
            </p>
        </div>

      </div>
    </div>
  );
};

export default GoogleIntegrationModal;
