
import React, { useLayoutEffect, useRef } from 'react';
import { Search, CheckCircle2, Clock, AlertTriangle, PlayCircle, PauseCircle, AlertOctagon, Info, Minus, XCircle, ChevronDown, Zap, HelpCircle, Ban, CircleDashed } from 'lucide-react';

interface EditableCellProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  isStatus?: boolean;
  isPrintPreview?: boolean;
  isReadOnly?: boolean;
  onLinkClick?: () => void;
  options?: string[];
  strictSelect?: boolean;
  isNumeric?: boolean; // New prop for numeric input
  step?: string;       // New prop for step attribute of number input
}

const EditableCell: React.FC<EditableCellProps> = ({ 
  value, 
  onChange, 
  className = "", 
  isStatus = false,
  isPrintPreview = false,
  isReadOnly = false,
  onLinkClick,
  options,
  strictSelect = false,
  isNumeric = false, // Default to false
  step = "any",       // Default step for number input
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const listId = useRef(`list-${Math.random().toString(36).substr(2, 9)}`).current;

  // Helper to determine styles based on value
  const getStatusStyles = (text: string) => {
    if (!text) return { bg: 'bg-gray-50 dark:bg-neutral-800', text: 'text-gray-500 dark:text-gray-400', border: 'border-gray-200 dark:border-neutral-700', ring: 'ring-gray-200 dark:ring-neutral-700' };
    const lower = text.toLowerCase().trim();
    
    // --- PRIORITY ---
    if (lower.includes('critical') || lower.includes('urgent')) {
      return { 
        bg: 'bg-red-100 dark:bg-red-900/60 print:bg-red-100', 
        text: 'text-red-800 dark:text-red-100 font-extrabold uppercase print:text-red-900',
        border: 'border-red-300 dark:border-red-700 print:border-red-600',
        ring: 'ring-red-300 dark:ring-red-700'
      };
    }
    if (lower.includes('high')) {
      return { 
        bg: 'bg-orange-100 dark:bg-orange-900/60 print:bg-orange-100', 
        text: 'text-orange-800 dark:text-orange-100 font-bold uppercase print:text-orange-900',
        border: 'border-orange-300 dark:border-orange-700 print:border-orange-500',
        ring: 'ring-orange-300 dark:ring-orange-700'
      };
    }
    if (lower.includes('medium')) {
      return { 
        bg: 'bg-blue-100 dark:bg-blue-900/60 print:bg-blue-100', 
        text: 'text-blue-800 dark:text-blue-100 font-semibold uppercase print:text-blue-900',
        border: 'border-blue-300 dark:border-blue-700 print:border-blue-500',
        ring: 'ring-blue-300 dark:ring-blue-700'
      };
    }
    if (lower.includes('low')) {
      return { 
        bg: 'bg-slate-100 dark:bg-slate-800/60 print:bg-slate-100', 
        text: 'text-slate-700 dark:text-slate-300 uppercase print:text-slate-900',
        border: 'border-slate-300 dark:border-slate-600 print:border-slate-400',
        ring: 'ring-slate-300 dark:ring-slate-600'
      };
    }

    // --- STATUS ---
    if (['closed', 'resolved', 'completed', 'done', 'success', 'pass'].some(k => lower.includes(k))) {
      return { 
        bg: 'bg-emerald-100 dark:bg-emerald-900/60 print:bg-emerald-100', 
        text: 'text-emerald-800 dark:text-emerald-100 font-bold print:text-emerald-900',
        border: 'border-emerald-300 dark:border-emerald-700 print:border-emerald-600',
        ring: 'ring-emerald-300 dark:ring-emerald-700'
      };
    }
    if (['scheduled', 'planned', 'new', 'assigned'].some(k => lower.includes(k))) {
      return { 
        bg: 'bg-indigo-100 dark:bg-indigo-900/60 print:bg-indigo-100', 
        text: 'text-indigo-800 dark:text-indigo-100 font-bold print:text-indigo-900',
        border: 'border-indigo-300 dark:border-indigo-700 print:border-indigo-500',
        ring: 'ring-indigo-300 dark:ring-indigo-700'
      };
    }
    if (['open', 'to do'].some(k => lower === k || lower.includes(k))) {
        return { 
          bg: 'bg-white dark:bg-neutral-800 print:bg-white', 
          text: 'text-gray-700 dark:text-gray-200 font-bold print:text-gray-800',
          border: 'border-gray-400 dark:border-gray-500 print:border-gray-600 border-dashed',
          ring: 'ring-gray-300 dark:ring-gray-600'
        };
    }
    if (['hold', 'pending', 'waiting', 'pause', 'review', 'planning'].some(k => lower.includes(k))) {
      return { 
        bg: 'bg-amber-100 dark:bg-amber-900/60 print:bg-amber-100', 
        text: 'text-amber-900 dark:text-amber-100 font-bold print:text-amber-950',
        border: 'border-amber-300 dark:border-amber-700 print:border-amber-500',
        ring: 'ring-amber-300 dark:ring-amber-700'
      };
    }
    if (['progress', 'ongoing', 'active', 'monitor'].some(k => lower.includes(k))) {
        return { 
          bg: 'bg-violet-100 dark:bg-violet-900/60 print:bg-violet-100', 
          text: 'text-violet-800 dark:text-violet-100 font-bold print:text-violet-900',
          border: 'border-violet-300 dark:border-violet-700 print:border-violet-500',
          ring: 'ring-violet-300 dark:ring-violet-700'
        };
    }
    if (['cancelled', 'cancel', 'drop', 'void'].some(k => lower.includes(k))) {
        return { 
          bg: 'bg-gray-200 dark:bg-gray-800 print:bg-gray-200', 
          text: 'text-gray-600 dark:text-gray-400 print:text-gray-700 line-through',
          border: 'border-gray-400 dark:border-gray-600 print:border-gray-500',
          ring: 'ring-gray-400 dark:ring-gray-600'
        };
    }
    if (['delay', 'block', 'fail', 'stop', 'broken', 'fault'].some(k => lower.includes(k))) {
        return { 
          bg: 'bg-rose-100 dark:bg-rose-900/60 print:bg-rose-100', 
          text: 'text-rose-800 dark:text-rose-100 font-bold print:text-rose-900',
          border: 'border-rose-300 dark:border-rose-700 print:border-rose-500',
          ring: 'ring-rose-300 dark:ring-rose-700'
      };
    }

    return { bg: 'bg-gray-50 dark:bg-neutral-800', text: 'text-gray-900 dark:text-gray-100', border: 'border-transparent', ring: 'ring-transparent' };
  };

  const getStatusIcon = (text: string) => {
    if (!text) return null;
    const lower = text.toLowerCase().trim();
    
    // Priorities
    if (lower.includes('critical') || lower.includes('urgent')) return <AlertOctagon size={12} className="shrink-0 stroke-[3]" />;
    if (lower.includes('high')) return <Zap size={12} className="shrink-0 stroke-[2.5]" />;
    if (lower.includes('medium')) return <Info size={12} className="shrink-0 stroke-[2.5]" />;
    if (lower.includes('low')) return <Minus size={12} className="shrink-0 stroke-[2.5]" />;

    // Statuses
    if (['closed', 'resolved', 'completed', 'done', 'success', 'pass'].some(k => lower.includes(k))) return <CheckCircle2 size={12} className="shrink-0 stroke-[2.5]" />;
    if (['scheduled', 'planned', 'new', 'assigned'].some(k => lower.includes(k))) return <Clock size={12} className="shrink-0 stroke-[2.5]" />;
    if (['open', 'to do'].some(k => lower.includes(k))) return <CircleDashed size={12} className="shrink-0 stroke-[2.5]" />;
    if (['hold', 'pending', 'waiting', 'pause', 'review', 'planning'].some(k => lower.includes(k))) return <PauseCircle size={12} className="shrink-0 stroke-[2.5]" />;
    if (['progress', 'ongoing', 'active', 'monitor'].some(k => lower.includes(k))) return <PlayCircle size={12} className="shrink-0 stroke-[2.5]" />;
    if (['cancelled', 'cancel'].some(k => lower.includes(k))) return <Ban size={12} className="shrink-0 stroke-[2.5]" />;
    if (['delay', 'block', 'fail', 'stop', 'broken', 'fault'].some(k => lower.includes(k))) return <XCircle size={12} className="shrink-0 stroke-[2.5]" />;
    
    return <HelpCircle size={12} className="shrink-0 opacity-50" />;
  };

  const style = isStatus ? getStatusStyles(value) : { bg: 'bg-transparent', text: 'text-gray-900 dark:text-gray-100', border: 'border-transparent', ring: 'ring-transparent' };
  const statusIcon = isStatus ? getStatusIcon(value) : null;

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto'; 
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  };

  useLayoutEffect(() => {
    if (!isPrintPreview && !options && !isReadOnly && !isNumeric) { // Only adjust height for textareas
      adjustHeight();
    }
  }, [value, isPrintPreview, options, isReadOnly, isNumeric]);

  useLayoutEffect(() => {
    if (!options && !isReadOnly && !isNumeric) { // Only add listener for textareas
      window.addEventListener('resize', adjustHeight);
      return () => window.removeEventListener('resize', adjustHeight);
    }
  }, [options, isReadOnly, isNumeric]);

  const handleDoubleClick = () => {
    if (onLinkClick) {
      onLinkClick();
    }
  };

  // Prepare options for select/datalist
  const displayOptions = options || [];
  // Ensure current value is in options for strict select to avoid it being hidden or defaulted to first option
  const safeOptions = strictSelect && value && !displayOptions.includes(value) 
    ? [value, ...displayOptions] 
    : displayOptions;

  return (
    <td className={`border border-black dark:border-neutral-600 p-0 m-0 min-w-[50px] relative ${className} align-top print:border-black group/cell transition-colors duration-200 print:text-[10px]`}>
      
      {/* Edit Mode */}
      <div className={`relative ${isPrintPreview || isReadOnly ? 'hidden' : 'block'} h-full w-full`}>
        {isStatus ? (
           <div className="w-full h-full flex items-center justify-center p-1">
                <div className={`flex items-center justify-center w-full rounded-md border shadow-sm transition-all px-2 gap-1.5 ${style.bg} ${style.border} ${style.ring} ring-1 ring-inset`} style={{ minHeight: '28px' }}>
                    {statusIcon && <span className={`${style.text} opacity-90`}>{statusIcon}</span>}
                    {options && strictSelect ? (
                        <select
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            className={`w-full bg-transparent border-none outline-none text-center text-[11px] font-bold uppercase tracking-tight ${style.text} appearance-none cursor-pointer focus:ring-0 p-0 m-0 h-full`}
                            style={{ textAlignLast: 'center' }}
                        >
                            <option value="" className="text-gray-400">Select</option>
                            {safeOptions.map((opt, i) => (
                                <option key={i} value={opt} className="text-black bg-white">{opt}</option>
                            ))}
                        </select>
                    ) : (
                        <input
                            list={listId}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            onDoubleClick={handleDoubleClick}
                            disabled={isReadOnly}
                            className={`w-full bg-transparent border-none outline-none text-center text-[11px] font-bold uppercase tracking-tight ${style.text} placeholder-gray-400 focus:ring-0 p-0 m-0 h-full`}
                        />
                    )}
                </div>
           </div>
        ) : (
            <>
                {options ? (
                    strictSelect ? (
                        <div className="relative w-full h-full">
                            <select
                                value={value}
                                onChange={(e) => onChange(e.target.value)}
                                disabled={isReadOnly}
                                className="w-full px-2 py-2 bg-transparent border-none outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-black focus:z-10 text-xs md:text-sm font-medium text-gray-900 dark:text-gray-100 appearance-none leading-snug min-h-[36px] cursor-pointer"
                                style={{ textAlign: 'inherit' }}
                            >
                                <option value="" className="text-gray-400">Select...</option>
                                {safeOptions.map((opt, i) => (
                                    <option key={i} value={opt}>{opt}</option>
                                ))}
                            </select>
                            {/* Custom Chevron for Select */}
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                <ChevronDown size={12} />
                            </div>
                        </div>
                    ) : (
                        <div className="relative w-full h-full group/input">
                            <input
                                list={listId}
                                value={value}
                                onChange={(e) => onChange(e.target.value)}
                                onDoubleClick={handleDoubleClick}
                                disabled={isReadOnly}
                                className={`w-full px-2 py-2 bg-transparent border-none outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-black focus:z-10 text-xs md:text-sm font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 leading-snug min-h-[36px] print:hidden pr-6`}
                                style={{ textAlign: 'inherit' }}
                                title={onLinkClick ? "Double click to view related tickets" : "Type or select from list"}
                            />
                            {/* Chevron hint for Datalist */}
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none text-gray-300 group-hover/input:text-gray-500 transition-colors">
                                <ChevronDown size={12} />
                            </div>
                        </div>
                    )
                ) : (
                    isNumeric ? ( // Render number input if isNumeric
                        <input
                            type="number"
                            min="0"
                            step={step}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            onDoubleClick={handleDoubleClick}
                            disabled={isReadOnly}
                            className={`w-full px-2 py-2 bg-transparent border-none outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-black focus:z-10 text-xs md:text-sm font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 leading-snug min-h-[36px] print:hidden`}
                            style={{ textAlign: 'inherit' }}
                            title={onLinkClick ? "Double click to view related tickets" : ""}
                        />
                    ) : ( // Original textarea for general text
                        <textarea
                            ref={textareaRef}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            onDoubleClick={handleDoubleClick}
                            disabled={isReadOnly}
                            rows={1}
                            spellCheck={false}
                            className={`w-full px-2 py-2 bg-transparent border-none outline-none focus:ring-inset focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-black focus:z-10 text-xs md:text-sm font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 resize-none overflow-hidden leading-snug min-h-[36px] print:hidden`}
                            style={{ 
                            textAlign: 'inherit',
                            height: 'auto',
                            paddingRight: onLinkClick ? '24px' : '8px'
                            }}
                            title={onLinkClick ? "Double click to view related tickets" : ""}
                        />
                    )
                )}
            </>
        )}
        
        {/* Datalist for non-strict Selects */}
        {options && !strictSelect && (
            <datalist id={listId}>
              {options.map((opt, i) => (
                <option key={i} value={opt} />
              ))}
            </datalist>
        )}
        
        {/* Status Datalist Fallback */}
        {isStatus && !options && (
            <datalist id={listId}>
                {['Open', 'Closed', 'In Progress', 'Scheduled', 'On Hold', 'Resolved', 'Completed', 'Pending'].map((opt, i) => <option key={i} value={opt} />)}
                {['Low', 'Medium', 'High', 'Critical'].map((opt, i) => <option key={i} value={opt} />)}
            </datalist>
        )}
      </div>
      
      {/* Read Only / Print Mode */}
      <div 
        className={`
            w-full h-full
            ${isPrintPreview 
                ? 'px-1 py-0.5 text-[9px] leading-tight min-h-0' 
                : 'px-2 py-2 text-xs md:text-sm leading-snug min-h-[24px]'
            } 
            print:px-1 print:py-0.5 print:text-[9px] print:leading-tight print:min-h-0
            font-medium whitespace-pre-wrap break-words overflow-visible
            ${isPrintPreview || isReadOnly ? 'block' : 'hidden print:block'}
            ${isStatus ? 'flex items-center justify-center' : ''}
        `}
        style={{ textAlign: 'inherit' }}
      >
        {isStatus && value ? (
            <div 
                className={`inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded-md border shadow-sm ${style.border} ${style.bg} ${style.text} print:border print:px-1.5 print:py-0 print:gap-1 print:rounded-sm print:shadow-none break-inside-avoid`}
                style={{
                    WebkitPrintColorAdjust: 'exact',
                    printColorAdjust: 'exact'
                }}
            >
                {statusIcon}
                <span className="uppercase tracking-wide font-bold text-[10px] print:text-[9px] print:leading-none">{value}</span>
            </div>
        ) : (
             <span className="text-black dark:text-gray-100 print:text-black">
                {value}
                {onLinkClick && value && isReadOnly && (
                  <button 
                    onClick={onLinkClick}
                    className="inline-block ml-2 text-blue-500 hover:text-blue-700 print:hidden"
                    title="View related tickets"
                  >
                    <Search size={12} />
                  </button>
                )}
             </span>
        )}
      </div>

       {/* Ticket Lookup Button (Absolute for Edit Mode) */}
       {onLinkClick && value && !isReadOnly && !isPrintPreview && !isStatus && (
          <button 
            onClick={onLinkClick}
            className="absolute right-1 top-1 p-1 text-blue-500 hover:text-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded opacity-0 group-hover/cell:opacity-100 focus:opacity-100 transition-opacity z-20 print:hidden"
            title="View related tickets"
          >
            <Search size={12} />
          </button>
        )}
    </td>
  );
};

export default EditableCell;