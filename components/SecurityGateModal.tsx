
import React, { useState } from 'react';
import { ShieldAlert, Lock, ArrowRight, X } from 'lucide-react';

interface SecurityGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  expectedPassword?: string;
}

const SecurityGateModal: React.FC<SecurityGateModalProps> = ({ isOpen, onClose, onSuccess, expectedPassword }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // If no specific password expected, just pass (or implement generic check)
    // In this app context, we pass the expected password from the parent
    if (password === expectedPassword) {
      setError(null);
      setPassword('');
      onSuccess();
    } else {
      setError('Access Denied: Invalid Password');
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl w-full max-w-md shadow-2xl border border-red-200 dark:border-red-900 overflow-hidden">
        
        {/* Header */}
        <div className="bg-red-600 p-6 text-center relative">
            <button 
                onClick={onClose}
                className="absolute top-4 right-4 text-red-200 hover:text-white transition-colors"
            >
                <X size={24} />
            </button>
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
                <ShieldAlert size={32} className="text-white" />
            </div>
            <h2 className="text-xl font-bold text-white tracking-wide uppercase">Restricted Access</h2>
            <p className="text-red-100 text-xs font-medium mt-1 opacity-90">Database Management Zone</p>
        </div>

        {/* Body */}
        <div className="p-8">
            <p className="text-center text-gray-600 dark:text-gray-300 text-sm mb-6">
                This section contains sensitive configuration and data operations. Please re-authenticate to continue.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                    <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                    <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-neutral-950 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                        placeholder="Enter your password"
                        autoFocus
                    />
                </div>

                {error && (
                    <div className="text-red-600 text-xs font-bold text-center bg-red-50 dark:bg-red-900/20 py-2 rounded animate-pulse">
                        {error}
                    </div>
                )}

                <div className="flex gap-3 mt-6">
                    <button 
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300 font-semibold rounded-lg hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        type="submit"
                        className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2"
                    >
                        Authenticate <ArrowRight size={16} />
                    </button>
                </div>
            </form>
        </div>
      </div>
    </div>
  );
};

export default SecurityGateModal;
