
import React, { useState } from 'react';
import { Plus, Trash2, ArrowUpDown, ArrowUp, ArrowDown, Columns, Check } from 'lucide-react';
import EditableCell from './EditableCell';

interface ColumnDef<T> {
  key: keyof T;
  header: string;
  width?: string;
  isStatus?: boolean;
  align?: 'left' | 'center' | 'right';
  options?: string[];
  strictSelect?: boolean;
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
  onTicketClick
}: TableSectionProps<T>) => {
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const handleCellChange = (id: string, key: keyof T, newValue: string) => {
    if (isReadOnly) return;
    const updated = data.map(item => 
      item.id === id ? { ...item, [key]: newValue } : item
    );
    onUpdate(updated);
  };

  const visibleColumns = columns.filter(col => !hiddenColumns.includes(String(col.key)));

  return (
    <div className="mb-8 break-inside-avoid relative">
      <div className="flex justify-between items-end mb-1">
        {title ? (
          <h3 className={`font-bold border-b-2 border-black dark:border-neutral-500 inline-block pr-4 uppercase tracking-tight text-black dark:text-white print:border-black print:text-black print:mb-0.5 ${isPrintPreview ? 'text-sm mb-0.5' : 'text-lg'}`}>{title}</h3>
        ) : (
          /* Spacer to keep the Add Row button aligned right if no title */
          <div></div>
        )}
        
        <div className="flex gap-2">
            {/* Column Visibility Toggle (Only in Preview) */}
            {isPrintPreview && (
                <div className="relative print:hidden">
                    <button 
                        onClick={() => setShowColumnMenu(!showColumnMenu)}
                        className="flex items-center gap-1 text-xs bg-white border border-gray-400 px-2 py-1 rounded hover:bg-gray-100 text-gray-700 shadow-sm font-medium transition-colors"
                        title="Customize Columns for Print"
                    >
                        <Columns size={14} /> Columns
                    </button>
                    {showColumnMenu && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowColumnMenu(false)}></div>
                            <div className="absolute right-0 top-full mt-1 bg-white border border-gray-300 shadow-xl rounded-lg p-2 z-50 min-w-[180px] flex flex-col gap-1 max-h-[300px] overflow-y-auto">
                                <div className="text-[10px] font-bold text-gray-500 uppercase mb-1 px-1 pb-1 border-b border-gray-100 flex justify-between items-center">
                                    <span>Visible Columns</span>
                                    <button onClick={() => setHiddenColumns([])} className="text-blue-600 hover:underline text-[9px]">Reset</button>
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
                                            className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left w-full transition-colors ${isVisible ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-600'}`}
                                        >
                                            <div className={`w-3 h-3 rounded border flex items-center justify-center flex-shrink-0 ${isVisible ? 'bg-blue-600 border-blue-600' : 'border-gray-400 bg-white'}`}>
                                                {isVisible && <Check size={8} className="text-white" />}
                                            </div>
                                            <span className="truncate">{col.header}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            )}

            {!isPrintPreview && !isReadOnly && (
            <button 
                onClick={onAdd}
                className="flex items-center gap-1 text-xs bg-gray-200 hover:bg-gray-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 dark:text-gray-100 dark:border-neutral-600 px-2 py-1 rounded border border-gray-400 transition-colors print:hidden"
            >
                <Plus size={14} /> Add Row
            </button>
            )}
        </div>
      </div>
      
      <div className={`border border-black dark:border-neutral-600 shadow-sm print:border-black print:shadow-none ${isPrintPreview ? 'overflow-x-auto' : 'overflow-x-auto'}`}>
        <table className={`w-full border-collapse text-left print:w-full print:table-auto ${isPrintPreview ? 'min-w-0 w-full table-auto' : 'min-w-[800px]'}`}>
          <thead className="print:table-header-group">
            <tr className="bg-white dark:bg-neutral-800 print:bg-white print:table-row">
              {visibleColumns.map((col) => (
                <th 
                  key={String(col.key)} 
                  onClick={() => onSort && onSort(col.key)}
                  className={`
                    border border-black dark:border-neutral-600 
                    font-bold uppercase tracking-tight 
                    text-black dark:text-gray-100 
                    
                    ${isPrintPreview 
                        ? 'px-1 py-1 text-[9px] align-middle bg-white leading-tight border-black border-b' 
                        : 'px-2 py-2 text-xs'
                    }

                    print:border-black print:text-black 
                    print:px-1 print:py-1
                    print:text-[9px] print:font-bold print:align-middle 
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
            {data.map((row) => (
              <tr 
                key={row.id} 
                className={`hover:bg-gray-50 dark:hover:bg-neutral-800/50 group print:hover:bg-transparent print:table-row ${getRowClassName ? getRowClassName(row) : ''}`}
              >
                {visibleColumns.map((col) => (
                  <EditableCell
                    key={`${row.id}-${String(col.key)}`}
                    value={String(row[col.key] || '')}
                    onChange={(val) => handleCellChange(row.id, col.key, val)}
                    isStatus={col.isStatus}
                    isReadOnly={isReadOnly}
                    className={col.align ? `text-${col.align}` : "text-center"}
                    isPrintPreview={isPrintPreview}
                    onLinkClick={
                      String(col.key) === 'ticketNumber' && onTicketClick
                        ? () => onTicketClick(String(row[col.key]))
                        : undefined
                    }
                    options={col.options}
                    strictSelect={col.strictSelect}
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
            {data.length === 0 && (
              <tr className={`print:hidden ${isPrintPreview ? 'hidden' : ''}`}>
                <td colSpan={visibleColumns.length + (isReadOnly || isPrintPreview ? 0 : 1)} className="text-center py-4 text-gray-400 dark:text-gray-500 italic border border-black dark:border-neutral-600">
                  No records. {isReadOnly ? '' : 'Click "Add Row" to begin.'}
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
