
import React, { useState, useMemo } from 'react';
import { ReportData, DashboardTimeframe } from '../types';
import { analyzeEmployeePerformance } from '../services/geminiService';
import { User, Award, Clock, CheckCircle, BarChart, Calendar, Briefcase, Star, Loader2, TrendingUp, AlertCircle } from 'lucide-react';

interface EmployeeKPIViewProps {
  reports: Record<string, ReportData>;
}

const EmployeeKPIView: React.FC<EmployeeKPIViewProps> = ({ reports }) => {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('monthly');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  // --- 1. Extract Unique Technician Names ---
  const technicians = useMemo(() => {
    const techSet = new Set<string>();
    Object.values(reports).forEach(r => {
      // From Metrics Table
      r.techTeamMetrics.forEach(t => {
        if (t.name && t.name !== '-') techSet.add(t.name.trim());
      });
      // From Assignees (Fallback if metrics missing)
      [...r.mainTickets, ...r.collabTickets, ...r.pendingTickets].forEach(t => {
         if (t.assignee && t.assignee !== '-') techSet.add(t.assignee.trim());
      });
    });
    return Array.from(techSet).sort();
  }, [reports]);

  // Set default selection if empty
  useMemo(() => {
    if (!selectedEmployee && technicians.length > 0) {
      setSelectedEmployee(technicians[0]);
    }
  }, [technicians]);


  // --- 2. Filter Data by Timeframe ---
  const filteredReports = useMemo(() => {
    const today = new Date('2025-11-20'); // Reference
    const dates = Object.keys(reports).sort();

    return dates.filter(dateStr => {
      const d = new Date(dateStr);
      switch (timeframe) {
        case 'daily': return dateStr === '2025-11-20';
        case 'weekly': {
          const day = today.getDay();
          const diff = today.getDate() - day + (day === 0 ? -6 : 1); 
          const monday = new Date(today);
          monday.setDate(diff);
          monday.setHours(0,0,0,0);
          return d >= monday && d <= today;
        }
        case 'monthly': return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
        case 'quarterly': {
          const currentQuarter = Math.floor((today.getMonth() + 3) / 3);
          const dateQuarter = Math.floor((d.getMonth() + 3) / 3);
          return currentQuarter === dateQuarter && d.getFullYear() === today.getFullYear();
        }
        case 'yearly': return d.getFullYear() === today.getFullYear();
        default: return true;
      }
    }).map(date => reports[date]);
  }, [reports, timeframe]);

  // --- 3. Aggregate Employee Metrics ---
  const employeeMetrics = useMemo(() => {
    if (!selectedEmployee) return null;

    let totalTickets = 0;
    let mainCount = 0;
    let collabCount = 0;
    let pendingCount = 0;
    let closedCount = 0;
    let onHoldCount = 0;
    let totalMinutes = 0;
    let relatedTickets: any[] = [];

    const normName = selectedEmployee.toLowerCase();

    filteredReports.forEach(r => {
      // Filter tickets assigned to this employee
      const main = r.mainTickets.filter(t => t.assignee?.toLowerCase().includes(normName));
      const collab = r.collabTickets.filter(t => t.assignee?.toLowerCase().includes(normName) || t.collab?.toLowerCase().includes(normName));
      const pending = r.pendingTickets.filter(t => t.assignee?.toLowerCase().includes(normName));
      const projects = r.upcomingProjects.filter(t => t.assignee?.toLowerCase().includes(normName));

      mainCount += main.length;
      collabCount += collab.length;
      pendingCount += pending.length;

      const combined = [...main, ...collab, ...pending, ...projects];
      relatedTickets = [...relatedTickets, ...combined];

      combined.forEach(t => {
        // Status Counts
        const status = t.status?.toLowerCase() || '';
        if (status.includes('closed') || status.includes('resolved') || status.includes('done')) closedCount++;
        if (status.includes('hold') || status.includes('pending')) onHoldCount++;

        // Duration Calc
        const dur = t.duration?.toLowerCase() || '';
        if (dur.includes('minute')) {
           const mins = parseInt(dur.replace(/[^0-9]/g, '')) || 0;
           totalMinutes += mins;
        } else if (dur.includes('hour')) {
           const hrs = parseInt(dur.replace(/[^0-9]/g, '')) || 0;
           totalMinutes += (hrs * 60);
        }
      });
    });

    totalTickets = mainCount + collabCount + pendingCount;
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const formattedTime = `${hours}h ${mins}m`;
    const completionRate = totalTickets > 0 ? ((closedCount / totalTickets) * 100).toFixed(1) : '0';

    return {
      totalTickets,
      mainCount,
      collabCount,
      pendingCount,
      closedCount,
      onHoldCount,
      formattedTime,
      completionRate,
      relatedTickets
    };
  }, [filteredReports, selectedEmployee]);


  // --- 4. AI Analysis Handler ---
  const handleAIReview = async () => {
    if (!employeeMetrics || !selectedEmployee) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);

    const result = await analyzeEmployeePerformance(
      selectedEmployee, 
      {
        totalTickets: employeeMetrics.totalTickets,
        completionRate: employeeMetrics.completionRate,
        workHours: employeeMetrics.formattedTime,
        statusBreakdown: {
          main: employeeMetrics.mainCount,
          collab: employeeMetrics.collabCount,
          pending: employeeMetrics.pendingCount
        }
      },
      employeeMetrics.relatedTickets
    );
    
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };


  return (
    <div className="max-w-[1200px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <User className="text-blue-500" /> Employee KPI Analysis
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Individual performance tracking and workload analysis.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <select 
            value={selectedEmployee}
            onChange={(e) => { setSelectedEmployee(e.target.value); setAnalysisResult(null); }}
            className="px-4 py-2 rounded-lg bg-white dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 text-gray-800 dark:text-white font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          >
             {technicians.map(t => <option key={t} value={t}>{t}</option>)}
          </select>

          <div className="flex bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg border border-gray-200 dark:border-neutral-700">
            {(['weekly', 'monthly', 'quarterly', 'yearly'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide transition-all ${
                  timeframe === t 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {employeeMetrics && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           
           {/* Profile & Main Stats */}
           <div className="lg:col-span-1 space-y-6">
              
              {/* Profile Card */}
              <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-neutral-800 text-center relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-full h-20 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
                 <div className="relative z-10 w-24 h-24 bg-white dark:bg-neutral-800 rounded-full mx-auto -mt-2 border-4 border-white dark:border-neutral-900 flex items-center justify-center text-3xl font-bold text-blue-600 shadow-md">
                    {selectedEmployee.charAt(0)}
                 </div>
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-3">{selectedEmployee}</h3>
                 <p className="text-sm text-gray-500 dark:text-gray-400">Technician / Support</p>
                 
                 <div className="mt-6 flex justify-center gap-4">
                    <div className="text-center">
                       <div className="text-2xl font-black text-gray-800 dark:text-white">{employeeMetrics.totalTickets}</div>
                       <div className="text-xs text-gray-500 uppercase font-bold">Total Jobs</div>
                    </div>
                    <div className="w-px bg-gray-200 dark:bg-neutral-700"></div>
                    <div className="text-center">
                       <div className="text-2xl font-black text-emerald-500">{employeeMetrics.completionRate}%</div>
                       <div className="text-xs text-gray-500 uppercase font-bold">Success Rate</div>
                    </div>
                 </div>
              </div>

              {/* Work Breakdown */}
              <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-neutral-800">
                  <h4 className="font-bold text-gray-700 dark:text-gray-200 mb-4 flex items-center gap-2">
                     <Briefcase size={18} /> Work Breakdown
                  </h4>
                  <div className="space-y-4">
                     <div>
                        <div className="flex justify-between text-sm mb-1">
                           <span className="text-gray-600 dark:text-gray-400">Main Tickets</span>
                           <span className="font-bold text-gray-900 dark:text-white">{employeeMetrics.mainCount}</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                           <div className="bg-blue-500 h-full rounded-full" style={{ width: `${(employeeMetrics.mainCount / (employeeMetrics.totalTickets || 1)) * 100}%` }}></div>
                        </div>
                     </div>
                     <div>
                        <div className="flex justify-between text-sm mb-1">
                           <span className="text-gray-600 dark:text-gray-400">Collaborations</span>
                           <span className="font-bold text-gray-900 dark:text-white">{employeeMetrics.collabCount}</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                           <div className="bg-purple-500 h-full rounded-full" style={{ width: `${(employeeMetrics.collabCount / (employeeMetrics.totalTickets || 1)) * 100}%` }}></div>
                        </div>
                     </div>
                     <div>
                        <div className="flex justify-between text-sm mb-1">
                           <span className="text-gray-600 dark:text-gray-400">Pending Issues</span>
                           <span className="font-bold text-gray-900 dark:text-white">{employeeMetrics.pendingCount}</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                           <div className="bg-orange-500 h-full rounded-full" style={{ width: `${(employeeMetrics.pendingCount / (employeeMetrics.totalTickets || 1)) * 100}%` }}></div>
                        </div>
                     </div>
                  </div>
              </div>
              
              {/* Hours Logged */}
              <div className="bg-indigo-900 text-white rounded-xl p-6 shadow-lg flex items-center justify-between">
                  <div>
                     <p className="text-indigo-200 text-xs uppercase font-bold mb-1">Total Work Hours</p>
                     <h3 className="text-3xl font-black">{employeeMetrics.formattedTime}</h3>
                  </div>
                  <Clock size={40} className="text-indigo-400" />
              </div>

           </div>

           {/* Detailed Analysis & AI */}
           <div className="lg:col-span-2 space-y-6">
              
              {/* Recent Activity Table */}
              <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                 <div className="p-4 bg-gray-50 dark:bg-neutral-800 border-b border-gray-100 dark:border-neutral-700 flex justify-between items-center">
                    <h4 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                       <Calendar size={18} /> Recent Activity ({timeframe})
                    </h4>
                    <span className="text-xs text-gray-500">{employeeMetrics.relatedTickets.length} records found</span>
                 </div>
                 <div className="max-h-[300px] overflow-y-auto">
                    <table className="w-full text-sm text-left">
                       <thead className="bg-gray-50 dark:bg-neutral-950 text-xs uppercase text-gray-500 sticky top-0">
                          <tr>
                             <th className="px-4 py-2">Item</th>
                             <th className="px-4 py-2">Status</th>
                             <th className="px-4 py-2">Duration</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                          {employeeMetrics.relatedTickets.slice(0, 10).map((t, i) => (
                             <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                                <td className="px-4 py-2 font-medium text-gray-800 dark:text-gray-200 truncate max-w-[200px]" title={t.item}>{t.item}</td>
                                <td className="px-4 py-2">
                                   <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      t.status?.toLowerCase().includes('closed') ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                      t.status?.toLowerCase().includes('hold') ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                   }`}>
                                      {t.status}
                                   </span>
                                </td>
                                <td className="px-4 py-2 text-gray-500 dark:text-gray-400 text-xs">{t.duration}</td>
                             </tr>
                          ))}
                          {employeeMetrics.relatedTickets.length === 0 && (
                             <tr>
                                <td colSpan={3} className="px-4 py-8 text-center text-gray-400 italic">No activity recorded for this period.</td>
                             </tr>
                          )}
                       </tbody>
                    </table>
                 </div>
              </div>

              {/* AI Performance Review */}
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-neutral-900 dark:to-indigo-950/20 rounded-xl border border-indigo-100 dark:border-indigo-900/30 shadow-sm p-6">
                 <div className="flex justify-between items-center mb-6">
                    <div>
                       <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                          <Star className="text-amber-500 fill-amber-500" size={20} /> AI Performance Review
                       </h3>
                       <p className="text-sm text-indigo-700 dark:text-indigo-400 mt-1">
                          Automated evaluation based on ticket volume, complexity, and efficiency.
                       </p>
                    </div>
                    <button 
                       onClick={handleAIReview}
                       disabled={isAnalyzing}
                       className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                       {isAnalyzing ? <Loader2 className="animate-spin" size={16} /> : <TrendingUp size={16} />}
                       {isAnalyzing ? 'Analyzing...' : 'Generate Review'}
                    </button>
                 </div>

                 {analysisResult ? (
                    <div className="bg-white dark:bg-black/40 rounded-lg p-6 border border-indigo-100 dark:border-neutral-800 animate-in fade-in duration-500">
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                           {analysisResult.split('\n').map((line, i) => (
                              <div key={i} className="mb-2">
                                 {line.startsWith('#') ? (
                                    <h4 className="font-bold text-indigo-800 dark:text-indigo-300 mt-4 border-b border-indigo-50 dark:border-neutral-800 pb-1">{line.replace(/#/g, '')}</h4>
                                 ) : line.trim().startsWith('*') ? (
                                    <li className="ml-4 text-gray-700 dark:text-gray-300">{line.replace(/\*/g, '')}</li>
                                 ) : (
                                    <p className="text-gray-600 dark:text-gray-300">{line}</p>
                                 )}
                              </div>
                           ))}
                        </div>
                    </div>
                 ) : (
                    <div className="border-2 border-dashed border-indigo-200 dark:border-neutral-700 rounded-lg p-8 flex flex-col items-center justify-center text-center text-indigo-300 dark:text-neutral-600">
                       <Award size={48} className="mb-2 opacity-50" />
                       <p>Click "Generate Review" to let AI analyze {selectedEmployee}'s performance.</p>
                    </div>
                 )}
              </div>

           </div>
        </div>
      )}

    </div>
  );
};

export default EmployeeKPIView;
