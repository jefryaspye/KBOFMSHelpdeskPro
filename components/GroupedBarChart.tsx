
import React from 'react';

interface TechnicianData {
  name: string;
  details: {
    open: number;
    inProgress: number;
    onHold: number;
    scheduled: number;
    resolved: number;
    closed: number;
  };
}

interface GroupedBarChartProps {
  data: TechnicianData[];
}

const GroupedBarChart: React.FC<GroupedBarChartProps> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center text-gray-400 border-l border-b border-gray-200 dark:border-neutral-700">
        No metrics data available
      </div>
    );
  }

  // Find the maximum count of any SINGLE status type across all techs to scale bars
  // This ensures relative height is accurate across the entire chart
  const maxStatusCount = Math.max(...data.flatMap(t => Object.values(t.details)));

  // Helper to calculate height percentage relative to max status count
  const getHeightPct = (val: number) => maxStatusCount > 0 ? (val / maxStatusCount) * 100 : 0;

  return (
    <div className="flex-1 flex flex-col justify-end">
      <div className="relative h-64 border-l border-b border-gray-200 dark:border-neutral-700 pl-2 mb-2 flex justify-around items-end">
        {data.map((tech, i) => {
          const details = tech.details;
          return (
            <div key={i} className="flex flex-col items-center w-full group relative h-full justify-end">
              <div className="flex items-end gap-[1px] md:gap-[2px] h-full w-full justify-center px-1">
                {/* Render bars for each status side-by-side */}
                
                {/* Closed - Emerald */}
                <div className="w-1.5 md:w-3 bg-emerald-500 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.closed)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Closed: {details.closed}</div>
                </div>
                
                {/* Resolved - Green */}
                <div className="w-1.5 md:w-3 bg-green-500 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.resolved)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Resolved: {details.resolved}</div>
                </div>
                
                {/* Scheduled - Blue */}
                <div className="w-1.5 md:w-3 bg-blue-500 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.scheduled)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Scheduled: {details.scheduled}</div>
                </div>
                
                {/* In Progress - Indigo */}
                <div className="w-1.5 md:w-3 bg-indigo-500 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.inProgress)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Progress: {details.inProgress}</div>
                </div>
                
                {/* On Hold - Yellow */}
                <div className="w-1.5 md:w-3 bg-yellow-500 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.onHold)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Hold: {details.onHold}</div>
                </div>
                
                {/* Open - Gray */}
                <div className="w-1.5 md:w-3 bg-gray-400 rounded-t relative group/bar transition-all duration-300" style={{ height: `${getHeightPct(details.open)}%` }}>
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 bg-black/90 text-white text-[9px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow-sm">Open: {details.open}</div>
                </div>
              </div>
              <span className="text-[10px] text-gray-500 mt-2 truncate w-full text-center border-t border-transparent pt-1">{tech.name}</span>
            </div>
          );
        })}
      </div>
      
      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px] mt-2">
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-500 rounded-sm"></div> Closed</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-green-500 rounded-sm"></div> Resolved</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-blue-500 rounded-sm"></div> Scheduled</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-indigo-500 rounded-sm"></div> Progress</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-yellow-500 rounded-sm"></div> Hold</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-gray-400 rounded-sm"></div> Open</div>
      </div>
    </div>
  );
};

export default GroupedBarChart;
