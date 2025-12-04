
import React, { useState, useMemo } from 'react';
import { ReportData } from '../types';
import { LayoutDashboard, TrendingUp, Activity, BarChart3, PieChart, CheckCircle, Clock, AlertTriangle, Sparkles, Loader2, X, CalendarRange, Search, SearchX, BrainCircuit, BookOpen } from 'lucide-react';
import { generateDashboardInsights, generateQuickActions } from '../services/geminiService';

interface DashboardViewProps {
  reports: Record<string, ReportData>;
}

// --- Helper functions for binary search ---
// Find the index of the first element >= target
const findLowerBoundIndex = (arr: string[], target: string): number => {
  let low = 0;
  let high = arr.length;
  while (low < high) {
    const mid = Math.floor(low + (high - low) / 2);
    if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
};

// Find the index of the first element > target
const findUpperBoundIndex = (arr: string[], target: string): number => {
  let low = 0;
  let high = arr.length;
  while (low < high) {
    const mid = Math.floor(low + (high - low) / 2);
    if (arr[mid] <= target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
};

const DashboardView: React.FC<DashboardViewProps> = ({ reports }) => {
  // Default to current month
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const [dateRange, setDateRange] = useState({ start: firstDay, end: lastDay });
  const [appliedRange, setAppliedRange] = useState({ start: firstDay, end: lastDay });
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [insightsResult, setInsightsResult] = useState<string | null>(null);
  const [showStrategyModal, setShowStrategyModal] = useState(false);

  // New Quick Actions State
  const [quickActions, setQuickActions] = useState<string[] | null>(null);
  const [loadingActions, setLoadingActions] = useState(false);

  // Pre-sort all available report dates once. This acts as our searchable index.
  const sortedDates = useMemo(() => {
    return Object.keys(reports).sort();
  }, [reports]);

  // --- Optimized Filtering Logic ---
  const filteredData = useMemo(() => {
    const { start, end } = appliedRange;
    
    // Use binary search on the sorted "index" to find the slice of relevant dates.
    // This is significantly faster (O(log n)) than iterating over all dates (O(n)).
    const startIndex = findLowerBoundIndex(sortedDates, start);
    const endIndex = findUpperBoundIndex(sortedDates, end); // This finds index of first element > end date

    const matchingDates = sortedDates.slice(startIndex, endIndex);

    // Map only the relevant slice of dates to their full report data.
    return matchingDates.map(date => ({ isoDate: date, ...reports[date] }));
  }, [reports, appliedRange, sortedDates]);

  const hasData = filteredData.length > 0;

  // --- Metric Calculations ---
  const metrics = useMemo(() => {
    let totalMain = 0;
    let totalClosed = 0;
    let totalPending = 0;
    let totalScheduled = 0;
    let totalOnHold = 0;
    let totalHours = 0;
    let totalIncidents = 0;

    filteredData.forEach(report => {
      totalMain += report.mainTickets.length;
      
      // Batch process main tickets
      for (const t of report.mainTickets) {
        const status = t.status.toLowerCase();
        if (status === 'closed' || status === 'resolved') totalClosed++;
        else if (status === 'scheduled') totalScheduled++;
        else if (status.includes('hold')) totalOnHold++;

        // Incident heuristics
        const itemLower = t.item.toLowerCase();
        if (itemLower.includes('leak') || itemLower.includes('broken') || itemLower.includes('error') || itemLower.includes('fire') || itemLower.includes('spark')) {
          totalIncidents++;
        }

        // Duration summing
        if (t.duration) {
          const durLower = t.duration.toLowerCase();
          if (durLower.includes('minute')) {
            totalHours += parseInt(t.duration) / 60;
          } else if (durLower.includes('hour')) {
            totalHours += parseInt(t.duration);
          }
        }
      }

      totalPending += report.pendingTickets.length;
    });

    return {
      totalMain,
      totalClosed,
      totalPending,
      totalScheduled,
      totalOnHold,
      totalHours: totalHours.toFixed(1),
      totalIncidents,
      completionRate: totalMain > 0 ? ((totalClosed / totalMain) * 100).toFixed(1) : '0'
    };
  }, [filteredData]);

  // For AI Insights context, we need minimal data about trend and technician to pass to LLM, even if not displaying charts here.
  const { pivotData, stackedData } = useMemo(() => {
      // Simplified calculation just for AI Context
      const technicianMap: Record<string, { total: number, closed: number }> = {};
      const timeMap: Record<string, { label: string, closed: number, active: number }> = {};

      filteredData.forEach(report => {
          const isoDate = (report as any).isoDate;
          const d = new Date(isoDate);
          // Simplified labeling
          const timeLabel = `${d.getDate()}/${d.getMonth()+1}`;
          
          if (!timeMap[timeLabel]) timeMap[timeLabel] = { label: timeLabel, closed: 0, active: 0 };

          [...report.mainTickets, ...report.pendingTickets].forEach(t => {
              const assignee = t.assignee?.trim() || 'Unassigned';
              if (!technicianMap[assignee]) technicianMap[assignee] = { total: 0, closed: 0 };
              technicianMap[assignee].total++;
              const s = t.status?.toLowerCase() || '';
              if (s.includes('closed')) {
                  technicianMap[assignee].closed++;
                  timeMap[timeLabel].closed++;
              } else {
                  timeMap[timeLabel].active++;
              }
          });
      });
      
      return {
          pivotData: Object.keys(technicianMap).map(k => ({ name: k, ...technicianMap[k] })),
          stackedData: Object.values(timeMap)
      };
  }, [filteredData]);


  const handleGenerateInsights = async () => {
    setIsAnalyzing(true);
    setInsightsResult(null);
    const rangeDescription = `From ${appliedRange.start} to ${appliedRange.end}`;
    // Pass simplified data to keep AI working
    const result = await generateDashboardInsights(metrics, stackedData, pivotData, rangeDescription);
    setInsightsResult(result);
    setIsAnalyzing(false);
  };

  const handleGenerateActions = async () => {
      setLoadingActions(true);
      const actions = await generateQuickActions(metrics);
      setQuickActions(actions);
      setLoadingActions(false);
  };

  const applyFilter = () => {
      setAppliedRange({ ...dateRange });
  };

  return (
    <div className="max-w-[1200px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-8">
      
      {/* Header & Filter */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <LayoutDashboard className="text-blue-500" /> Executive Dashboard
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Performance analytics from <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{appliedRange.start}</span> to <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{appliedRange.end}</span>
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 items-end sm:items-center w-full lg:w-auto">
          
          {/* Date Filter */}
          <div className="flex items-center gap-2 bg-gray-50 dark:bg-neutral-800 p-2 rounded-lg border border-gray-200 dark:border-neutral-700">
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-400 px-1">Date From</span>
                <input 
                  type="date" 
                  value={dateRange.start} 
                  onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                  className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-200 outline-none p-1"
                />
            </div>
            <div className="text-gray-300 dark:text-neutral-600">
                <CalendarRange size={20} />
            </div>
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-400 px-1">Date To</span>
                <input 
                  type="date" 
                  value={dateRange.end} 
                  onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                  className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-200 outline-none p-1"
                />
            </div>
            <button 
                onClick={applyFilter}
                className="ml-2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg shadow transition-colors"
                title="Update Dashboard"
            >
                <Search size={18} />
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 h-full">
              <button 
                onClick={() => setShowStrategyModal(true)}
                className="flex items-center gap-2 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-700 px-4 py-3 rounded-lg font-bold shadow-sm transition-all text-sm whitespace-nowrap h-full"
                title="View Strategic Framework"
              >
                <BrainCircuit size={18} className="text-orange-500" />
                <span className="hidden sm:inline">Strategy Model</span>
              </button>
              <button 
                onClick={handleGenerateInsights}
                disabled={isAnalyzing || !hasData}
                className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white px-5 py-3 rounded-lg font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm whitespace-nowrap h-full"
              >
                {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                {isAnalyzing ? 'Thinking...' : 'AI Briefing'}
              </button>
          </div>
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center min-h-[400px] bg-white dark:bg-neutral-900 rounded-xl border-2 border-dashed border-gray-300 dark:border-neutral-700 p-8 text-center animate-in fade-in zoom-in-95 duration-300">
           <div className="w-20 h-20 bg-gray-100 dark:bg-neutral-800 rounded-full flex items-center justify-center mb-6">
              <SearchX size={40} className="text-gray-400 dark:text-gray-500" />
           </div>
           <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">No Report Data Available</h3>
           <p className="text-gray-500 dark:text-gray-400 max-w-md">
             There are no daily reports found between <span className="font-mono text-gray-700 dark:text-gray-300">{appliedRange.start}</span> and <span className="font-mono text-gray-700 dark:text-gray-300">{appliedRange.end}</span>.
           </p>
           <div className="flex gap-4 mt-6">
              <button 
                onClick={() => {
                   const allDates = Object.keys(reports).sort();
                   if (allDates.length > 0) {
                      const start = allDates[0];
                      const end = allDates[allDates.length - 1];
                      setDateRange({ start, end });
                      setAppliedRange({ start, end });
                   } else {
                       alert("No reports in database at all. Please create or import data first.");
                   }
                }}
                className="text-sm bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                 View All Time
              </button>
           </div>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Total Tickets</p>
                  <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-1">{metrics.totalMain}</h3>
                </div>
                <TrendingUp className="text-blue-100 dark:text-blue-900" size={32} />
              </div>
              <p className="text-xs text-blue-500 mt-2 font-medium">In selected range</p>
            </div>

            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm border-l-4 border-emerald-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Completion Rate</p>
                  <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-1">{metrics.completionRate}%</h3>
                </div>
                <CheckCircle className="text-emerald-100 dark:text-emerald-900" size={32} />
              </div>
              <p className="text-xs text-gray-400 mt-2 font-medium">{metrics.totalClosed} Resolved</p>
            </div>

            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm border-l-4 border-orange-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Active Pending</p>
                  <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-1">{metrics.totalPending}</h3>
                </div>
                <Clock className="text-orange-100 dark:text-orange-900" size={32} />
              </div>
              <p className="text-xs text-orange-500 mt-2 font-medium">Requires attention</p>
            </div>

            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm border-l-4 border-indigo-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Work Hours</p>
                  <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-1">{metrics.totalHours}</h3>
                </div>
                <Activity className="text-indigo-100 dark:text-indigo-900" size={32} />
              </div>
              <p className="text-xs text-gray-400 mt-2 font-medium">Man-hours utilized</p>
            </div>

            <div className="bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm border-l-4 border-red-500">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Safety Incidents</p>
                  <h3 className="text-3xl font-black text-gray-800 dark:text-white mt-1">{metrics.totalIncidents}</h3>
                </div>
                <AlertTriangle className="text-red-100 dark:text-red-900" size={32} />
              </div>
              <p className="text-xs text-red-500 mt-2 font-medium">Critical attention needed</p>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Status Distribution */}
              <div className="lg:col-span-2 bg-white dark:bg-neutral-800 p-6 rounded-xl shadow-sm min-h-[300px]">
                    <h3 className="font-bold text-gray-700 dark:text-gray-200 mb-6 flex items-center gap-2">
                      <PieChart size={18}/> Global Status Distribution
                    </h3>
                    <div className="space-y-6">
                        {/* Status Bars */}
                        <div className="group">
                            <div className="flex justify-between text-xs font-bold mb-1 dark:text-gray-300">
                                <span className="flex items-center gap-1 group-hover:text-green-600 transition-colors"><div className="w-2 h-2 bg-green-500 rounded-full"></div> Closed</span>
                                <span>{metrics.completionRate}% ({metrics.totalClosed})</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-neutral-700 rounded-full h-2">
                                <div className="bg-green-500 h-2 rounded-full transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(34,197,94,0.5)]" style={{ width: `${metrics.completionRate}%` }}></div>
                            </div>
                        </div>

                        <div className="group">
                            <div className="flex justify-between text-xs font-bold mb-1 dark:text-gray-300">
                                <span className="flex items-center gap-1 group-hover:text-blue-500 transition-colors"><div className="w-2 h-2 bg-blue-500 rounded-full"></div> Scheduled</span>
                                <span>{metrics.totalMain > 0 ? ((metrics.totalScheduled/metrics.totalMain)*100).toFixed(1) : 0}% ({metrics.totalScheduled})</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-neutral-700 rounded-full h-2">
                                <div className="bg-blue-500 h-2 rounded-full transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{ width: `${metrics.totalMain > 0 ? ((metrics.totalScheduled/metrics.totalMain)*100).toFixed(1) : 0}%` }}></div>
                            </div>
                        </div>

                        <div className="group">
                            <div className="flex justify-between text-xs font-bold mb-1 dark:text-gray-300">
                                <span className="flex items-center gap-1 group-hover:text-yellow-500 transition-colors"><div className="w-2 h-2 bg-yellow-400 rounded-full"></div> On Hold</span>
                                <span>{metrics.totalMain > 0 ? ((metrics.totalOnHold/metrics.totalMain)*100).toFixed(1) : 0}% ({metrics.totalOnHold})</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-neutral-700 rounded-full h-2">
                                <div className="bg-yellow-400 h-2 rounded-full transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(250,204,21,0.5)]" style={{ width: `${metrics.totalMain > 0 ? ((metrics.totalOnHold/metrics.totalMain)*100).toFixed(1) : 0}%` }}></div>
                            </div>
                        </div>
                        
                        <div className="group">
                            <div className="flex justify-between text-xs font-bold mb-1 dark:text-gray-300">
                                <span className="flex items-center gap-1 group-hover:text-red-500 transition-colors"><div className="w-2 h-2 bg-red-500 rounded-full"></div> Critical Incidents</span>
                                <span>{metrics.totalMain > 0 ? ((metrics.totalIncidents/metrics.totalMain)*100).toFixed(1) : 0}% ({metrics.totalIncidents})</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-neutral-700 rounded-full h-2">
                                <div className="bg-red-500 h-2 rounded-full transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(239,68,68,0.5)]" style={{ width: `${metrics.totalMain > 0 ? ((metrics.totalIncidents/metrics.totalMain)*100).toFixed(1) : 0}%` }}></div>
                            </div>
                        </div>
                    </div>
              </div>

              {/* AI Quick Actions */}
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg flex flex-col">
                  <h3 className="font-bold text-lg flex items-center gap-2 mb-4">
                      <Sparkles size={20} className="text-yellow-300" /> AI Priority Actions
                  </h3>
                  <div className="flex-1 space-y-3">
                      {loadingActions ? (
                          <div className="flex items-center gap-2 text-white/80 animate-pulse"><Loader2 size={16} className="animate-spin" /> Analyzing metrics...</div>
                      ) : quickActions ? (
                          quickActions.map((action, i) => (
                              <div key={i} className="bg-white/10 backdrop-blur-sm p-3 rounded-lg border border-white/20 text-sm font-medium animate-in fade-in slide-in-from-right-4" style={{ animationDelay: `${i*100}ms` }}>
                                  {action}
                              </div>
                          ))
                      ) : (
                          <div className="text-white/70 text-sm italic">
                              Generate actions to see rapid, AI-driven recommendations based on current KPIs.
                          </div>
                      )}
                  </div>
                  <button 
                      onClick={handleGenerateActions}
                      disabled={loadingActions}
                      className="mt-6 w-full bg-white text-indigo-600 py-2.5 rounded-lg font-bold hover:bg-indigo-50 transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                      {loadingActions ? 'Thinking...' : quickActions ? 'Refresh Actions' : 'Generate Actions'}
                  </button>
              </div>
          </div>
        </>
      )}

      {/* Strategic Model Modal */}
      {showStrategyModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl w-full max-w-2xl shadow-2xl border border-orange-200 dark:border-neutral-800 overflow-hidden">
                <div className="bg-orange-600 p-6 flex justify-between items-center text-white">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <BrainCircuit size={24} /> Strategic Facility Management Model
                    </h2>
                    <button onClick={() => setShowStrategyModal(false)} className="hover:bg-white/20 p-1 rounded-full transition-colors"><X size={24} /></button>
                </div>
                <div className="p-8">
                    <div className="mb-6 bg-orange-50 dark:bg-orange-900/10 p-4 rounded-xl border border-orange-100 dark:border-orange-900/30">
                        <h3 className="text-lg font-bold text-orange-800 dark:text-orange-200 mb-2">The Central Nervous System Concept</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                            Managers must view the Helpdesk not merely as a "Complaint Box," but as the <strong>Central Nervous System</strong> of the facility. Every ticket is a sensory input that signals the health of the building's infrastructure.
                        </p>
                    </div>

                    <h3 className="text-md font-bold text-gray-800 dark:text-gray-200 mb-4 uppercase tracking-wider text-center">The PDCA Cycle</h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
                            <div className="text-xs font-bold text-blue-600 mb-1 uppercase">1. Plan</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Establish objectives and processes (PM Schedules, SOPs) based on historical data.</p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
                            <div className="text-xs font-bold text-green-600 mb-1 uppercase">2. Do</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Implement the plan. Technicians execute tickets and log data accurately.</p>
                        </div>
                        <div className="p-4 bg-orange-100 dark:bg-orange-900/20 rounded-lg border-2 border-orange-200 dark:border-orange-800">
                            <div className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-1 uppercase flex items-center gap-1">3. Check <Activity size={12}/></div>
                            <p className="text-xs text-gray-800 dark:text-gray-200 font-medium">
                                Monitor and measure processes against policies. <br/>
                                <span className="italic block mt-1">"The Check phase is impossible without the data entered in this system."</span>
                            </p>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
                            <div className="text-xs font-bold text-purple-600 mb-1 uppercase">4. Act</div>
                            <p className="text-xs text-gray-600 dark:text-gray-400">Take actions to continually improve performance based on the "Check" analysis.</p>
                        </div>
                    </div>

                    <div className="mt-8 text-center">
                        <button 
                            onClick={() => setShowStrategyModal(false)}
                            className="bg-gray-900 dark:bg-white text-white dark:text-black px-6 py-2 rounded-lg font-bold hover:opacity-90 transition-opacity"
                        >
                            Got it
                        </button>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* AI Insights Modal */}
      {insightsResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-700 overflow-hidden">
             
             {/* Modal Header */}
             <div className="p-6 border-b dark:border-neutral-800 flex justify-between items-center bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20">
               <div>
                 <h2 className="text-xl font-bold text-violet-900 dark:text-violet-300 flex items-center gap-2">
                   <Sparkles size={20} className="text-violet-600 dark:text-violet-400"/> Executive Briefing
                 </h2>
                 <p className="text-xs text-violet-700 dark:text-violet-400 font-medium uppercase tracking-wide mt-1">
                   AI Strategic Analysis • {appliedRange.start} to {appliedRange.end}
                 </p>
               </div>
               <button onClick={() => setInsightsResult(null)} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                 <X size={24} className="text-gray-500 dark:text-gray-400" />
               </button>
             </div>
             
             {/* Modal Content */}
             <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                <div className="prose prose-sm max-w-none dark:prose-invert">
                    {insightsResult.split('\n').map((line, i) => (
                        <div key={i}>
                          {line.startsWith('#') ? (
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white mt-6 mb-3 border-b border-gray-100 dark:border-neutral-800 pb-2">
                              {line.replace(/#/g, '')}
                            </h3>
                          ) : line.trim().startsWith('-') || line.trim().startsWith('*') ? (
                            <li className="ml-4 text-gray-700 dark:text-gray-300 my-2 leading-relaxed">
                              {line.replace(/^[-*]\s/, '')}
                            </li>
                          ) : (
                            <p className="mb-3 leading-relaxed text-gray-600 dark:text-gray-300">
                              {line.split(/(\*\*.*?\*\*)/).map((part, index) => {
                                if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
                                  return <span key={index} className="font-bold text-gray-900 dark:text-white">{part.slice(2, -2)}</span>;
                                }
                                return <React.Fragment key={index}>{part}</React.Fragment>;
                              })}
                            </p>
                          )}
                        </div>
                    ))}
                </div>
             </div>
             
             {/* Modal Footer */}
             <div className="p-4 border-t dark:border-neutral-800 bg-gray-50 dark:bg-neutral-900/50 flex justify-end">
                <button 
                  onClick={() => setInsightsResult(null)}
                  className="px-6 py-2 bg-gray-900 dark:bg-white text-white dark:text-black font-bold rounded-lg hover:opacity-90 transition-opacity"
                >
                  Close Briefing
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardView;
