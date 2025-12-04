
import React, { useState, useMemo } from 'react';

interface PieChartProps {
  data: { name: string; value: number }[];
}

const COLORS = [
  '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF', 
  '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'
];

const PieChartComponent: React.FC<PieChartProps> = ({ data }) => {
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; content: string } | null>(null);

  const totalValue = useMemo(() => data.reduce((sum, item) => sum + item.value, 0), [data]);

  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const handleMouseMove = (e: React.MouseEvent, content: string) => {
    setTooltip({ x: e.clientX, y: e.clientY, content });
  };

  if (!data || data.length === 0 || totalValue === 0) {
    return <div className="text-sm text-gray-400">No data to display.</div>;
  }
  
  let cumulativePercent = 0;
  const slices = data.map((item, index) => {
    const percent = item.value / totalValue;
    const [startX, startY] = getCoordinatesForPercent(cumulativePercent);
    cumulativePercent += percent;
    const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
    const largeArcFlag = percent > 0.5 ? 1 : 0;
    
    const pathData = [
      `M ${startX} ${startY}`, // Move
      `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`, // Arc
      `L 0 0`, // Line to center
    ].join(' ');

    return { pathData, color: COLORS[index % COLORS.length] };
  });

  return (
    <div className="w-full h-full flex flex-col md:flex-row items-center justify-center gap-6 p-4">
      {tooltip && (
        <div 
          className="fixed z-50 p-2 text-xs bg-black/80 text-white rounded-md pointer-events-none shadow-lg"
          style={{ top: tooltip.y + 10, left: tooltip.x + 10, transform: 'translate(-50%, 0)' }}
        >
          {tooltip.content}
        </div>
      )}
      <div className="w-48 h-48 md:w-56 md:h-56 shrink-0">
        <svg viewBox="-1.2 -1.2 2.4 2.4" className="w-full h-full transform -rotate-90">
          {slices.map((slice, index) => (
            <path
              key={index}
              d={slice.pathData}
              fill={slice.color}
              stroke="white"
              strokeWidth={0.02}
              onMouseEnter={() => setHoveredSlice(index)}
              onMouseLeave={() => { setHoveredSlice(null); setTooltip(null); }}
              onMouseMove={(e) => handleMouseMove(e, `${data[index].name}: ${data[index].value}`)}
              style={{
                transform: hoveredSlice === index ? 'scale(1.05)' : 'scale(1)',
                transformOrigin: 'center center',
                transition: 'transform 0.2s ease',
                cursor: 'pointer'
              }}
            />
          ))}
        </svg>
      </div>

      <div className="flex-1 overflow-y-auto max-h-full custom-scrollbar pr-2">
        <div className="space-y-2">
          {data.map((item, index) => {
            const percentage = ((item.value / totalValue) * 100).toFixed(1);
            return (
              <div 
                key={index}
                className={`flex items-center justify-between p-2 rounded-md transition-all duration-200 cursor-pointer ${hoveredSlice === index ? 'bg-gray-100 dark:bg-neutral-800' : ''}`}
                onMouseEnter={() => setHoveredSlice(index)}
                onMouseLeave={() => setHoveredSlice(null)}
              >
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-sm shrink-0" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  ></div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate max-w-[100px]">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="font-bold">{item.value}</span>
                  <span className="w-10 text-right font-mono">({percentage}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PieChartComponent;
