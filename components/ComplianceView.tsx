import React, { useState, useMemo, useRef } from 'react';
import { ReportData, DashboardTimeframe, ComplianceAuditResult } from '../types';
import { performComplianceAudit, generateSafetyLesson, generateStrategicAdvice } from '../services/geminiService';
import { ShieldCheck, AlertTriangle, Loader2, BookOpen, FileText, Lightbulb, CheckSquare, List, Activity, Save, History, Download, CheckCircle2, Square, X, BrainCircuit, GraduationCap, Scale, FileWarning, Printer, Calendar, Sparkles } from 'lucide-react';
import { useReactToPrint } from 'react-to-print'; // Note: Assuming standard print, but will use native window.print with CSS isolation

interface ComplianceViewProps {
  reports: Record<string, ReportData>;
  history: ComplianceAuditResult[];
  onSaveHistory: (audit: ComplianceAuditResult) => void;
}

const COMPLIANCE_STANDARDS = [
    { id: 'msiso', code: 'MS-ISO', label: 'General Standards', desc: 'Adherence to Malaysian Standards (MS)' },
    { id: 'iso41001', code: 'ISO 41001', label: 'Facility Mgmt', desc: 'Management systems for facilities (FMS)' },
    { id: 'st', code: 'ST (Energy)', label: 'Suruhanjaya Tenaga', desc: 'Energy Commission Act & Electrical Safety' },
    { id: 'iso45001', code: 'ISO 45001', label: 'OH&S', desc: 'Occupational Health and Safety' },
    { id: 'ms9001', code: 'MS 9001', label: 'Quality Mgmt', desc: 'Quality Management Systems requirements' },
    { id: 'cidb', code: 'CIDB Act 520', label: 'Construction', desc: 'Construction Industry Development Board standards' },
    { id: 'iso50001', code: 'ISO 50001', label: 'Energy Mgmt', desc: 'Energy performance and efficiency' },
];

const ComplianceView: React.FC<ComplianceViewProps> = ({ reports, history, onSaveHistory }) => {
  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('daily');
  const [activeAudit, setActiveAudit] = useState<ComplianceAuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [viewMode, setViewMode] = useState<'current' | 'history'>('current');
  
  // AI Feature States
  const [learningContent, setLearningContent] = useState<string | null>(null);
  const [isGeneratingLearning, setIsGeneratingLearning] = useState(false);
  
  const [strategicAdvice, setStrategicAdvice] = useState<string | null>(null);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);

  // Print Ref
  const printRef = useRef<HTMLDivElement>(null);

  // --- Timeframe Filtering Logic ---
  const filteredData = useMemo(() => {
    const today = new Date('2025-11-20'); // Reference date
    const dates = Object.keys(reports).sort();
    
    return dates.filter(dateStr => {
      const d = new Date(dateStr);
      
      switch (timeframe) {
        case 'daily':
          return dateStr === '2025-11-20';
        case 'weekly': {
          const day = today.getDay();
          const diff = today.getDate() - day + (day === 0 ? -6 : 1); 
          const monday = new Date(today);
          monday.setDate(diff);
          monday.setHours(0,0,0,0);
          return d >= monday && d <= today;
        }
        case 'monthly':
          return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
        case 'quarterly': {
          const currentQuarter = Math.floor((today.getMonth() + 3) / 3);
          const dateQuarter = Math.floor((d.getMonth() + 3) / 3);
          return currentQuarter === dateQuarter && d.getFullYear() === today.getFullYear();
        }
        case 'yearly':
          return d.getFullYear() === today.getFullYear();
        default:
          return true;
      }
    }).map(date => ({ date, ...reports[date] }));
  }, [reports, timeframe]);

  // --- HIRADC / RC Logic ---
  const hiradcTickets = useMemo(() => {
      const longRunnerThresholdHours = 168; // 7 days * 24 hours
      const results: any[] = [];

      filteredData.forEach(r => {
          const allTickets = [...r.mainTickets, ...r.pendingTickets];
          allTickets.forEach(t => {
              const status = (t.status || '').toLowerCase();
              const team = (t.team || '').toLowerCase();
              const remarks = (t.remarks || '').toLowerCase();
              const age = parseFloat(t.ticketAgeHours || '0');

              // Exclude Vendor or On Hold
              const isExcluded = 
                status.includes('hold') || 
                team.includes('vendor') || 
                remarks.includes('vendor') ||
                (t as any).escalation?.toLowerCase().includes('vendor');

              if (age > longRunnerThresholdHours && !isExcluded && !status.includes('closed')) {
                  results.push({ ...t, reportDate: r.date });
              }
          });
      });
      return results;
  }, [filteredData]);


  const handleAudit = async () => {
    setIsAuditing(true);
    setActiveAudit(null);
    setLearningContent(null);
    setStrategicAdvice(null);
    setViewMode('current');
    
    const ticketCount = filteredData.reduce((acc, curr) => acc + curr.mainTickets.length + curr.pendingTickets.length, 0);

    const auditPayload = {
      timeframe,
      ticketCount,
      tickets: filteredData.flatMap(r => [...r.mainTickets, ...r.pendingTickets])
    };

    const result = await performComplianceAudit(auditPayload, timeframe);
    if (result) {
        setActiveAudit(result);
    }
    setIsAuditing(false);
  };

  const handleSave = () => {
      if (activeAudit) {
          onSaveHistory(activeAudit);
          alert("Audit Report saved to History!");
      }
  };

  const toggleActionItem = (actionId: string) => {
      if (!activeAudit) return;
      const updatedActions = activeAudit.actions.map(a => 
          a.id === actionId ? { ...a, completed: !a.completed } : a
      );
      const updatedAudit = { ...activeAudit, actions: updatedActions };
      setActiveAudit(updatedAudit);
      // If it was already saved (has ID in history), update it there too
      if (history.find(h => h.id === activeAudit.id)) {
          onSaveHistory(updatedAudit);
      }
  };

  const handlePrint = () => {
      window.print();
  };

  const handleDownload = () => {
      if (!activeAudit) return;
      const text = `
Compliance Audit Report
Date: ${new Date(activeAudit.auditDate).toLocaleString()}
Timeframe: ${activeAudit.timeframe}
Score: ${activeAudit.overallScore}/100
Risk Level: ${activeAudit.riskLevel}

Summary:
${activeAudit.summary}

Matrix:
${activeAudit.matrix.map(m => `- [${m.status}] ${m.standard} (${m.clause}): ${m.findings}`).join('\n')}

Action Plan:
${activeAudit.actions.map(a => `- [${a.completed ? 'X' : ' '}] ${a.action} (${a.priority})`).join('\n')}
      `;
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Audit_Report_${activeAudit.timeframe}_${new Date().toISOString().split('T')[0]}.txt`;
      a.click();
  };

  // --- New AI Functions ---
  const handleGenerateLearning = async () => {
      if (!activeAudit) return;
      setIsGeneratingLearning(true);
      const lesson = await generateSafetyLesson(activeAudit.hazards);
      setLearningContent(lesson);
      setIsGeneratingLearning(false);
  };

  const handleGenerateStrategy = async () => {
      if (!activeAudit) return;
      setIsGeneratingAdvice(true);
      const advice = await generateStrategicAdvice(activeAudit);
      setStrategicAdvice(advice);
      setIsGeneratingAdvice(false);
  };

  // --- Components ---
  
  const ScoreGauge = ({ score }: { score: number }) => {
     let color = 'text-red-500';
     let message = 'Critical Risk';
     if (score >= 90) { color = 'text-emerald-500'; message = 'Excellent'; }
     else if (score >= 75) { color = 'text-blue-500'; message = 'Good'; }
     else if (score >= 50) { color = 'text-amber-500'; message = 'Needs Improvement'; }

     return (
         <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm print:border print:border-gray-300">
             <div className="relative w-32 h-32 flex items-center justify-center">
                 <svg className="w-full h-full transform -rotate-90">
                     <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-gray-100 dark:text-neutral-800" />
                     <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={351} strokeDashoffset={351 - (351 * score) / 100} className={`${color} transition-all duration-1000 print:text-black`} />
                 </svg>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                     <span className={`text-3xl font-black ${color} print:text-black`}>{score}</span>
                     <span className="text-xs text-gray-400 uppercase font-bold">Score</span>
                 </div>
             </div>
             <div className={`mt-2 font-bold ${color} print:text-black`}>{message}</div>
         </div>
     )
  };

  const RiskBadge = ({ level }: { level: string }) => {
      const colors = {
          'Low': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
          'Medium': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
          'High': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
          'Critical': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      }[level] || 'bg-gray-100 text-gray-800';

      return <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${colors} print:border print:border-black print:text-black print:bg-white`}>{level} Risk</span>;
  };

  return (
    <div className="max-w-[1400px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6 print:bg-white print:p-0 print:min-h-0">
      
      {/* Header (Hidden on Print) */}
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <ShieldCheck className="text-emerald-500" /> Compliance Audit Manager
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              AI-powered ISO/OSHA auditing with historical tracking and actionable insights.
            </p>
        </div>
        <div className="flex bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg">
            {(['daily', 'weekly', 'monthly', 'quarterly', 'yearly'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wide transition-all ${
                  timeframe === t 
                    ? 'bg-emerald-600 text-white shadow-md' 
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-200px)] print:block print:h-auto">
        
        {/* Left Sidebar: Controls & History (Hidden on Print) */}
        <div className="lg:col-span-3 flex flex-col gap-4 overflow-hidden print:hidden">
            {/* Run Audit Card */}
            <div className="bg-gradient-to-br from-emerald-800 to-teal-900 text-white p-6 rounded-xl shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold flex items-center gap-2"><Sparkles size={18}/> AI Audit Control</h3>
                </div>
                <div className="text-sm text-emerald-200 mb-6">
                    Analyze <strong>{filteredData.length} reports</strong> in the {timeframe} timeframe against ISO 41001 & OSHA standards using Gemini.
                </div>
                <button 
                    onClick={handleAudit}
                    disabled={isAuditing}
                    className="w-full py-3 bg-white text-emerald-800 font-bold rounded-lg hover:bg-emerald-50 transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    {isAuditing ? <Loader2 className="animate-spin" /> : <ShieldCheck size={16} />}
                    {isAuditing ? 'Auditing with AI...' : 'Run AI Compliance Audit'}
                </button>
            </div>

            {/* History List */}
            <div className="flex-1 bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm flex flex-col overflow-hidden">
                <div className="p-4 border-b dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800/50 flex justify-between items-center">
                    <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                        <History size={16}/> Audit History
                    </h3>
                    <span className="text-xs text-gray-500">{history.length} Saved</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    {history.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm">No saved audits.</div>
                    ) : (
                        history.map(h => (
                            <div 
                                key={h.id} 
                                onClick={() => { setActiveAudit(h); setViewMode('history'); }}
                                className={`p-3 rounded-lg cursor-pointer border transition-colors ${activeAudit?.id === h.id ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800' : 'bg-white dark:bg-neutral-900 border-gray-100 dark:border-neutral-800 hover:bg-gray-50 dark:hover:bg-neutral-800'}`}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase">{h.timeframe}</span>
                                    <span className={`text-xs font-bold ${h.overallScore >= 80 ? 'text-green-600' : 'text-amber-600'}`}>{h.overallScore}%</span>
                                </div>
                                <div className="text-xs text-gray-500 mb-2">{new Date(h.auditDate).toLocaleDateString()}</div>
                                <RiskBadge level={h.riskLevel} />
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-9 flex flex-col gap-4 overflow-y-auto h-full pr-2 pb-10 custom-scrollbar print:overflow-visible print:h-auto print:col-span-12">
            
            {/* Compliance Frameworks Header Section (Hidden on Print) */}
            <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm shrink-0 print:hidden">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Scale size={14} /> Active Compliance Frameworks
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
                    {COMPLIANCE_STANDARDS.map(std => (
                        <div key={std.id} className="p-2 rounded-lg border border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors cursor-default group relative">
                            <div className="text-[10px] font-black text-gray-800 dark:text-gray-200 group-hover:text-blue-700 dark:group-hover:text-blue-400">{std.code}</div>
                            <div className="text-[9px] text-gray-500 dark:text-gray-400 truncate" title={std.label}>{std.label}</div>
                            
                            {/* Tooltip */}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-36 bg-black/90 text-white text-[10px] p-2 rounded hidden group-hover:block z-20 pointer-events-none shadow-lg text-center leading-tight">
                                {std.desc}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-black/90"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* MAIN PRINTABLE AREA */}
            {activeAudit ? (
                <div ref={printRef} className="flex flex-col gap-6 print:bg-white print:text-black">
                    
                    {/* Header for Print only */}
                    <div className="hidden print:block border-b-2 border-black mb-4 pb-2">
                        <h1 className="text-2xl font-bold uppercase">Compliance Audit Report</h1>
                        <p className="text-sm">Generated on: {new Date().toLocaleString()}</p>
                    </div>

                    {/* Top Row: Score & Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:block">
                        <div className="print:hidden">
                            <ScoreGauge score={activeAudit.overallScore} />
                        </div>
                        {/* Alternative Score for Print */}
                        <div className="hidden print:block mb-4 border border-black p-4">
                            <h3 className="font-bold uppercase">Audit Score</h3>
                            <div className="text-4xl font-bold">{activeAudit.overallScore}/100</div>
                            <div>Risk Level: {activeAudit.riskLevel}</div>
                        </div>

                        <div className="md:col-span-2 bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm flex flex-col print:border print:border-black print:shadow-none print:break-inside-avoid">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-1 print:text-black">Executive Summary</h3>
                                    <div className="flex gap-2">
                                        <RiskBadge level={activeAudit.riskLevel} />
                                        <span className="text-xs bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-400 px-2 py-1 rounded print:hidden">
                                            {new Date(activeAudit.auditDate).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex gap-2 print:hidden">
                                    <button onClick={handlePrint} className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded" title="Print to PDF">
                                        <Printer size={20} />
                                    </button>
                                    <button onClick={handleDownload} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded" title="Download Text">
                                        <Download size={20} />
                                    </button>
                                    <button onClick={handleSave} className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded" title="Save to History">
                                        <Save size={20} />
                                    </button>
                                </div>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed flex-1 print:text-black">
                                {activeAudit.summary}
                            </p>
                        </div>
                    </div>

                    {/* HIRADC / Root Cause Analysis Report Section */}
                    {hiradcTickets.length > 0 && (
                        <div className="bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-200 dark:border-orange-800 p-6 shadow-sm print:bg-white print:border-2 print:border-black print:text-black print:break-inside-avoid">
                            <div className="flex items-center gap-2 mb-4 border-b border-orange-200 dark:border-orange-800 pb-2 print:border-black">
                                <FileWarning className="text-orange-600 print:text-black" size={24} />
                                <div>
                                    <h3 className="text-lg font-bold text-orange-900 dark:text-orange-200 print:text-black">HIRADC & Root Cause Report</h3>
                                    <p className="text-xs text-orange-700 dark:text-orange-400 print:text-black">Tickets open &gt; 7 working days (excl. Vendor/On-Hold)</p>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead>
                                        <tr className="border-b border-orange-200 dark:border-orange-800 print:border-black">
                                            <th className="py-2 px-2 font-bold uppercase">Ticket No</th>
                                            <th className="py-2 px-2 font-bold uppercase">Date</th>
                                            <th className="py-2 px-2 font-bold uppercase">Issue / Item</th>
                                            <th className="py-2 px-2 font-bold uppercase">Age (Hrs)</th>
                                            <th className="py-2 px-2 font-bold uppercase">Action Required</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-orange-100 dark:divide-orange-800/30 print:divide-gray-300">
                                        {hiradcTickets.map(t => (
                                            <tr key={t.id}>
                                                <td className="py-2 px-2 font-mono">{t.ticketNumber}</td>
                                                <td className="py-2 px-2">{t.reportDate}</td>
                                                <td className="py-2 px-2 font-medium">{t.item}</td>
                                                <td className="py-2 px-2 text-red-600 font-bold print:text-black">{t.ticketAgeHours}</td>
                                                <td className="py-2 px-2 italic">Conduct RC Analysis</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Action Plan (Scrollable) */}
                    <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden flex flex-col max-h-[400px] print:max-h-none print:overflow-visible print:border print:border-black print:shadow-none print:break-inside-avoid">
                        <div className="bg-blue-50 dark:bg-blue-900/10 px-6 py-4 border-b border-blue-100 dark:border-blue-800 flex justify-between items-center sticky top-0 z-10 print:static print:bg-gray-100 print:border-black">
                             <div className="flex items-center gap-2">
                                <CheckSquare className="text-blue-600 print:text-black" size={20} />
                                <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200 print:text-black">Recommended Action Plan</h3>
                             </div>
                             <span className="text-xs font-bold text-blue-600 bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded print:hidden">
                                 {activeAudit.actions.filter(a => a.completed).length}/{activeAudit.actions.length} Completed
                             </span>
                        </div>
                        <div className="divide-y divide-gray-100 dark:divide-neutral-800 overflow-y-auto print:overflow-visible print:divide-black">
                             {activeAudit.actions.map(action => (
                                 <div 
                                    key={action.id} 
                                    className={`p-4 flex items-start gap-4 hover:bg-gray-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer ${action.completed ? 'opacity-50 print:opacity-100' : ''} print:block print:p-2`}
                                    onClick={() => toggleActionItem(action.id)}
                                 >
                                     <button className={`mt-1 ${action.completed ? 'text-green-500' : 'text-gray-300 dark:text-neutral-600'} print:inline-block print:mr-2 print:text-black`}>
                                         {action.completed ? <CheckCircle2 size={20} /> : <Square size={20} />}
                                     </button>
                                     <div className="flex-1 print:inline-block">
                                         <div className="flex items-center gap-2 mb-1 print:inline">
                                             <span className={`text-sm font-bold ${action.completed ? 'line-through text-gray-500' : 'text-gray-800 dark:text-gray-200'} print:text-black`}>
                                                 {action.action}
                                             </span>
                                             <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${action.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'} print:border print:border-black print:ml-2`}>
                                                 {action.priority}
                                             </span>
                                         </div>
                                         <div className="text-xs text-gray-500 print:block print:text-black print:italic">{action.category} Category</div>
                                     </div>
                                 </div>
                             ))}
                        </div>
                    </div>

                    {/* Compliance Matrix (Scrollable) */}
                    <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden flex flex-col max-h-[400px] print:max-h-none print:overflow-visible print:border print:border-black print:shadow-none print:break-inside-avoid">
                        <div className="bg-gray-50 dark:bg-neutral-800 px-6 py-4 border-b border-gray-100 dark:border-neutral-700 flex items-center gap-2 sticky top-0 z-10 print:static print:bg-gray-100 print:border-black">
                            <List className="text-gray-500 print:text-black" size={20} />
                            <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200 print:text-black">Standard Compliance Matrix</h3>
                        </div>
                        <div className="overflow-y-auto print:overflow-visible">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 dark:bg-neutral-950 text-gray-500 dark:text-gray-400 font-bold uppercase text-xs sticky top-0 print:static print:text-black print:border-b print:border-black">
                                    <tr>
                                        <th className="px-6 py-3 print:px-2 print:py-1">Standard</th>
                                        <th className="px-6 py-3 print:px-2 print:py-1">Clause</th>
                                        <th className="px-6 py-3 print:px-2 print:py-1">Status</th>
                                        <th className="px-6 py-3 print:px-2 print:py-1">Findings</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-neutral-800 print:divide-black">
                                    {activeAudit.matrix.map((item, i) => (
                                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-800/30 print:break-inside-avoid">
                                            <td className="px-6 py-3 font-bold text-gray-700 dark:text-gray-300 print:px-2 print:py-1 print:text-black">{item.standard}</td>
                                            <td className="px-6 py-3 text-gray-600 dark:text-gray-400 print:px-2 print:py-1 print:text-black">{item.clause}</td>
                                            <td className="px-6 py-3 print:px-2 print:py-1">
                                                <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                                                    item.status === 'Pass' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                                    item.status === 'Fail' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                } print:border print:border-black print:text-black print:bg-white`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3 text-gray-600 dark:text-gray-400 print:px-2 print:py-1 print:text-black">{item.findings}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Identified Hazards & Safety Learning */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1 print:break-inside-avoid">
                         {/* Hazards List */}
                        {activeAudit.hazards.length > 0 && (
                            <div className="bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30 p-6 print:border print:border-black print:bg-white">
                                <h3 className="font-bold text-red-800 dark:text-red-300 flex items-center gap-2 mb-4 print:text-black">
                                    <AlertTriangle size={20} /> Identified Hazards
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {activeAudit.hazards.map((h, i) => (
                                        <span key={i} className="bg-white dark:bg-black/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 px-3 py-1 rounded-full text-sm font-medium print:border-black print:text-black">
                                            {h}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Safety Learning Center (Hide buttons on print, show content if exists) */}
                        <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-xl border border-emerald-100 dark:border-emerald-900/30 p-6 flex flex-col print:hidden">
                             <h3 className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 mb-2">
                                 <GraduationCap size={20} /> AI Safety Learning Center
                             </h3>
                             <p className="text-sm text-emerald-600 dark:text-emerald-400 mb-4">
                                 Generate a "Toolbox Talk" based on today's hazards.
                             </p>
                             
                             {!learningContent ? (
                                 <button 
                                    onClick={handleGenerateLearning}
                                    disabled={isGeneratingLearning}
                                    className="mt-auto w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold shadow transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                 >
                                     {isGeneratingLearning ? <Loader2 size={16} className="animate-spin" /> : <BookOpen size={16} />}
                                     Generate Safety Lesson
                                 </button>
                             ) : (
                                 <div className="bg-white dark:bg-neutral-900 rounded border border-emerald-100 dark:border-emerald-900/30 p-4 text-sm max-h-[200px] overflow-y-auto">
                                     <div className="prose prose-sm dark:prose-invert">
                                        <h4 className="font-bold text-emerald-700 dark:text-emerald-400 mb-2">Safety Topic</h4>
                                        {learningContent.split('\n').map((line, i) => (
                                            <p key={i} className="mb-1 text-gray-700 dark:text-gray-300 text-xs">{line.replace(/#/g, '')}</p>
                                        ))}
                                     </div>
                                 </div>
                             )}
                        </div>
                    </div>

                    {/* AI Recommended Improvements (Dedicated Slot) */}
                    <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm p-6 print:border print:border-black print:break-inside-avoid">
                        <div className="flex justify-between items-center mb-4">
                             <div>
                                <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-2 print:text-black">
                                    <BrainCircuit size={24} /> AI Recommended Improvements
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 print:text-black">
                                    Strategic process optimizations and training suggestions based on this audit.
                                </p>
                             </div>
                             {!strategicAdvice && (
                                 <button 
                                    onClick={handleGenerateStrategy}
                                    disabled={isGeneratingAdvice}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow transition-all flex items-center gap-2 disabled:opacity-50 print:hidden"
                                 >
                                    {isGeneratingAdvice ? <Loader2 className="animate-spin" size={16} /> : <Lightbulb size={16} />}
                                    {isGeneratingAdvice ? 'Analyzing...' : 'Generate Recommendations'}
                                 </button>
                             )}
                        </div>

                        {strategicAdvice ? (
                             <div className="bg-indigo-50 dark:bg-indigo-900/10 rounded-lg p-6 border border-indigo-100 dark:border-indigo-900/30 print:bg-white print:border-none print:p-0">
                                 <div className="prose prose-sm max-w-none dark:prose-invert print:text-black">
                                     {strategicAdvice.split('\n').map((line, i) => (
                                         <div key={i} className="mb-2">
                                             {line.startsWith('#') ? (
                                                 <h4 className="font-bold text-indigo-800 dark:text-indigo-300 mt-4 border-b border-indigo-200 dark:border-indigo-800 pb-1 print:text-black print:border-black">
                                                     {line.replace(/#/g, '')}
                                                 </h4>
                                             ) : line.trim().startsWith('*') || line.trim().startsWith('-') ? (
                                                 <li className="ml-4 text-gray-700 dark:text-gray-300 print:text-black">{line.replace(/^[-*]\s/, '')}</li>
                                             ) : (
                                                 <p className="text-gray-600 dark:text-gray-300 print:text-black">{line}</p>
                                             )}
                                         </div>
                                     ))}
                                 </div>
                             </div>
                        ) : (
                            <div className="border-2 border-dashed border-gray-200 dark:border-neutral-800 rounded-lg p-8 flex flex-col items-center justify-center text-center text-gray-400 print:hidden">
                                <Lightbulb size={48} className="mb-2 opacity-50" />
                                <p>Generate recommendations to see AI-driven advice for process improvement.</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center flex-1 text-gray-400 space-y-6 print:hidden">
                    <div className="w-32 h-32 bg-gray-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
                        <ShieldCheck size={64} className="text-gray-300 dark:text-neutral-600" />
                    </div>
                    <div className="text-center">
                        <h3 className="text-xl font-medium text-gray-600 dark:text-gray-300">Compliance Audit Center</h3>
                        <p className="text-sm max-w-md mx-auto mt-2">
                            Select a timeframe on the top right, then click "Run AI Compliance Audit" to evaluate your data against ISO and OSHA standards.
                        </p>
                    </div>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default ComplianceView;