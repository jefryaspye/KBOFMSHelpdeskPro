
import React, { useState, useMemo, useEffect } from 'react';
import { SiemLog, SiemSeverity } from '../types';
import { SIEM_SEED_DATA } from '../services/siemSeedData';
import { analyzeSiemLogs } from '../services/geminiService';
import { ShieldAlert, AlertTriangle, ShieldCheck, Info, Search, Bot, Loader2, X, Sparkles } from 'lucide-react';

const SEVERITY_MAP: Record<SiemSeverity, { icon: React.ElementType, color: string, ring: string }> = {
  Critical: { icon: ShieldAlert, color: 'text-red-600 dark:text-red-400', ring: 'ring-red-500/20' },
  High: { icon: AlertTriangle, color: 'text-orange-500 dark:text-orange-400', ring: 'ring-orange-500/20' },
  Medium: { icon: ShieldCheck, color: 'text-yellow-500 dark:text-yellow-400', ring: 'ring-yellow-500/20' },
  Low: { icon: ShieldCheck, color: 'text-blue-500 dark:text-blue-400', ring: 'ring-blue-500/20' },
  Info: { icon: Info, color: 'text-gray-500 dark:text-gray-400', ring: 'ring-gray-500/20' },
};

const SIEMView: React.FC = () => {
  const [logs, setLogs] = useState<SiemLog[]>(SIEM_SEED_DATA);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SiemSeverity | 'All'>('All');
  
  // AI Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);

  // Auto-update logs to simulate real-time feed
  useEffect(() => {
    const interval = setInterval(() => {
      const newLog: SiemLog = {
        id: Math.random().toString(36).substring(2,9),
        timestamp: new Date(),
        severity: 'Info',
        sourceIp: '192.168.1.' + Math.floor(Math.random() * 255),
        eventType: 'System Heartbeat',
        description: 'System check-in successful.'
      };
      setLogs(prev => [newLog, ...prev].slice(0, 200)); // Keep max 200 logs
    }, 30000); // Add a new log every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSeverity = severityFilter === 'All' || log.severity === severityFilter;
      const matchesSearch = searchTerm === '' || 
        log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.eventType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.sourceIp.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesSeverity && matchesSearch;
    });
  }, [logs, searchTerm, severityFilter]);
  
  const metrics = useMemo(() => ({
      total: logs.length,
      critical: logs.filter(l => l.severity === 'Critical').length,
      anomalies: logs.filter(l => l.eventType.toLowerCase().includes('anomalous')).length
  }), [logs]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setShowAnalysisModal(true);
    const criticalLogs = logs.filter(l => l.severity === 'Critical' || l.severity === 'High').slice(0, 20);
    const result = await analyzeSiemLogs(criticalLogs);
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const LogItem: React.FC<{ log: SiemLog }> = ({ log }) => {
    const { icon: Icon, color, ring } = SEVERITY_MAP[log.severity];
    return (
      <div className={`flex items-start gap-4 p-4 border-l-4 ${SEVERITY_MAP[log.severity].color.replace('text-', 'border-').split(' ')[0]} bg-white dark:bg-neutral-800/50 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors`}>
        <div className={`p-2 bg-gray-100 dark:bg-neutral-900 rounded-full ring-4 ${ring}`}>
          <Icon size={18} className={color} />
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-center">
            <div className="font-bold text-sm text-gray-800 dark:text-gray-200">{log.eventType}</div>
            <div className="text-xs text-gray-400 font-mono">{log.timestamp.toLocaleTimeString()}</div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{log.description}</p>
          <div className="text-xs text-gray-400 dark:text-gray-500 mt-2 font-mono">
            Source IP: <span className="font-bold text-gray-500 dark:text-gray-400">{log.sourceIp}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1400px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6">
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <ShieldAlert className="text-blue-500" /> SIEM Monitoring
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Real-time security event logging and threat analysis.
          </p>
        </div>
        <button 
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white px-5 py-3 rounded-lg font-bold shadow-md transition-all disabled:opacity-50 text-sm"
          >
            {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            AI Threat Analysis
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-neutral-800 p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Total Events (24h)</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-1">{metrics.total}</h3>
          </div>
          <div className="bg-white dark:bg-neutral-800 p-4 rounded-xl shadow-sm border-l-4 border-red-500">
            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Critical Alerts</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-1">{metrics.critical}</h3>
          </div>
          <div className="bg-white dark:bg-neutral-800 p-4 rounded-xl shadow-sm border-l-4 border-orange-500">
            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Anomalies Detected</p>
            <h3 className="text-2xl font-black text-gray-800 dark:text-white mt-1">{metrics.anomalies}</h3>
          </div>
      </div>

      <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-3 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search events, IPs, or descriptions..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
          />
        </div>
        <div className="flex bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg">
            {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map(sev => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev as SiemSeverity | 'All')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${severityFilter === sev ? 'bg-white dark:bg-neutral-700 shadow text-blue-600 dark:text-blue-300' : 'text-gray-500'}`}
                >
                  {sev}
                </button>
            ))}
        </div>
      </div>

      <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-xl border border-gray-200 dark:border-neutral-800 overflow-hidden h-[600px] flex flex-col">
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-neutral-800">
          {filteredLogs.map(log => <LogItem key={log.id} log={log} />)}
        </div>
      </div>

      {showAnalysisModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-700">
            <div className="p-4 border-b dark:border-neutral-800 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <Bot size={20} className="text-blue-500"/> AI Threat Analysis
              </h3>
              <button onClick={() => setShowAnalysisModal(false)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {isAnalyzing ? (
                <div className="flex items-center justify-center h-full flex-col gap-4 text-gray-500">
                  <Loader2 size={32} className="animate-spin text-blue-500" />
                  <p className="font-medium">Analyzing critical event patterns...</p>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  {analysisResult?.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SIEMView;
