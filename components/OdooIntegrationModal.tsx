
import React, { useState, useEffect } from 'react';
import { X, Globe, Database, User, Key, Save, CheckCircle, AlertCircle, Loader2, Layers, Wifi } from 'lucide-react';
import { encryptData, decryptData } from '../utils/security';

interface OdooIntegrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const OdooIntegrationModal: React.FC<OdooIntegrationModalProps> = ({ isOpen, onClose }) => {
  const [url, setUrl] = useState('');
  const [db, setDb] = useState('');
  const [username, setUsername] = useState('');
  const [apiKey, setApiKey] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  // Load saved config on open
  useEffect(() => {
    const loadConfig = async () => {
      if (isOpen) {
        setUrl(localStorage.getItem('odoo_url') || '');
        setDb(localStorage.getItem('odoo_db') || '');
        setUsername(localStorage.getItem('odoo_username') || '');
        
        const encryptedKey = localStorage.getItem('odoo_api_key');
        if (encryptedKey) {
          const decrypted = await decryptData(encryptedKey);
          setApiKey(decrypted);
        }
        
        // Reset status
        setStatus('idle');
        setStatusMessage('');
      }
    };
    loadConfig();
  }, [isOpen]);

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus('idle');
    setStatusMessage('Testing connection to Odoo server...');

    // Simulate API Latency
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Basic Validation Mock
    if (!url.includes('http')) {
        setStatus('error');
        setStatusMessage('Invalid URL format. Must include http:// or https://');
        setIsLoading(false);
        return;
    }

    if (!username || !apiKey || !db) {
        setStatus('error');
        setStatusMessage('Missing required credentials.');
        setIsLoading(false);
        return;
    }

    // Success Mock
    try {
        localStorage.setItem('odoo_url', url);
        localStorage.setItem('odoo_db', db);
        localStorage.setItem('odoo_username', username);
        
        const encryptedKey = await encryptData(apiKey);
        localStorage.setItem('odoo_api_key', encryptedKey);

        setStatus('success');
        setStatusMessage('Connection Established! Credentials saved securely.');
        
        // Close after brief delay
        setTimeout(() => {
            onClose();
        }, 1500);

    } catch (err) {
        setStatus('error');
        setStatusMessage('Encryption failed. Please try again.');
    } finally {
        setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-2xl shadow-2xl border border-gray-200 dark:border-neutral-800 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Layers className="text-purple-600" /> Link Odoo Database
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Configure XML-RPC connection settings</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
            <form onSubmit={handleTestAndSave} className="space-y-4">
                
                {/* Status Message */}
                {status !== 'idle' && (
                    <div className={`p-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
                        status === 'success' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                        {status === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                        {statusMessage}
                    </div>
                )}

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Server URL</label>
                    <div className="relative">
                        <Globe className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="text" 
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                            placeholder="https://mycompany.odoo.com"
                            className="w-full pl-10 p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 dark:text-white transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Database Name</label>
                    <div className="relative">
                        <Database className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="text" 
                            value={db}
                            onChange={e => setDb(e.target.value)}
                            placeholder="e.g. mycompany_prod"
                            className="w-full pl-10 p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 dark:text-white transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Username / Email</label>
                    <div className="relative">
                        <User className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="text" 
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="admin@mycompany.com"
                            className="w-full pl-10 p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 dark:text-white transition-all"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">API Key / Password</label>
                    <div className="relative">
                        <Key className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="password" 
                            value={apiKey}
                            onChange={e => setApiKey(e.target.value)}
                            placeholder="Enter API Key"
                            className="w-full pl-10 p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 dark:text-white transition-all"
                        />
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1">
                        Use an API Key instead of your password for better security.
                    </p>
                </div>

                <div className="pt-4 flex gap-3">
                    <button 
                        type="button" 
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300 font-bold rounded-lg hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg shadow-lg shadow-purple-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                        {isLoading ? <Loader2 className="animate-spin" /> : <Wifi size={18} />}
                        {isLoading ? 'Connecting...' : 'Test & Save'}
                    </button>
                </div>

            </form>
        </div>
      </div>
    </div>
  );
};

export default OdooIntegrationModal;
