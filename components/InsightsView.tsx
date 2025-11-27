
import React, { useState, useMemo } from 'react';
import { ReportData } from '../types';
import { TrendingUp, BarChart3, Table as TableIcon, CalendarRange, Search, BarChart2, BarChart4, SearchX } from 'lucide-react';
import GroupedBarChart from './GroupedBarChart';

interface InsightsViewProps {
  reports: Record<string, ReportData>;
}

const InsightsView: React.FC<InsightsViewProps> = ({ reports }) => {
  // Default to current month
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const [dateRange, setDateRange] = useState({ start: firstDay, end: lastDay });
  const [appliedRange, setAppliedRange] = useState({ start: firstDay, end: lastDay });

  // --- Data Processing Logic (Mirrors Dashboard) ---
  const filteredData = useMemo(() => {
    const availableDates = Object.keys(reports);
    const { start, end } = appliedRange;
    
    const matchingDates = availableDates.filter(date => {
      return date >= start && date <= end;
    });

    return matchingDates.sort().map(date => ({ isoDate: date, ...reports[date] }));
  }, [reports, appliedRange]);

  const hasData = filteredData.length > 0;

  const { pivotData, stackedData } = useMemo(() => {
    const technicianMap: Record<string, { 
      total: number, 
      closed: number, 
      critical: number, 
      hours: number, 
      pending: number,
      details: {
        open: number;
        inProgress: number;
        onHold: number;
        scheduled: number;
        resolved: number;
        closed: number;
      }
    }> = {};
    
    const timeMap: Record<string, { label: string, closed: number, active: number }> = {};

    filteredData.forEach(report => {
        // --- Populate Stacked Chart ---
        const isoDate = (report as any).isoDate;
        const d = new Date(isoDate);
        const rangeDurationDays = (new Date(appliedRange.end).getTime() - new Date(appliedRange.start).getTime()) / (1000 * 3600 * 24);
        
        let timeLabel = '';
        if (rangeDurationDays <= 31) {
           const parts = isoDate.split('-'); // YYYY-MM-DD
           timeLabel = `${parts[2]}/${parts[1]}`; // DD/MM
        } else if (rangeDurationDays <= 365) {
           const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
           timeLabel = months[d.getMonth()];
        } else {
           timeLabel = d.getFullYear().toString();
        }

        if (!timeMap[timeLabel]) timeMap[timeLabel] = { label: timeLabel, closed: 0, active: 0 };

        // --- Process Tickets ---
        const allTickets = [...report.mainTickets, ...report.collabTickets, ...report.pendingTickets];

        for (const t of allTickets) {
            const assignee = t.assignee?.trim() || 'Unassigned';
            if (!technicianMap[assignee]) {
              technicianMap[assignee] = { 
                total: 0, closed: 0, critical: 0, hours: 0, pending: 0,
                details: { open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0 }
              };
            }
            
            technicianMap[assignee].total++;
            const status = t.status?.toLowerCase() || '';
            const priority = t.priority?.toLowerCase() || '';

            if (status.includes('closed') || status.includes('resolved')) {
                technicianMap[assignee].closed++;
                timeMap[timeLabel].closed++;
            } else {
                technicianMap[assignee].pending++;
                timeMap[timeLabel].active++;
            }

            if (status.includes('closed') || status.includes('done')) technicianMap[assignee].details.closed++;
            else if (status.includes('resolved')) technicianMap[assignee].details.resolved++;
            else if (status.includes('scheduled')) technicianMap[assignee].details.scheduled++;
            else if (status.includes('hold') || status.includes('pending')) technicianMap[assignee].details.onHold++;
            else if (status.includes('progress') || status.includes('ongoing')) technicianMap[assignee].details.inProgress++;
            else technicianMap[assignee].details.open++;

            if (priority.includes('critical') || priority.includes('high')) {
                technicianMap[assignee].critical++;
            }

            if (t.duration) {
                if(t.duration.toLowerCase().includes('minute')) {
                   technicianMap[assignee].hours += (parseInt(t.duration) / 60);
                } else if (t.duration.toLowerCase().includes('hour')) {
                   technicianMap[assignee].hours += parseInt(t.duration);
                }
            }
        }
    });

    const pivotArray = Object.keys(technicianMap).map(name => ({
        name,
        ...technicianMap[name],
        completion: technicianMap[name].total > 0 ? Math.round((technicianMap[name].closed / technicianMap[name].total) * 100) : 0
    })).sort((a, b) => b.total - a.total);

    const stackedArray = Object.values(timeMap);

    return { pivotData: pivotArray, stackedData: stackedArray };
  }, [filteredData, appliedRange]);

  const trendLineOverlay = useMemo(() => {
    if (stackedData.length < 2) return null;
    const totals = stackedData.map(d => d.closed + d.active);
    const maxVal = Math.max(...totals);
    if (maxVal === 0) return null;

    const n = totals.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = totals.reduce((a, b) => a + b, 0);
    const sumXY = totals.reduce((acc, val, i) => acc + i * val, 0);
    const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const startY = intercept;
    const endY = slope * (n - 1) + intercept;

    const y1Pct = Math.max(0, Math.min(100, 100 - ((startY / maxVal) * 100)));
    const y2Pct = Math.max(0, Math.min(100, 100 - ((endY / maxVal) * 100)));

    const x1Pct = (1 / (2 * n)) * 100;
    const x2Pct = ((2 * (n - 1) + 1) / (2 * n)) * 100;

    return { x1: `${x1Pct}%`, y1: `${y1Pct}%`, x2: `${x2Pct}%`, y2: `${y2Pct}%` };
  }, [stackedData]);

  const applyFilter = () => {
      setAppliedRange({ ...dateRange });
  };

  return (
    <div className="max-w-[1400px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <BarChart3 className="text-purple-500" /> Operational Insights
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Detailed performance metrics from <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{appliedRange.start}</span> to <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{appliedRange.end}</span>
          </p>
        </div>
        
        <div className="flex items-center gap-2 bg-gray-50 dark:bg-neutral-800 p-2 rounded-lg border border-gray-200 dark:border-neutral-700">
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-400 px-1">From</span>
                <input type="date" value={dateRange.start} onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))} className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-200 outline-none p-1"/>
            </div>
            <CalendarRange size={20} className="text-gray-300 dark:text-neutral-600" />
            <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-gray-400 px-1">To</span>
                <input type="date" value={dateRange.end} onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))} className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-200 outline-none p-1"/>
            </div>
            <button onClick={applyFilter} className="ml-2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg shadow transition-colors"><Search size={18} /></button>
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center min-h-[400px] bg-white dark:bg-neutral-900 rounded-xl border-2 border-dashed border-gray-300 dark:border-neutral-700 p-8 text-center">
           <SearchX size={40} className="text-gray-400 mb-4" />
           <h3 className="text-xl font-bold text-gray-800 dark:text-white">No Data Available</h3>
           <p className="text-gray-500">Try adjusting the date range.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* 1. Performance Matrix (Table) */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 h-[450px] flex flex-col">
                <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-4">
                    <TableIcon size={18}/> Technician Performance Matrix
                </h3>
                <div className="flex-1 overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="bg-gray-50 dark:bg-neutral-950 text-gray-500 dark:text-gray-400 uppercase text-xs">
                            <th className="py-2 px-3 rounded-l-lg">Technician</th>
                            <th className="py-2 px-3 text-center">Total</th>
                            <th className="py-2 px-3 text-center text-green-600">Closed</th>
                            <th className="py-2 px-3 text-center text-orange-500">Pending</th>
                            <th className="py-2 px-3 text-center text-red-500">Critical</th>
                            <th className="py-2 px-3 text-right rounded-r-lg">Complete %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                          {pivotData.map((tech, i) => (
                            <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                              <td className="py-3 px-3 font-bold text-gray-700 dark:text-gray-200">{tech.name}</td>
                              <td className="py-3 px-3 text-center font-medium">{tech.total}</td>
                              <td className="py-3 px-3 text-center text-green-600">{tech.closed}</td>
                              <td className="py-3 px-3 text-center text-orange-600">{tech.pending}</td>
                              <td className="py-3 px-3 text-center">{tech.critical || '-'}</td>
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <span className="text-xs font-bold">{tech.completion}%</span>
                                  <div className="w-12 h-1.5 bg-gray-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${tech.completion >= 80 ? 'bg-green-500' : tech.completion >= 50 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${tech.completion}%` }}></div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 2. Productivity Trend (Line/Stack) */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 h-[450px] flex flex-col">
                <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-4">
                    <TrendingUp size={18}/> Productivity Trends
                </h3>
                <div className="flex-1 flex flex-col justify-end relative">
                    <div className="relative h-full border-l border-b border-gray-200 dark:border-neutral-700 pl-2 mb-2 flex justify-around items-end">
                        {/* Trend Line */}
                        {trendLineOverlay && (
                            <svg className="absolute top-0 bottom-0 right-0 left-2 w-[calc(100%-0.5rem)] h-full overflow-visible pointer-events-none z-0">
                                <defs>
                                <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                                    <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" fillOpacity="0.5" />
                                </marker>
                                </defs>
                                <line x1={trendLineOverlay.x1} y1={trendLineOverlay.y1} x2={trendLineOverlay.x2} y2={trendLineOverlay.y2} stroke="#3b82f6" strokeWidth="2" strokeDasharray="5,5" strokeOpacity="0.6" markerEnd="url(#arrowhead)" />
                            </svg>
                        )}
                        {stackedData.map((d, i) => {
                            const maxVal = Math.max(...stackedData.map(x => x.closed + x.active));
                            const total = d.closed + d.active;
                            const heightPct = maxVal > 0 ? (total / maxVal) * 100 : 0;
                            const closedPct = total > 0 ? (d.closed / total) * 100 : 0;
                            return (
                                <div key={i} className="flex flex-col items-center w-full group relative z-10 h-full justify-end">
                                    <div className="w-6 md:w-10 rounded-t overflow-hidden flex flex-col-reverse bg-gray-100 dark:bg-neutral-800 relative transition-all duration-500 hover:brightness-110 cursor-pointer shadow-sm" style={{ height: `${heightPct}%` }}>
                                        <div style={{ height: `${100 - closedPct}%` }} className="bg-orange-400 w-full"></div>
                                        <div style={{ height: `${closedPct}%` }} className="bg-green-500 w-full"></div>
                                    </div>
                                    <span className="text-[9px] text-gray-500 mt-1 truncate w-full text-center">{d.label}</span>
                                </div>
                            )
                        })}
                    </div>
                    <div className="flex justify-center gap-4 text-xs mt-2">
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-green-500 rounded-sm"></div> Resolved</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-orange-400 rounded-sm"></div> Active</div>
                        <div className="flex items-center gap-1"><div className="w-4 h-0.5 bg-blue-500 border-t border-dashed border-blue-500"></div> Trend</div>
                    </div>
                </div>
            </div>

            {/* 3. Workload Distribution (Stacked Bar) */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 h-[450px] flex flex-col">
                <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-4">
                    <BarChart2 size={18}/> Individual Workload
                </h3>
                <div className="flex-1 flex flex-col justify-end">
                    <div className="relative h-full border-l border-b border-gray-200 dark:border-neutral-700 pl-2 mb-2 flex justify-around items-end">
                        {pivotData.map((tech, i) => {
                            const maxVal = Math.max(...pivotData.map(t => t.total));
                            const heightPct = maxVal > 0 ? (tech.total / maxVal) * 100 : 0;
                            const getSegPct = (val: number) => tech.total > 0 ? (val / tech.total) * 100 : 0;
                            const details = tech.details;
                            return (
                                <div key={i} className="flex flex-col items-center w-full h-full justify-end">
                                    <div className="w-8 md:w-12 rounded-t overflow-hidden flex flex-col-reverse bg-gray-100 dark:bg-neutral-800 relative transition-all duration-300 hover:brightness-110 cursor-pointer shadow-sm" style={{ height: `${heightPct}%` }}>
                                        {details.closed > 0 && <div style={{ height: `${getSegPct(details.closed)}%` }} className="bg-emerald-500 w-full" title={`Closed: ${details.closed}`}></div>}
                                        {details.resolved > 0 && <div style={{ height: `${getSegPct(details.resolved)}%` }} className="bg-green-500 w-full" title={`Resolved: ${details.resolved}`}></div>}
                                        {details.scheduled > 0 && <div style={{ height: `${getSegPct(details.scheduled)}%` }} className="bg-blue-500 w-full" title={`Scheduled: ${details.scheduled}`}></div>}
                                        {details.inProgress > 0 && <div style={{ height: `${getSegPct(details.inProgress)}%` }} className="bg-indigo-500 w-full" title={`In Progress: ${details.inProgress}`}></div>}
                                        {details.onHold > 0 && <div style={{ height: `${getSegPct(details.onHold)}%` }} className="bg-yellow-500 w-full" title={`On Hold: ${details.onHold}`}></div>}
                                        {details.open > 0 && <div style={{ height: `${getSegPct(details.open)}%` }} className="bg-gray-400 w-full" title={`Open: ${details.open}`}></div>}
                                    </div>
                                    <span className="text-[10px] text-gray-500 mt-2 truncate w-full text-center">{tech.name}</span>
                                </div>
                            );
                        })}
                    </div>
                    <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[9px]">
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-500 rounded-sm"></div> Closed</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-blue-500 rounded-sm"></div> Sched</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-yellow-500 rounded-sm"></div> Hold</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-gray-400 rounded-sm"></div> Open</div>
                    </div>
                </div>
            </div>

            {/* 4. Grouped Status Breakdown */}
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 h-[450px] flex flex-col">
                <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 mb-4">
                    <BarChart4 size={18}/> Detailed Status Grouping
                </h3>
                <GroupedBarChart data={pivotData} />
            </div>

        </div>
      )}
    </div>
  );
};

export default InsightsView;
