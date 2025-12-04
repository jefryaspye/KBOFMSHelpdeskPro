
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, Trash2, ArrowUpDown, ArrowUp, ArrowDown, Columns, Check, Search } from 'lucide-react';
import EditableCell from './EditableCell';

export interface ColumnDef<T> {
  key: keyof T;
  header: string;
  width?: string;
  isStatus?: boolean;
  align?: 'left' | 'center' | 'right';
  options?: string[];
  strictSelect?: boolean;
  isNumeric?: boolean; // New: indicates if the cell is for numeric input
  step?: string;       // New: step attribute for numeric input (e.g., "1", "0.01")
  // FIX: Add isReadOnly to ColumnDef interface
  isReadOnly?: boolean;
}

interface TableSectionProps<T> {
  title: string;
  data: T[];
  columns: ColumnDef<T>[];
  onUpdate: (updatedData: T[]) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  isPrintPreview?: boolean;
  isReadOnly?: boolean;
  onSort?: (key: keyof T) => void;
  sortConfig?: { key: keyof T; direction: 'asc' | 'desc' } | null;
  getRowClassName?: (item: T) => string;
  onTicketClick?: (ticketNumber: string) => void;
  // New props for row selection
  enableRowSelection?: boolean;
  selectedRowIds?: Set<string>;
  onRowSelect?: (id: string, isSelected: boolean) => void;
  onSelectAll?: (isChecked: boolean) => void;
  totalRows?: number; // Total number of rows for select all logic
}

// Generic component requires 'id' to be present in T, we assert this usage
const TableSection = <T extends { id: string }>({
  title,
  data,
  columns,
  onUpdate,
  onAdd,
  onDelete,
  isPrintPreview = false,
  isReadOnly = false,
  onSort,
  sortConfig,
  getRowClassName,
  onTicketClick,
  enableRowSelection = false, // Default to false
  selectedRowIds = new Set(), // Default to empty set
  onRowSelect,
  onSelectAll,
  totalRows // Use totalRows from props for select all comparison
}: TableSectionProps<T>) => {
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
            setShowColumnMenu(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCellChange = (id: string, key: keyof T, newValue: string) => {
    if (isReadOnly) return;
    const updated = data.map(item => 
      item.id === id ? { ...item, [key]: newValue } : item
    );
    onUpdate(updated);
  };

  const visibleColumns = columns.filter(col => !hiddenColumns.includes(String(col.key)));

  // Filter Data
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return data;
    const lower = searchTerm.toLowerCase().trim();
    return data.filter(row => {
        const r = row as any;
        const itemVal = r.item ? String(r.item).toLowerCase() : '';
        const ticketVal = r.ticketNumber ? String(r.ticketNumber).toLowerCase() : '';
        return itemVal.includes(lower) || ticketVal.includes(lower);
    });
  }, [data, searchTerm]);

  // Determine if all filtered rows are selected
  const allRowsSelected = filteredData.length > 0 && selectedRowIds.size === filteredData.length;

  return (
    <div className="mb-8 break-inside-avoid relative">
      <div className="flex flex-wrap justify-between items-end mb-2 gap-2 print:mb-1">
        {title ? (
          <h3 className={`font-bold border-b-2 border-black dark:border-neutral-500 inline-block pr-4 uppercase tracking-tight text-black dark:text-white print:border-black print:text-black print:mb-0.5 ${isPrintPreview ? 'text-sm mb-0.5' : 'text-lg'}`}>{title}</h3>
        ) : (
          /* Spacer to keep the Add Row button aligned right if no title */
          <div></div>
        )}
        
        <div className="flex gap-2 items-center">
            {/* Search Input */}
            <div className="relative print:hidden group">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={14} />
                <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search item or ID..." 
                    className="pl-8 pr-3 py-1 text-xs border border-gray-400 dark:border-neutral-600 rounded bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-200 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all w-32 focus:w-48 placeholder-gray-400"
                />
                {searchTerm && (
                    <button 
                        onClick={() => setSearchTerm('')} 
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                        &times;
                    </button>
                )}
            </div>

            {/* Column Visibility Toggle - Available in all modes to prep for print */}
            <div className="relative print:hidden" ref={menuRef}>
                <button 
                    onClick={() => setShowColumnMenu(!showColumnMenu)}
                    className="flex items-center gap-1 text-xs bg-white dark:bg-neutral-800 border border-gray-400 dark:border-neutral-600 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200 shadow-sm font-medium transition-colors"
                    title="Show/Hide Columns (Useful for Print Layout)"
                >
                    <Columns size={14} /> Columns
                </button>
                {showColumnMenu && (
                    <div className="absolute right-0 top-full mt-1 bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 shadow-xl rounded-lg p-2 z-50 min-w-[180px] flex flex-col gap-1 max-h-[300px] overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                        <div className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 px-1 pb-1 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center">
                            <span>Visible Columns</span>
                            <button onClick={() => setHiddenColumns([])} className="text-blue-600 dark:text-blue-400 hover:underline text-[9px]">Reset</button>
                        </div>
                        {columns.map(col => {
                            const isVisible = !hiddenColumns.includes(String(col.key));
                            return (
                                <button 
                                    key={String(col.key)}
                                    onClick={() => {
                                        setHiddenColumns(prev => 
                                            isVisible ? [...prev, String(col.key)] : prev.filter(k => k !== String(col.key))
                                        );
                                    }}
                                    className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left w-full transition-colors ${isVisible ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' : 'hover:bg-gray-50 dark:hover:bg-neutral-800 text-gray-600 dark:text-gray-400'}`}
                                >
                                    <div className={`w-3 h-3 rounded border flex items-center justify-center flex-shrink-0 ${isVisible ? 'bg-blue-600 border-blue-600' : 'border-gray-400 bg-white dark:bg-neutral-800 dark:border-neutral-600'}`}>
                                        {isVisible && <Check size={8} className="text-white" />}
                                    </div>
                                    <span className="truncate">{col.header}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {!isPrintPreview && !isReadOnly && (
            <button 
                onClick={onAdd}
                className="flex items-center gap-1 text-xs bg-gray-200 hover:bg-gray-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 dark:text-gray-100 dark:border-neutral-600 px-2 py-1 rounded border border-gray-400 transition-colors print:hidden whitespace-nowrap"
            >
                <Plus size={14} /> Add Row
            </button>
            )}
        </div>
      </div>
      
      <div className={`border border-black dark:border-neutral-600 shadow-sm print:border-black print:shadow-none overflow-x-auto print:overflow-visible`}>
        <table className={`w-full border-collapse text-left print:w-full print:table-auto ${isPrintPreview ? 'min-w-0 w-full table-auto' : 'min-w-[800px] print:min-w-0 print:w-full'}`}>
          <thead className="print:table-header-group">
            <tr className="bg-white dark:bg-neutral-800 print:bg-white print:table-row">
              {/* New: Selection Header */}
              {enableRowSelection && !isPrintPreview && (
                <th className="border border-black dark:border-neutral-600 p-2 w-8 bg-gray-100 dark:bg-neutral-800 print:hidden text-center align-middle">
                    <input 
                        type="checkbox" 
                        checked={allRowsSelected}
                        onChange={(e) => onSelectAll?.(e.target.checked)}
                        className="form-checkbox h-3 w-3 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                        title="Select All"
                    />
                </th>
              )}
              {visibleColumns.map((col) => (
                <th 
                  key={String(col.key)} 
                  onClick={() => onSort && onSort(col.key)}
                  className={`
                    border border-black dark:border-neutral-600 
                    font-bold uppercase tracking-tight 
                    text-black dark:text-gray-100 
                    
                    ${isPrintPreview 
                        ? 'px-2 py-1 text-[10px] align-middle bg-white leading-tight border-black border-b' 
                        : 'px-2 py-2 text-xs'
                    }

                    print:border-black print:text-black 
                    print:px-2 print:py-1
                    print:text-[10px] print:font-bold print:align-middle 
                    print:bg-white print:leading-tight
                    
                    ${col.align ? `text-${col.align}` : 'text-center'}
                    ${col.align ? `print:text-${col.align}` : 'print:text-center'}

                    ${col.width || ''} 
                    ${onSort ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors' : ''}
                  `}
                >
                  <div className={`flex items-center gap-1 ${col.align === 'left' ? 'justify-start' : col.align === 'right' ? 'justify-end' : 'justify-center'} print:gap-0.5`}>
                    {col.header}
                    {onSort && (
                      <span className={`text-gray-400 dark:text-gray-500 print:hidden ${isPrintPreview ? 'hidden' : ''}`}>
                        {sortConfig?.key === col.key ? (
                          sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                        ) : (
                          <ArrowUpDown size={12} className="opacity-30" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
              {!isReadOnly && !isPrintPreview && <th className={`border border-black dark:border-neutral-600 w-8 bg-gray-100 dark:bg-neutral-800 print:hidden ${isPrintPreview ? 'hidden' : ''}`}></th>}
            </tr>
          </thead>
          <tbody className="print:table-row-group">
            {filteredData.map((row) => (
              <tr 
                key={row.id} 
                className={`hover:bg-gray-50 dark:hover:bg-neutral-800/50 group print:hover:bg-transparent print:table-row ${getRowClassName ? getRowClassName(row) : ''}`}
              >
                {/* New: Row Selection Checkbox */}
                {enableRowSelection && !isPrintPreview && (
                    <td className="border border-black dark:border-neutral-600 p-2 w-8 text-center bg-gray-50 dark:bg-neutral-800 print:hidden align-middle">
                        <input 
                            type="checkbox" 
                            checked={selectedRowIds.has(row.id)}
                            onChange={(e) => onRowSelect?.(row.id, e.target.checked)}
                            className="form-checkbox h-3 w-3 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                        />
                    </td>
                )}
                {visibleColumns.map((col) => (
                  <EditableCell
                    key={`${row.id}-${String(col.key)}`}
                    value={String(row[col.key] || '')}
                    onChange={(val) => handleCellChange(row.id, col.key, val)}
                    isStatus={col.isStatus}
                    // FIX: Use column-level isReadOnly in addition to table-level
                    isReadOnly={isReadOnly || col.isReadOnly}
                    className={col.align ? `text-${col.align}` : "text-center"}
                    isPrintPreview={isPrintPreview}
                    onLinkClick={
                      String(col.key) === 'ticketNumber' && onTicketClick
                        ? () => onTicketClick(String(row[col.key]))
                        : undefined
                    }
                    options={col.options}
                    strictSelect={col.strictSelect}
                    isNumeric={col.isNumeric} // Pass new prop
                    step={col.step}           // Pass new prop
                  />
                ))}
                {!isReadOnly && !isPrintPreview && (
                  <td className={`border border-black dark:border-neutral-600 text-center p-0 w-8 bg-gray-50 dark:bg-neutral-800 print:hidden align-middle ${isPrintPreview ? 'hidden' : ''}`}>
                    <button 
                      onClick={() => onDelete(row.id)}
                      className="text-gray-400 hover:text-red-600 dark:text-neutral-500 dark:hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete Row"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {filteredData.length === 0 && (
              <tr className={`print:hidden ${isPrintPreview ? 'hidden' : ''}`}>
                <td colSpan={visibleColumns.length + (isReadOnly || isPrintPreview ? 0 : 1) + (enableRowSelection ? 1 : 0)} className="text-center py-4 text-gray-400 dark:text-gray-500 italic border border-black dark:border-neutral-600">
                  {searchTerm ? 'No matches found.' : (isReadOnly ? 'No records.' : 'Click "Add Row" to begin.')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TableSection;