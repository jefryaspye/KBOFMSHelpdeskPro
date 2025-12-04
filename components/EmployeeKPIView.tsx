import React, { useState, useMemo } from 'react';
import { ReportData, DashboardTimeframe } from '../types';
import { analyzeEmployeePerformance } from '../services/geminiService';
import { 
  User, 
  Award, 
  Clock, 
  CheckCircle, 
  BarChart2, 
  Calendar, 
  Briefcase, 
  Star, 
  Loader2, 
  TrendingUp, 
  AlertCircle,
  Zap,
  Target,
  Users,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

interface EmployeeKPIViewProps {
  reports: Record<string, ReportData>;
}

// Helper to parse duration strings into minutes
const parseDurationToMinutes = (durationStr: string): number => {
    if (!durationStr) return 0;
    const lower = durationStr.toLowerCase();
    let minutes = 0;
    
    // Simple regex parsing for "2 Hours", "30m", "1h 30m"
    const hoursMatch = lower.match(/(\d+)\s*h/);
    const minsMatch = lower.match(/(\d+)\s*m/);
    
    if (hoursMatch) minutes += parseInt(hoursMatch[1]) * 60;
    if (minsMatch) minutes += parseInt(minsMatch[1]);
    
    // Fallback for simple numbers assuming minutes if < 10, else hours? 
    // Stick to explicit units or simple heuristic
    if (!hoursMatch && !minsMatch) {
        if (lower.includes('hour')) minutes += (parseInt(durationStr.replace(/\D/g, '')) || 0) * 60;
        else minutes += parseInt(durationStr.replace(/\D/g, '')) || 0;
    }
    
    return minutes;
};

const EmployeeKPIView: React.FC<EmployeeKPIViewProps> = ({ reports }) => {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [timeframe, setTimeframe] = useState<DashboardTimeframe>('monthly');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  // --- 1. Extract Unique Technician Names ---
  const technicians = useMemo(() => {
    const techSet = new Set<string>();
    Object.values(reports).forEach((r: ReportData) => {
      r.techTeamMetrics.forEach(t => {
        if (t.name && t.name !== '-') techSet.add(t.name.trim());
      });
      [...r.mainTickets, ...r.collabTickets, ...r.pendingTickets].forEach(t => {
         if (t.assignee && t.assignee !== '-' && t.assignee !== 'Unassigned') techSet.add(t.assignee.trim());
      });
    });
    return Array.from(techSet).sort();
  }, [reports]);

  // Default selection
  useMemo(() => {
    if (!selectedEmployee && technicians.length > 0) {
      setSelectedEmployee(technicians[0]);
    }
  }, [technicians]);

  // --- 2. Filter Reports by Timeframe ---
  const filteredReports = useMemo(() => {
    const today = new Date(); 
    // Use real date filtering based on report Date string
    return Object.values(reports).filter((report: ReportData) => {
        // Parse "DD/MM/YYYY" to Date
        const parts = report.date.split('/');
        if (parts.length !== 3) return false;
        const rDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
        
        switch (timeframe) {
            case 'daily': 
                return rDate.toDateString() === today.toDateString();
            case 'weekly': {
                const day = today.getDay();
                const diff = today.getDate() - day + (day === 0 ? -6 : 1); 
                const monday = new Date(today);
                monday.setDate(diff);
                monday.setHours(0,0,0,0);
                return rDate >= monday && rDate <= today;
            }
            case 'monthly': return rDate.getMonth() === today.getMonth() && rDate.getFullYear() === today.getFullYear();
            case 'quarterly': {
                const currentQuarter = Math.floor((today.getMonth() + 3) / 3);
                const dateQuarter = Math.floor((rDate.getMonth() + 3) / 3);
                return currentQuarter === dateQuarter && rDate.getFullYear() === today.getFullYear();
            }
            case 'yearly': return rDate.getFullYear() === today.getFullYear();
            default: return true;
        }
    });
  }, [reports, timeframe]);

  // --- 3. Analytics Engine ---
  const analytics = useMemo(() => {
    const stats = {
        employee: {
            totalTickets: 0,
            closed: 0,
            pending: 0,
            critical: 0,
            totalMinutes: 0,
            categories: {} as Record<string, number>
        },
        team: {
            totalTickets: 0,
            closed: 0,
            totalMinutes: 0,
            activeMembers: 0,
            memberCounts: {} as Record<string, number>
        }
    };

    const relatedTickets: any[] = [];

    filteredReports.forEach(r => {
        const allTickets = [...r.mainTickets, ...r.collabTickets, ...r.pendingTickets, ...r.upcomingProjects];
        
        allTickets.forEach(t => {
            const assignee = t.assignee?.trim() || 'Unassigned';
            const isTarget = assignee.toLowerCase() === selectedEmployee.toLowerCase();
            const status = t.status?.toLowerCase() || '';
            const isClosed = status.includes('closed') || status.includes('resolved') || status.includes('done');
            const mins = parseDurationToMinutes(t.duration);
            const team = t.team || 'General';

            // Team Aggregation
            if (assignee !== 'Unassigned') {
                stats.team.totalTickets++;
                if (isClosed) {
                    stats.team.closed++;
                    stats.team.totalMinutes += mins;
                }
                stats.team.memberCounts[assignee] = (stats.team.memberCounts[assignee] || 0) + 1;
            }

            // Employee Aggregation
            if (isTarget) {
                relatedTickets.push({ ...t, date: r.date }); // Add date context
                stats.employee.totalTickets++;
                if (isClosed) {
                    stats.employee.closed++;
                    stats.employee.totalMinutes += mins;
                } else {
                    stats.employee.pending++;
                }
                
                // Safely access priority as UpcomingProject doesn't have it
                const priority = (t as any).priority || '';
                if (priority.toLowerCase().includes('critical') || priority.toLowerCase().includes('high')) {
                    stats.employee.critical++;
                }

                stats.employee.categories[team] = (stats.employee.categories[team] || 0) + 1;
            }
        });
    });

    // Calculations
    const teamSize = Math.max(Object.keys(stats.team.memberCounts).length, 1);
    
    const empAvgTime = stats.employee.closed > 0 ? Math.round(stats.employee.totalMinutes / stats.employee.closed) : 0;
    const teamAvgTime = stats.team.closed > 0 ? Math.round(stats.team.totalMinutes / stats.team.closed) : 0;
    
    const empCompletionRate = stats.employee.totalTickets > 0 ? (stats.employee.closed / stats.employee.totalTickets) * 100 : 0;
    const teamCompletionRate = stats.team.totalTickets > 0 ? (stats.team.closed / stats.team.totalTickets) * 100 : 0;

    const avgTicketsPerTech = Math.round(stats.team.totalTickets / teamSize);

    // Efficiency Score (Weighted Calculation)
    // Based on volume vs average, speed vs average, and completion rate
    const volumeScore = (stats.employee.totalTickets / (avgTicketsPerTech || 1)) * 40; // Max 40pts
    const speedScore = teamAvgTime > 0 ? ((teamAvgTime / (empAvgTime || teamAvgTime)) * 30) : 30; // Max 30pts (Higher is better)
    const qualityScore = (empCompletionRate / 100) * 30; // Max 30pts
    
    const efficiencyScore = Math.min(100, Math.round(volumeScore + speedScore + qualityScore));

    return {
        metrics: stats.employee,
        teamAvg: {
            avgTime: teamAvgTime,
            completionRate: teamCompletionRate,
            avgVolume: avgTicketsPerTech
        },
        calculated: {
            avgTime: empAvgTime,
            completionRate: empCompletionRate,
            efficiencyScore,
            formattedTime: `${Math.floor(stats.employee.totalMinutes / 60)}h ${stats.employee.totalMinutes % 60}m`
        },
        relatedTickets,
        sortedCategories: Object.entries(stats.employee.categories).sort((a,b) => b[1] - a[1])
    };

  }, [filteredReports, selectedEmployee]);


  // --- 4. AI Analysis Handler ---
  const handleAIReview = async () => {
    if (!analytics || !selectedEmployee) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);

    const result = await analyzeEmployeePerformance(
      selectedEmployee, 
      {
        kpiScore: analytics.calculated.efficiencyScore,
        totalTickets: analytics.metrics.totalTickets,
        completionRate: analytics.calculated.completionRate.toFixed(1) + '%',
        avgResolutionTime: analytics.calculated.avgTime + ' mins',
        teamComparison: {
            avgVolume: analytics.teamAvg.avgVolume,
            avgTeamResolution: analytics.teamAvg.avgTime
        },
        topSkills: analytics.sortedCategories.slice(0,3).map(c => c[0])
      },
      analytics.relatedTickets
    );
    
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  if (!analytics) return <div>Loading...</div>;

  return (
    <div className="max-w-[1400px] mx-auto bg-gray-50 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6">
      
      {/* Header & Controls */}
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <User className="text-blue-600" /> KPI Analysis Module
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Performance metrics, benchmarking, and AI evaluation.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
             <select 
                value={selectedEmployee}
                onChange={(e) => { setSelectedEmployee(e.target.value); setAnalysisResult(null); }}
                className="pl-10 pr-4 py-2 rounded-lg bg-gray-100 dark:bg-neutral-800 border border-transparent hover:border-gray-300 dark:hover:border-neutral-600 text-gray-800 dark:text-white font-bold outline-none appearance-none cursor-pointer w-48 transition-all"
             >
                {technicians.map(t => <option key={t} value={t}>{t}</option>)}
             </select>
             <User size={16} className="absolute left-3 top-2.5 text-gray-500 pointer-events-none" />
          </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           
           {/* LEFT COLUMN: Profile & Key Stats */}
           <div className="lg:col-span-1 space-y-6">
              
              {/* Efficiency Card */}
              <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-neutral-800 relative overflow-hidden">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase tracking-wider">Efficiency Score</h3>
                        <div className="text-4xl font-black text-gray-800 dark:text-white mt-1">{analytics.calculated.efficiencyScore}</div>
                    </div>
                    <div className={`p-3 rounded-full ${analytics.calculated.efficiencyScore >= 80 ? 'bg-green-100 text-green-600' : analytics.calculated.efficiencyScore >= 60 ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'}`}>
                        <Zap size={24} />
                    </div>
                 </div>
                 
                 {/* Progress Bar */}
                 <div className="w-full bg-gray-100 dark:bg-neutral-800 h-3 rounded-full overflow-hidden mb-2">
                    <div 
                        className={`h-full rounded-full transition-all duration-1000 ${analytics.calculated.efficiencyScore >= 80 ? 'bg-green-500' : analytics.calculated.efficiencyScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                        style={{ width: `${analytics.calculated.efficiencyScore}%` }}
                    ></div>
                 </div>
                 <p className="text-xs text-gray-400">Based on volume, speed & quality vs team avg.</p>
              </div>

              {/* Metric Grid */}
              <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                      <div className="flex items-center gap-2 mb-2 text-blue-600 dark:text-blue-400">
                          <Target size={18} />
                          <span className="text-xs font-bold uppercase">Volume</span>
                      </div>
                      <div className="text-2xl font-bold text-gray-800 dark:text-white">{analytics.metrics.totalTickets}</div>
                      <div className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                          {analytics.metrics.totalTickets >= analytics.teamAvg.avgVolume 
                            ? <ArrowUpRight size={12} className="text-green-500"/> 
                            : <ArrowDownRight size={12} className="text-red-500"/>
                          } 
                          {Math.abs(analytics.metrics.totalTickets - analytics.teamAvg.avgVolume)} vs Team Avg
                      </div>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                      <div className="flex items-center gap-2 mb-2 text-purple-600 dark:text-purple-400">
                          <CheckCircle size={18} />
                          <span className="text-xs font-bold uppercase">Success</span>
                      </div>
                      <div className="text-2xl font-bold text-gray-800 dark:text-white">{analytics.calculated.completionRate.toFixed(0)}%</div>
                      <div className="text-[10px] text-gray-500 mt-1">
                          {analytics.metrics.closed} Closed / {analytics.metrics.totalTickets} Total
                      </div>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                      <div className="flex items-center gap-2 mb-2 text-orange-600 dark:text-orange-400">
                          <Clock size={18} />
                          <span className="text-xs font-bold uppercase">Avg Time</span>
                      </div>
                      <div className="text-2xl font-bold text-gray-800 dark:text-white">{analytics.calculated.avgTime}<span className="text-sm font-normal text-gray-500">m</span></div>
                      <div className="text-[10px] text-gray-500 mt-1">
                          Team Avg: {analytics.teamAvg.avgTime}m
                      </div>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                      <div className="flex items-center gap-2 mb-2 text-red-600 dark:text-red-400">
                          <AlertCircle size={18} />
                          <span className="text-xs font-bold uppercase">Critical</span>
                      </div>
                      <div className="text-2xl font-bold text-gray-800 dark:text-white">{analytics.metrics.critical}</div>
                      <div className="text-[10px] text-gray-500 mt-1">
                          High Priority Items
                      </div>
                  </div>
              </div>

              {/* Category Proficiency */}
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-4 flex items-center gap-2">
                      <Briefcase size={16} /> Category Proficiency
                  </h3>
                  <div className="space-y-3">
                      {analytics.sortedCategories.length > 0 ? analytics.sortedCategories.map(([cat, count], i) => (
                          <div key={cat}>
                              <div className="flex justify-between text-xs mb-1">
                                  <span className="font-medium text-gray-600 dark:text-gray-300">{cat}</span>
                                  <span className="text-gray-500">{count}</span>
                              </div>
                              <div className="w-full bg-gray-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${i === 0 ? 'bg-blue-500' : i === 1 ? 'bg-indigo-500' : 'bg-gray-400'}`} 
                                    style={{ width: `${(count / analytics.metrics.totalTickets) * 100}%` }}
                                  ></div>
                              </div>
                          </div>
                      )) : (
                          <div className="text-xs text-gray-400 italic text-center py-4">No data available</div>
                      )}
                  </div>
              </div>

           </div>

           {/* MIDDLE/RIGHT: Comparisons & AI */}
           <div className="lg:col-span-2 space-y-6">
              
              {/* Comparative Benchmarking */}
              <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-6 flex items-center gap-2">
                      <BarChart2 size={18} /> Team Benchmarking
                  </h3>
                  
                  <div className="space-y-6">
                      {/* Volume Compare */}
                      <div>
                          <div className="flex justify-between text-xs mb-2">
                              <span className="font-bold text-gray-500">Ticket Volume</span>
                              <span className="text-gray-400">Target: {analytics.teamAvg.avgVolume}</span>
                          </div>
                          <div className="relative h-8 bg-gray-100 dark:bg-neutral-800 rounded-full flex items-center px-1">
                              {/* Team Avg Marker */}
                              <div className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10" style={{ left: '50%' }}></div>
                              
                              {/* Employee Bar */}
                              <div 
                                className="h-6 rounded-full bg-blue-500 transition-all duration-1000 flex items-center justify-end pr-2 text-[10px] text-white font-bold"
                                style={{ width: `${Math.min(100, (analytics.metrics.totalTickets / (analytics.teamAvg.avgVolume * 2 || 1)) * 100)}%` }}
                              >
                                  {analytics.metrics.totalTickets}
                              </div>
                          </div>
                          <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                              <span>0</span>
                              <span>Team Avg ({analytics.teamAvg.avgVolume})</span>
                              <span>2x Avg</span>
                          </div>
                      </div>

                      {/* Speed Compare (Inverse is better) */}
                      <div>
                          <div className="flex justify-between text-xs mb-2">
                              <span className="font-bold text-gray-500">Resolution Speed (Lower is Better)</span>
                              <span className="text-gray-400">Avg: {analytics.teamAvg.avgTime}m</span>
                          </div>
                          <div className="relative h-8 bg-gray-100 dark:bg-neutral-800 rounded-full flex items-center px-1">
                              <div className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10" style={{ left: '50%' }}></div>
                              <div 
                                className={`h-6 rounded-full transition-all duration-1000 flex items-center justify-end pr-2 text-[10px] text-white font-bold ${analytics.calculated.avgTime <= analytics.teamAvg.avgTime ? 'bg-emerald-500' : 'bg-orange-500'}`}
                                style={{ width: `${Math.min(100, (analytics.calculated.avgTime / (analytics.teamAvg.avgTime * 2 || 1)) * 100)}%` }}
                              >
                                  {analytics.calculated.avgTime}m
                              </div>
                          </div>
                      </div>
                  </div>
              </div>

              {/* AI Performance Review */}
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-neutral-900 dark:to-indigo-950/20 rounded-xl border border-indigo-100 dark:border-indigo-900/30 shadow-sm p-6 relative overflow-hidden">
                 {/* Decorative BG */}
                 <div className="absolute -right-10 -top-10 text-indigo-100 dark:text-indigo-900/20 opacity-50">
                     <Star size={150} />
                 </div>

                 <div className="relative z-10">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                        <h3 className="text-lg font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                            <Star className="text-amber-500 fill-amber-500" size={20} /> AI Performance Review
                        </h3>
                        <p className="text-sm text-indigo-700 dark:text-indigo-400 mt-1">
                            Automated evaluation based on ticket volume, complexity, and efficiency scores.
                        </p>
                        </div>
                        <button 
                        onClick={handleAIReview}
                        disabled={isAnalyzing}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                        {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <TrendingUp size={18} />}
                        {isAnalyzing ? 'Analyzing...' : 'Generate Review'}
                        </button>
                    </div>

                    {analysisResult ? (
                        <div className="bg-white dark:bg-black/40 rounded-lg p-6 border border-indigo-100 dark:border-neutral-800 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="prose prose-sm max-w-none dark:prose-invert">
                            {analysisResult.split('\n').map((line, i) => (
                                <div key={i} className="mb-2">
                                    {line.startsWith('#') ? (
                                        <h4 className="font-bold text-indigo-800 dark:text-indigo-300 mt-4 border-b border-indigo-50 dark:border-neutral-800 pb-1">{line.replace(/#/g, '')}</h4>
                                    ) : line.trim().startsWith('*') ? (
                                        <li className="ml-4 text-gray-700 dark:text-gray-300">{line.replace(/\*/g, '')}</li>
                                    ) : (
                                        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{line}</p>
                                    )}
                                </div>
                            ))}
                            </div>
                        </div>
                    ) : (
                        <div className="border-2 border-dashed border-indigo-200 dark:border-neutral-700 rounded-lg p-10 flex flex-col items-center justify-center text-center text-indigo-300 dark:text-neutral-600 bg-white/50 dark:bg-black/20">
                        <Award size={48} className="mb-3 opacity-50" />
                        <p className="font-medium">Click "Generate Review" to let AI analyze {selectedEmployee}'s performance.</p>
                        <p className="text-xs mt-1 opacity-70">Uses Gemini Pro for contextual analysis.</p>
                        </div>
                    )}
                 </div>
              </div>

              {/* Recent Activity Table (Compact) */}
              <div className="bg-white dark:bg-neutral-900 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                 <div className="p-4 bg-gray-50 dark:bg-neutral-800 border-b border-gray-100 dark:border-neutral-700 flex justify-between items-center">
                    <h4 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                       <Calendar size={16} /> Recent Activity Log
                    </h4>
                    <span className="text-xs text-gray-500">{analytics.relatedTickets.length} records</span>
                 </div>
                 <div className="max-h-[300px] overflow-y-auto">
                    <table className="w-full text-sm text-left">
                       <thead className="bg-gray-50 dark:bg-neutral-950 text-xs uppercase text-gray-500 sticky top-0">
                          <tr>
                             <th className="px-4 py-2">Date</th>
                             <th className="px-4 py-2">Item</th>
                             <th className="px-4 py-2">Status</th>
                             <th className="px-4 py-2 text-right">Time</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                          {analytics.relatedTickets.slice(0, 10).map((t, i) => (
                             <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                                <td className="px-4 py-2 text-xs text-gray-500">{t.date || '-'}</td>
                                <td className="px-4 py-2 font-medium text-gray-800 dark:text-gray-200 truncate max-w-[150px]" title={t.item}>{t.item}</td>
                                <td className="px-4 py-2">
                                   <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      t.status?.toLowerCase().includes('closed') ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                      t.status?.toLowerCase().includes('hold') ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                   }`}>
                                      {t.status}
                                   </span>
                                </td>
                                <td className="px-4 py-2 text-gray-500 dark:text-gray-400 text-xs text-right">{t.duration || '-'}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>

           </div>
        </div>
    </div>
  );
};

export default EmployeeKPIView;
