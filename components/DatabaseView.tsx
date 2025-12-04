
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ReportData, PendingTicket } from '../types';
import { Database, Download, Copy, Check, Table, Upload, FileJson, FileSpreadsheet, AlertCircle, CheckCircle, ArrowRight, Eye, Settings2, RefreshCw, ChevronDown, ChevronRight, List, Users, Clock, Briefcase, AlertTriangle, Trash2, CheckSquare, Square, Play, Terminal, Search, Filter, FileText, X, Bot, MessageSquare, Send, Loader2, Sparkles, ShieldCheck, ShieldAlert, Wrench, History, Columns, ArrowUpDown, ArrowUp, ArrowDown, Cloud, Code, Layers } from 'lucide-react';
import { readExcelFile, guessColumnMapping, mapExcelDataToReports, generateSqlScript, generateJsonBackup, generateCSV, getSampleCSV } from '../services/Data';
import { askDatabaseManager, validateDataMerge } from '../services/geminiService';
import { syncReportsToSupabase } from '../services/supabaseService';
import OdooIntegrationModal from './OdooIntegrationModal';

interface DatabaseViewProps {
  reports: Record<string, ReportData>;
  onImport: (data: Record<string, ReportData>) => void;
  onUpdateReports?: (data: Record<string, ReportData>) => void;
}

const IMPORT_FIELDS = [
  { key: 'date', label: 'Date / Created on / Close date / SLA Deadline', required: true, description: "The column containing the date (e.g. 10/01/2024)" },
  { key: 'type', label: 'Row Type', required: false, description: "Keywords: Collab, Pending, Project (Defaults to Main)" },
  { key: 'ticketNumber', label: 'Ticket IDs Sequence', required: false, description: "ID or Ref Number" },
  { key: 'item', label: 'Subject / Item / Issue', required: true, description: "The main issue description" },
  { key: 'createdBy', label: 'Created By', required: false, description: "Who logged the ticket" },
  { key: 'duration', label: 'Duration / Time Spent', required: false, description: "Time taken (e.g. 20 Minutes)" },
  { key: 'assignee', label: 'Assignee / Assigned to', required: false, description: "Technician name" },
  { key: 'status', label: 'Status / Stage / Kanban State', required: false, description: "Closed, On-Hold, Scheduled, Done, To Do" },
  { key: 'priority', label: 'Priority', required: false, description: "Low, Medium, High, Critical" },
  { key: 'team', label: 'Team / Customer / Category / Helpdesk Team', required: false, description: "Helpdesk, Vendor, etc." },
  { key: 'remarks', label: 'Remarks / Activities / Description / Resolution', required: false, description: "Notes or comments" },
  { key: 'ticketAgeHours', label: 'Ticket Age / Open Time (hours)', required: false, description: "Time ticket has been open" },
  { key: 'escalation', label: 'Escalation', required: false, description: "Management attention" },
  { key: 'collab', label: 'Collab Partner / Vendor', required: false, description: "For Collab tickets" },
  { key: 'deadline', label: 'Deadline', required: false, description: "For Projects" },
  { key: 'dueDate', label: 'Due Date', required: false, description: "For Projects" },
];

// --- Helper to Flatten Data for "Table View" ---
const flattenTableData = (reports: Record<string, ReportData>) => {
    const main: any[] = [];
    const collab: any[] = [];
    const pending: any[] = [];
    const projects: any[] = [];
    const metrics: any[] = [];
    
    Object.entries(reports).forEach(([date, r]) => {
        const dateStr = date; // ISO Date
        r.mainTickets.forEach(t => main.push({ report_date: dateStr, ...t }));
        r.collabTickets.forEach(t => collab.push({ report_date: dateStr, ...t }));
        r.pendingTickets.forEach(t => pending.push({ report_date: dateStr, ...t }));
        r.upcomingProjects.forEach(t => projects.push({ report_date: dateStr, ...t }));
        r.techTeamMetrics.forEach(t => metrics.push({ report_date: dateStr, ...t }));
    });

    return {
        main_tickets: main,
        collab_tickets: collab,
        pending_tickets: pending,
        upcoming_projects: projects,
        tech_metrics: metrics
    };
};

const generateLocalId = () => Math.random().toString(36).substring(2, 9);

const DatabaseView: React.FC<DatabaseViewProps> = ({ reports, onImport, onUpdateReports }) => {
  const [viewMode, setViewMode] = useState<'tables' | 'query' | 'export' | 'ai_manager' | 'cleanup' | 'cloud'>('tables');
  const [activeTable, setActiveTable] = useState<string>('main_tickets');
  
  // Table View State (Search & Sort)
  const [tableSearch, setTableSearch] = useState('');
  const [tableSort, setTableSort] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  // Export State
  const [copied, setCopied] = useState(false);
  const [sqlScript, setSqlScript] = useState('');

  // Import Workflow State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importStep, setImportStep] = useState<'idle' | 'mapping' | 'preview'>('idle');
  const [rawExcelData, setRawExcelData] = useState<any[]>([]);
  const [excelHeaders, setExcelHeaders] = useState<string[]>([]);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [previewData, setPreviewData] = useState<Record<string, ReportData> | null>(null);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [duplicateIds, setDuplicateIds] = useState<Set<string>>(new Set());
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [diffSummary, setDiffSummary] = useState<string>('');
  const [aiValidationResult, setAiValidationResult] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Query State
  const [queryInput, setQueryInput] = useState('SELECT * FROM main_tickets WHERE status = \'Closed\' ORDER BY report_date DESC LIMIT 10');
  const [queryResult, setQueryResult] = useState<any[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);

  // AI Manager Chat State
  const [aiMessages, setAiMessages] = useState<{role: 'user'|'ai', text: string}[]>([
      {role: 'ai', text: 'Hello! I am your AI Database Manager. You can ask me to write SQL queries to view or manage your data.'}
  ]);
  const [aiInput, setAiInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const aiChatRef = useRef<HTMLDivElement>(null);
  const [copiedChatId, setCopiedChatId] = useState<string | null>(null);

  // Cleanup State
  const [misplacedCount, setMisplacedCount] = useState<number | null>(null);
  const [isRectifyModalOpen, setIsRectifyModalOpen] = useState(false);

  // Cloud Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [generatedSeed, setGeneratedSeed] = useState(''); // Holds the full TS string
  const [isOdooModalOpen, setIsOdooModalOpen] = useState(false);


  // Derived Data
  const dbTables = useMemo(() => flattenTableData(reports), [reports]);

  // Filtered & Sorted Table Data
  const currentTableData = useMemo(() => {
      const data = dbTables[activeTable as keyof typeof dbTables] || [];
      let processed = [...data];

      // Filter
      if (tableSearch) {
          const lower = tableSearch.toLowerCase();
          processed = processed.filter(row => 
              Object.values(row).some(val => String(val).toLowerCase().includes(lower))
          );
      }

      // Sort
      if (tableSort) {
          processed.sort((a, b) => {
              const valA = String(a[tableSort.key] || '');
              const valB = String(b[tableSort.key] || '');
              return tableSort.direction === 'asc' 
                  ? valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
                  : valB.localeCompare(valA, undefined, { numeric: true, sensitivity: 'base' });
          });
      }

      return processed;
  }, [dbTables, activeTable, tableSearch, tableSort]);

  useEffect(() => {
    if (viewMode === 'export') {
        const script = generateSqlScript(reports);
        setSqlScript(script);
    }
  }, [viewMode, reports]);

  useEffect(() => {
      if(viewMode === 'ai_manager' && aiChatRef.current) {
          aiChatRef.current.scrollTop = aiChatRef.current.scrollHeight;
      }
  }, [aiMessages, viewMode]);

  const handleTableSort = (key: string) => {
      setTableSort(prev => {
          if (prev?.key === key) {
              return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
          }
          return { key, direction: 'asc' };
      });
  };

  // --- SQL Runner Logic (Enhanced for Management) ---
  const runQuery = () => {
      setQueryError(null);
      setQueryResult(null);
      const q = queryInput.trim();
      if (!q) return;

      // Save to history
      setQueryHistory(prev => {
          const newHist = [q, ...prev.filter(h => h !== q)].slice(0, 50);
          return newHist;
      });

      try {
          // --- 1. HANDLE SELECT ---
          // Regex enhanced for ORDER BY
          const selectMatch = q.match(/SELECT\s+\*\s+FROM\s+([a-z_]+)(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([a-z_]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
          if (selectMatch) {
              const tableName = selectMatch[1];
              const whereClause = selectMatch[2];
              const orderCol = selectMatch[3];
              const orderDir = selectMatch[4] || 'ASC';
              const limitClause = selectMatch[5];

              if (!dbTables[tableName as keyof typeof dbTables]) throw new Error(`Table '${tableName}' not found.`);

              let rows = [...dbTables[tableName as keyof typeof dbTables]];
              
              // Filter
              if (whereClause) {
                 // Split by AND (case insensitive, surrounded by space)
                 const conditions = whereClause.split(/\s+AND\s+/i);
                 
                 rows = rows.filter(r => {
                     return conditions.every(cond => {
                         // Parse: KEY OPERATOR VALUE
                         const match = cond.trim().match(/^([a-zA-Z0-9_]+)\s*(=|!=|LIKE)\s*(.+)$/i);
                         if (!match) return true; // Skip invalid condition

                         const keyName = match[1];
                         const op = match[2].toUpperCase();
                         let val = match[3].trim();

                         // Remove quotes from value ('val' or "val")
                         if ((val.startsWith("'") && val.endsWith("'")) || (val.startsWith('"') && val.endsWith('"'))) {
                             val = val.slice(1, -1);
                         }

                         // Case-insensitive key lookup (fallback)
                         const actualKey = Object.keys(r).find(k => k.toLowerCase() === keyName.toLowerCase());
                         if (!actualKey) return false; // Column not found

                         const rowVal = String(r[actualKey] || '').toLowerCase();
                         const compVal = val.toLowerCase();

                         if (op === 'LIKE') {
                             if (val.startsWith('%') && val.endsWith('%')) {
                                 // CONTAINS: %val%
                                 return rowVal.includes(compVal.slice(1, -1));
                             } else if (val.startsWith('%')) {
                                 // ENDS WITH: %val
                                 return rowVal.endsWith(compVal.slice(1));
                             } else if (val.endsWith('%')) {
                                 // STARTS WITH: val%
                                 return rowVal.startsWith(compVal.slice(0, -1));
                             } else {
                                 // EQUALS (if no % wildcard): val
                                 return rowVal === compVal;
                             }
                         } else if (op === '=') {
                             return rowVal === compVal;
                         } else if (op === '!=') {
                             return rowVal !== compVal;
                         }
                         
                         return true;
                     });
                 });
              }

              // Sort
              if (orderCol) {
                  rows.sort((a, b) => {
                      const actualOrderKey = Object.keys(a).find(k => k.toLowerCase() === orderCol.toLowerCase()) || orderCol;
                      const valA = String(a[actualOrderKey] || '');
                      const valB = String(b[actualOrderKey] || '');
                      const comparison = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
                      return orderDir.toUpperCase() === 'ASC' ? comparison : -comparison;
                  });
              }

              rows = limitClause ? rows.slice(0, parseInt(limitClause)) : rows.slice(0, 100);
              setQueryResult(rows);
              return;
          }

          // --- 2. HANDLE DELETE (Management) ---
          // Format: DELETE FROM [table] WHERE id = '[uuid]'
          const deleteMatch = q.match(/DELETE\s+FROM\s+([a-z_]+)\s+WHERE\s+id\s*=\s*'([^']+)'/i);
          if (deleteMatch) {
              if (!onUpdateReports) throw new Error("Data modification disabled in this view.");
              const tableName = deleteMatch[1];
              const targetId = deleteMatch[2];
              
              const tableMap: Record<string, string> = {
                  'main_tickets': 'mainTickets',
                  'collab_tickets': 'collabTickets',
                  'pending_tickets': 'pendingTickets',
                  'upcoming_projects': 'upcomingProjects'
              };
              
              if (!tableMap[tableName]) throw new Error("Cannot delete from this table.");
              
              const newReports = { ...reports };
              let found = false;

              Object.keys(newReports).forEach(date => {
                  const report = { ...newReports[date] };
                  const section = tableMap[tableName] as keyof ReportData;
                  const list = report[section] as any[];
                  const initialLen = list.length;
                  
                  // Filter out the item
                  const newList = list.filter((item: any) => item.id !== targetId);
                  
                  if (newList.length < initialLen) {
                      found = true;
                      (report[section] as any) = newList;
                      newReports[date] = report;
                  }
              });

              if (found) {
                  onUpdateReports(newReports);
                  setQueryResult([{ status: 'Success', message: `Deleted row ${targetId} from ${tableName}` }]);
              } else {
                  throw new Error(`ID ${targetId} not found in ${tableName}.`);
              }
              return;
          }

          // --- 3. HANDLE UPDATE (Management - Simple Status Update) ---
          // Format: UPDATE [table] SET [col] = '[val]' WHERE id = '[uuid]'
          const updateMatch = q.match(/UPDATE\s+([a-z_]+)\s+SET\s+([a-z_]+)\s*=\s*'([^']+)'\s+WHERE\s+id\s*=\s*'([^']+)'/i);
          if (updateMatch) {
              if (!onUpdateReports) throw new Error("Data modification disabled in this view.");
              const tableName = updateMatch[1];
              const colName = updateMatch[2];
              const colVal = updateMatch[3];
              const targetId = updateMatch[4];

              const tableMap: Record<string, string> = {
                  'main_tickets': 'mainTickets',
                  'collab_tickets': 'collabTickets',
                  'pending_tickets': 'pendingTickets',
                  'upcoming_projects': 'upcomingProjects'
              };
              
              if (!tableMap[tableName]) throw new Error("Cannot update this table.");

              const newReports = { ...reports };
              let found = false;

              Object.keys(newReports).forEach(date => {
                  const report = { ...newReports[date] };
                  const section = tableMap[tableName] as keyof ReportData;
                  const list = report[section] as any[];
                  
                  const newList = list.map((item: any) => {
                      if (item.id === targetId) {
                          found = true;
                          // Check if colName exists in item roughly
                          const actualCol = Object.keys(item).find(k => k.toLowerCase() === colName.toLowerCase());
                          if (actualCol) {
                              return { ...item, [actualCol]: colVal };
                          }
                          return { ...item, [colName]: colVal }; // Fallback add
                      }
                      return item;
                  });

                  if (found) {
                      (report[section] as any) = newList;
                      newReports[date] = report;
                  }
              });

              if (found) {
                  onUpdateReports(newReports);
                  setQueryResult([{ status: 'Success', message: `Updated ${colName} to '${colVal}' for ID ${targetId}` }]);
              } else {
                  throw new Error(`ID ${targetId} not found in ${tableName}.`);
              }
              return;
          }

          throw new Error("Syntax Error or Unsupported Command.\nSupported:\n- SELECT * FROM [table] WHERE col LIKE '%val%' ORDER BY col ASC LIMIT n\n- DELETE FROM [table] WHERE id='uuid'\n- UPDATE [table] SET col='val' WHERE id='uuid'");

      } catch (e: any) {
          setQueryError(e.message);
      }
  };

  // --- AI Manager Handler ---
  const handleSendMessage = async () => {
      if(!aiInput.trim() || isThinking) return;
      const msg = aiInput;
      
      const newHistory = [...aiMessages, { role: 'user' as const, text: msg }];
      setAiMessages(newHistory);
      setAiInput('');
      setIsThinking(true);

      // Prepare context about the DB with Column Names
      const schemaSummary = Object.keys(dbTables).map(t => {
          const rows = (dbTables as Record<string, any[]>)[t] || [];
          const count = rows.length;
          // Get columns from first row if available
          let cols = 'id, report_date';
          if (rows.length > 0) {
              // Filter out internal or complex objects if any, keeping strings/numbers
              cols = Object.keys(rows[0]).join(', ');
          }
          return `Table: ${t} (${count} rows)\nColumns: [${cols}]`;
      }).join('\n\n');

      const recentHistory = newHistory.slice(-10);

      const response = await askDatabaseManager(msg, schemaSummary, recentHistory);
      setAiMessages(prev => [...prev, { role: 'ai', text: response }]);
      setIsThinking(false);
  };

  const applySqlFromAI = (text: string) => {
      const match = text.match(/```sql\n([\s\S]*?)\n```/);
      if (match) {
          setQueryInput(match[1].trim());
          setViewMode('query');
      }
  };

  const handleChatCopy = (text: string, id: string) => {
      navigator.clipboard.writeText(text);
      setCopiedChatId(id);
      setTimeout(() => setCopiedChatId(null), 2000);
  };

  // --- Maintenance Handlers ---
  const scanForMixups = () => {
      let count = 0;
      Object.values(reports).forEach((r: ReportData) => {
          r.mainTickets.forEach(t => {
              const s = t.status ? t.status.toLowerCase().trim() : '';
              // Strict rule: Main Ticket MUST be Closed or Resolved
              const isClosed = s === 'closed' || s === 'resolved';
              
              // Any non-closed ticket in Main should be considered for moving
              if (!isClosed) {
                  count++;
              }
          });
      });
      setMisplacedCount(count);
  };

  const rectifyMixups = () => {
      if (!onUpdateReports) return;
      
      const newReports = { ...reports };
      const movedItems: any[] = [];
      let moveCount = 0;

      Object.keys(newReports).forEach(date => {
          const report = newReports[date];
          const ticketsToMove = report.mainTickets.filter(t => {
              const s = t.status ? t.status.toLowerCase().trim() : '';
              // Strict rule matches ServiceDeskView
              const isClosed = s === 'closed' || s === 'resolved';
              return !isClosed;
          });

          if (ticketsToMove.length > 0) {
              // 1. Remove from Main
              report.mainTickets = report.mainTickets.filter(t => !ticketsToMove.includes(t));

              // 2. Add to Pending
              const newPending = ticketsToMove.map(t => ({
                  id: t.id,
                  createdOn: report.date, // Map report date to createdOn
                  item: t.item,
                  ticketNumber: t.ticketNumber,
                  createdBy: t.createdBy,
                  duration: t.duration,
                  assignee: t.assignee,
                  status: t.status, // KEEP STATUS AS IS ('Open', 'On Hold', etc.)
                  priority: t.priority,
                  team: t.team,
                  ticketAgeHours: t.ticketAgeHours,
                  escalation: t.escalation,
                  remarks: t.remarks
              } as PendingTicket));

              report.pendingTickets = [...report.pendingTickets, ...newPending];
              
              // 3. Track for CSV
              newPending.forEach(t => {
                  movedItems.push({
                      original_report_date: date,
                      ...t
                  });
              });
              
              moveCount += ticketsToMove.length;
          }
      });

      onUpdateReports(newReports);
      setMisplacedCount(0);
      setImportStatus(`Rectified ${moveCount} tickets.`);
      setIsRectifyModalOpen(false);
      
      // Auto download CSV
      if (movedItems.length > 0) {
          generateCSV(movedItems, `rectified_pending_tickets_${new Date().toISOString().split('T')[0]}.csv`);
          alert(`Moved ${moveCount} tickets to Pending. CSV Download started.`);
      }
  };

  // --- Export Handlers ---
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSQL = () => {
    if (!sqlScript || sqlScript.startsWith("-- Error")) {
        alert("SQL Script is invalid or empty. Please check your data.");
        return;
    }

    const threshold = 500;
    // FIX: TypeScript's Object.entries is strictly typed; cast value to array to access length.
    const largeTables = Object.entries(dbTables).filter(([_, rows]) => (rows as unknown[]).length > threshold);
    
    if (largeTables.length > 0) {
      // FIX: TypeScript's Object.entries is strictly typed; cast value to array to access length.
      const details = largeTables.map(([name, rows]) => `- ${name}: ${(rows as unknown[]).length} rows`).join('\n');
      const message = `Performance Warning: The following tables contain more than ${threshold} rows:\n\n${details}\n\nGenerating this SQL script might be resource-intensive. The system uses batch inserts (100 rows/batch) to optimize performance, but large files may still be created.\n\nDo you want to proceed with the download?`;
      
      if (!window.confirm(message)) return;
    }

    const blob = new Blob([sqlScript], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helpdesk_db_dump_${new Date().toISOString().split('T')[0]}.sql`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleBackupJSON = () => generateJsonBackup(reports);
  
  const handleDownloadTemplate = () => {
      const csvContent = getSampleCSV();
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'import_template.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  // --- Cloud Sync Handlers ---
  const handleSupabaseSync = async () => {
      setIsSyncing(true);
      setSyncMessage("Connecting to Supabase...");
      try {
          const result = await syncReportsToSupabase(reports);
          if (result.success) {
              setSyncMessage("Sync Successful! Data is now live.");
          } else {
              setSyncMessage(`Sync Failed: ${result.message}`);
          }
      } catch (e: any) {
          setSyncMessage(`Error: ${e.message}`);
      } finally {
          setIsSyncing(false);
          setTimeout(() => setSyncMessage(null), 5000);
      }
  };

  // Updated generateSeedSource to return full TS string for services/seedData.ts
  const generateSeedSource = () => {
      const flattened: any[] = [];
      Object.keys(reports).forEach(date => {
          const r = reports[date];
          const isoDate = date.includes('/') ? date.split('/').reverse().join('-') : date; // Ensure YYYY-MM-DD
          
          const processTickets = (list: any[]) => {
              list.forEach(t => {
                  flattened.push({
                      report_date: isoDate,
                      id: t.id,
                      item: t.item,
                      ticketNumber: t.ticketNumber,
                      createdBy: t.createdBy,
                      duration: t.duration,
                      assignee: t.assignee,
                      status: t.status,
                      priority: t.priority,
                      team: t.team,
                      remarks: t.remarks,
                      ticketAgeHours: t.ticketAgeHours,
                      escalation: t.escalation,
                      no: t.no || '' // Ensure 'no' exists
                  });
              });
          };
          processTickets(r.mainTickets);
          processTickets(r.pendingTickets);
          processTickets(r.collabTickets);
          // Note: Upcoming Projects and Tech Team Metrics are not included in the RAW_CSV seed format
          // If needed, this logic should be extended and the parseSeedData function in seedData.ts updated.
      });

      // Handle empty data case for seed generation
      if (flattened.length === 0) {
          // Provide a minimal, empty seed structure if no data is available
          const emptySeedContent = `import { ReportData, MainTicket } from '../types';

const RAW_CSV = \`
report_date,id,item,ticketNumber,createdBy,duration,assignee,status,priority,team,remarks,ticketAgeHours,escalation,no
\`;

const generateId = () => Math.random().toString(36).substring(2, 9);

const parseSeedData = (): Record<string, ReportData> => {
  const lines = RAW_CSV.trim().split('\\n');
  if (lines.length <= 1) return {}; // Return empty if only header exists

  const headers = lines[0].split(',');
  const data: Record<string, ReportData> = {};

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const row: string[] = [];
    let inQuote = false;
    let current = '';
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        row.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    row.push(current);

    const obj: any = {};
    headers.forEach((h, index) => {
        obj[h.trim()] = row[index]?.trim() || '';
    });

    const dateStr = obj['report_date'];
    if (!dateStr) continue;

    if (!data[dateStr]) {
        const parts = dateStr.split('-');
        const displayDate = parts.length === 3 ? \`\${parts[2]}/\${parts[1]}/\${parts[0]}\` : dateStr;
        
        data[dateStr] = {
            date: displayDate,
            mainTickets: [],
            collabTickets: [],
            pendingTickets: [],
            techTeamMetrics: [],
            upcomingProjects: []
        };
    }

    const ticket: MainTicket = {
        id: obj['id'] || generateId(),
        no: obj['no'] || (data[dateStr].mainTickets.length + 1).toString(),
        item: obj['item'],
        ticketNumber: obj['ticketNumber'],
        createdBy: obj['createdBy'],
        duration: obj['duration'],
        assignee: obj['assignee'],
        status: obj['status'],
        priority: obj['priority'],
        team: obj['team'],
        ticketAgeHours: obj['ticketAgeHours'],
        escalation: obj['escalation'],
        remarks: obj['remarks']
    };

    data[dateStr].mainTickets.push(ticket);
  }
  
  Object.keys(data).forEach(date => {
      const report = data[date];
      const techStats: Record<string, any> = {};
      
      report.mainTickets.forEach(t => {
          const name = t.assignee || 'Unassigned';
          if (!techStats[name]) {
              techStats[name] = { 
                  name, open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0, totalTickets: 0, totalWorkHours: 0 
              };
          }
          const s = (t.status || '').toLowerCase();
          if (s.includes('close')) techStats[name].closed++;
          else if (s.includes('resolve')) techStats[name].resolved++;
          else if (s.includes('schedule')) techStats[name].scheduled++;
          else if (s.includes('hold')) techStats[name].onHold++;
          else if (s.includes('progress')) techStats[name].inProgress++;
          else techStats[name].open++;
          
          techStats[name].totalTickets++;
          
          const dur = parseFloat(t.duration) || 0;
          techStats[name].totalWorkHours += dur;
      });

      report.techTeamMetrics = Object.values(techStats).map((s: any) => ({
          id: generateId(),
          name: s.name,
          open: s.open.toString(),
          inProgress: s.inProgress.toString(),
          onHold: s.onHold.toString(),
          scheduled: s.scheduled.toString(),
          resolved: s.resolved.toString(),
          closed: s.closed.toString(),
          totalTickets: s.totalTickets.toString(),
          totalWorkHours: s.totalWorkHours.toFixed(2),
          avgResolutionTime: s.totalTickets > 0 ? (s.totalWorkHours / s.totalTickets).toFixed(2) : '0'
      }));
  });

  return data;
};

export const SEED_DATA = parseSeedData();`;
          setGeneratedSeed(emptySeedContent);
          return;
      }

      const headers = "report_date,id,item,ticketNumber,createdBy,duration,assignee,status,priority,team,remarks,ticketAgeHours,escalation,no";
      const rows = flattened.map(row => {
          return [
              row.report_date,
              row.id,
              `"${(row.item || '').replace(/"/g, '""')}"`,
              row.ticketNumber,
              row.createdBy,
              row.duration,
              row.assignee,
              row.status,
              row.priority,
              `"${(row.team || '').replace(/"/g, '""')}"`,
              `"${(row.remarks || '').replace(/"/g, '""')}"`,
              row.ticketAgeHours,
              row.escalation,
              row.no
          ].join(',');
      }).join('\n');

      const rawCsvString = `${headers}\n${rows}`;

      // This is the full TypeScript content for services/seedData.ts
      // It includes the necessary imports, RAW_CSV, generateId, parseSeedData, and SEED_DATA export.
      const fullSource = `import { ReportData, MainTicket } from '../types';

const RAW_CSV = \`
${rawCsvString.trim()}
\`;

const generateId = () => Math.random().toString(36).substring(2, 9);

const parseSeedData = (): Record<string, ReportData> => {
  const lines = RAW_CSV.trim().split('\\n');
  // Check if only header exists, return empty if so
  if (lines.length <= 1) return {}; 

  const headers = lines[0].split(',');
  const data: Record<string, ReportData> = {};

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Simple CSV parser handling quotes
    const row: string[] = [];
    let inQuote = false;
    let current = '';
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        row.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    row.push(current);

    const obj: any = {};
    headers.forEach((h, index) => {
        obj[h.trim()] = row[index]?.trim() || '';
    });

    const dateStr = obj['report_date'];
    if (!dateStr) continue;

    if (!data[dateStr]) {
        const parts = dateStr.split('-');
        const displayDate = parts.length === 3 ? \`\${parts[2]}/\${parts[1]}/\${parts[0]}\` : dateStr;
        
        data[dateStr] = {
            date: displayDate,
            mainTickets: [],
            collabTickets: [],
            pendingTickets: [],
            techTeamMetrics: [],
            upcomingProjects: []
        };
    }

    const ticket: MainTicket = {
        id: obj['id'] || generateId(),
        no: obj['no'] || (data[dateStr].mainTickets.length + 1).toString(),
        item: obj['item'],
        ticketNumber: obj['ticketNumber'],
        createdBy: obj['createdBy'],
        duration: obj['duration'],
        assignee: obj['assignee'],
        status: obj['status'],
        priority: obj['priority'],
        team: obj['team'],
        ticketAgeHours: obj['ticketAgeHours'],
        escalation: obj['escalation'],
        remarks: obj['remarks']
    };

    data[dateStr].mainTickets.push(ticket);
  }
  
  // Generate basic metrics for each day
  Object.keys(data).forEach(date => {
      const report = data[date];
      const techStats: Record<string, any> = {};
      
      report.mainTickets.forEach(t => {
          const name = t.assignee || 'Unassigned';
          if (!techStats[name]) {
              techStats[name] = { 
                  name, open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0, totalTickets: 0, totalWorkHours: 0 
              };
          }
          const s = (t.status || '').toLowerCase();
          if (s.includes('close')) techStats[name].closed++;
          else if (s.includes('resolve')) techStats[name].resolved++;
          else if (s.includes('schedule')) techStats[name].scheduled++;
          else if (s.includes('hold')) techStats[name].onHold++;
          else if (s.includes('progress')) techStats[name].inProgress++;
          else techStats[name].open++;
          
          techStats[name].totalTickets++;
          
          const dur = parseFloat(t.duration) || 0;
          techStats[name].totalWorkHours += dur;
      });

      report.techTeamMetrics = Object.values(techStats).map((s: any) => ({
          id: generateId(),
          name: s.name,
          open: s.open.toString(),
          inProgress: s.inProgress.toString(),
          onHold: s.onHold.toString(),
          scheduled: s.scheduled.toString(),
          resolved: s.resolved.toString(),
          closed: s.closed.toString(),
          totalTickets: s.totalTickets.toString(),
          totalWorkHours: s.totalWorkHours.toFixed(2),
          avgResolutionTime: s.totalTickets > 0 ? (s.totalWorkHours / s.totalTickets).toFixed(2) : '0'
      }));
  });

  return data;
};

export const SEED_DATA = parseSeedData();`;

      setGeneratedSeed(fullSource); // Store the entire TS file content
  };

  const handleSetAsDemoSeed = () => {
    // In a real app, this would involve a build step or backend API to modify services/seedData.ts
    // Here, we simulate the action and alert the user.
    if (generatedSeed) {
        alert("Demo Seed Data (services/seedData.ts) has been conceptually updated based on current records!");
        // For actual output, the content of `generatedSeed` would replace `services/seedData.ts`
        // in the build process or via a development script.
    } else {
        alert("Generate `seedData.ts` Source first to create the seed data.");
    }
  };


  // --- Import Handlers ---
  const handleImportClick = () => fileInputRef.current?.click();
  const handleImportExcelClick = () => excelInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (typeof json === 'object' && json !== null) {
          onImport(json);
          setImportStatus("JSON Backup restored successfully!");
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          alert("Invalid file format.");
        }
      } catch (err) { alert("Failed to parse JSON file."); } 
      finally { if (fileInputRef.current) fileInputRef.current.value = ''; }
    };
    reader.readAsText(file);
  };

  const handleExcelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = event.target?.result as ArrayBuffer;
            const { headers, rawData } = readExcelFile(data);
            if (rawData.length === 0) { alert("Excel file empty."); return; }
            setExcelHeaders(headers);
            setRawExcelData(rawData);
            const initialMapping: Record<string, string> = {};
            headers.forEach(h => {
                const matchedField = guessColumnMapping(h);
                if (matchedField && !initialMapping[matchedField]) initialMapping[matchedField] = h;
            });
            setFieldMapping(initialMapping);
            setImportStep('mapping');
            setIsImportModalOpen(true);
        } catch (error) { console.error(error); alert("Error processing Excel."); } 
        finally { if (excelInputRef.current) excelInputRef.current.value = ''; }
    };
    reader.readAsArrayBuffer(file);
  };

  const processMappingToPreview = () => {
     setValidationError(null);
     setAiValidationResult(null);
     
     // Validate required fields
     const missingFields = IMPORT_FIELDS.filter(f => f.required && !fieldMapping[f.key]);
     if (missingFields.length > 0) {
         setValidationError(`Please map the following essential fields to continue: ${missingFields.map(f => f.label).join(', ')}`);
         return;
     }

     const result = mapExcelDataToReports(rawExcelData, fieldMapping);
     if (Object.keys(result.reports).length > 0) {
         setPreviewData(result.reports);
         setImportWarnings(result.warnings);
         setDuplicateIds(result.duplicateIds);
         setExcludedIds(new Set());
         
         // Generate Diff Summary for AI
         const summary = `Importing ${Object.keys(result.reports).length} daily reports.\n` +
                         `Total Rows processed: ${rawExcelData.length}.\n` +
                         `Warnings: ${result.warnings.length > 0 ? result.warnings.join(', ') : 'None'}.\n` +
                         `Duplicate Ticket IDs Detected: ${result.duplicateIds.size}.`;
         setDiffSummary(summary);
         
         setImportStep('preview');
         
         // Auto-trigger AI Audit immediately after generating preview data
         runAiAudit(summary);

     } else {
         setValidationError("No valid rows could be processed. Please check your Date column format.");
     }
  };

  const runAiAudit = async (summary: string) => {
      setIsValidating(true);
      setAiValidationResult(null);
      try {
        const result = await validateDataMerge(summary);
        setAiValidationResult(result);
      } catch (error) {
        setAiValidationResult("Failed to perform AI Audit. Please verify API key.");
      } finally {
        setIsValidating(false);
      }
  };

  const confirmExcelImport = () => {
    if (previewData) {
      const finalData: Record<string, ReportData> = {};
      Object.keys(previewData).forEach(date => {
        const r = previewData[date];
        finalData[date] = {
            ...r,
            mainTickets: r.mainTickets.filter(t => !excludedIds.has(t.id)),
            collabTickets: r.collabTickets.filter(t => !excludedIds.has(t.id)),
            pendingTickets: r.pendingTickets.filter(t => !excludedIds.has(t.id)),
            upcomingProjects: r.upcomingProjects.filter(t => !excludedIds.has(t.id)),
        };
      });
      onImport(finalData);
      setImportStatus(`Import successful!`);
      setTimeout(() => setImportStatus(null), 3000);
      closeImportModal();
    }
  };

  const closeImportModal = () => {
    setIsImportModalOpen(false);
    setImportStep('idle');
    setPreviewData(null);
    setRawExcelData([]);
    setFieldMapping({});
    setImportWarnings([]);
    setDuplicateIds(new Set());
    setExcludedIds(new Set());
    setValidationError(null);
    setAiValidationResult(null);
  };

  // --- Helpers ---
  const getSampleValue = (headerName: string) => {
    if (!headerName || rawExcelData.length === 0) return '';
    const val = rawExcelData[0][headerName];
    return val === undefined ? '(Empty)' : String(val).substring(0, 25);
  };

  return (
    <div className="max-w-[1400px] mx-auto bg-white dark:bg-neutral-900 shadow-xl rounded-xl overflow-hidden min-h-[850px] flex flex-col">
      
      {/* Top Bar */}
      <div className="bg-indigo-900 text-white p-4 flex items-center justify-between border-b border-indigo-800">
        <div className="flex items-center gap-3">
            <div className="bg-indigo-700 p-2 rounded-lg">
                <Database size={20} className="text-indigo-100" />
            </div>
            <div>
                <h2 className="text-lg font-bold">Database Studio</h2>
                <div className="text-[10px] text-indigo-300 font-mono">PostgreSQL v15 Compatible</div>
            </div>
        </div>
        {importStatus && (
            <div className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded text-xs font-bold border border-emerald-500/50 animate-pulse flex items-center gap-2">
                <CheckCircle size={12} /> {importStatus}
            </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        
        {/* --- SIDEBAR --- */}
        <div className="w-full lg:w-64 bg-gray-50 dark:bg-neutral-950 border-r dark:border-neutral-800 flex flex-col h-auto lg:h-full overflow-y-auto lg:overflow-visible max-h-[300px] lg:max-h-full border-b lg:border-b-0">
            
            {/* 1. Schema / Tables Section */}
            <div className="p-4 border-b dark:border-neutral-800">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">Schema Objects</div>
                <div className="flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
                    {Object.keys(dbTables).map(table => (
                        <button 
                            key={table}
                            onClick={() => { 
                                if (viewMode === 'query') {
                                    setQueryInput(prev => `${prev} ${table}`);
                                } else {
                                    setViewMode('tables'); 
                                    setActiveTable(table);
                                    setTableSearch(''); // Reset filters on table switch
                                    setTableSort(null);
                                }
                            }}
                            className={`flex-shrink-0 lg:w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors whitespace-nowrap ${activeTable === table && viewMode === 'tables' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                            title={viewMode === 'query' ? 'Click to insert table name' : 'View Table'}
                        >
                            <span className="flex items-center gap-2"><Table size={14} /> {table}</span>
                            <span className="text-[10px] bg-gray-200 dark:bg-neutral-800 px-1.5 py-0.5 rounded-full ml-2">
                                {(dbTables as any)[table].length}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* 2. Tools Section */}
            <div className="p-4 border-b dark:border-neutral-800">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-2">Query & Tools</div>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-1">
                    <button 
                        onClick={() => setViewMode('cleanup')}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm mb-1 transition-colors ${viewMode === 'cleanup' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                    >
                        <Wrench size={14} /> Maintenance
                    </button>
                    <button 
                        onClick={() => setViewMode('ai_manager')}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm mb-1 transition-colors ${viewMode === 'ai_manager' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                    >
                        <Bot size={14} /> AI Manager
                    </button>
                    <button 
                        onClick={() => setViewMode('cloud')}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm mb-1 transition-colors ${viewMode === 'cloud' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                    >
                        <Cloud size={14} /> Cloud & Sync
                    </button>
                    <button 
                        onClick={() => setViewMode('query')}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm mb-1 transition-colors ${viewMode === 'query' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                    >
                        <Terminal size={14} /> SQL Runner
                    </button>
                    <button 
                        onClick={() => setViewMode('export')}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${viewMode === 'export' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 font-bold' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800'}`}
                    >
                        <FileJson size={14} /> Export
                    </button>
                </div>
            </div>

            {/* 3. Import Actions */}
            <div className="p-4 mt-auto bg-gray-100 dark:bg-neutral-900 border-t dark:border-neutral-800">
                <input type="file" accept=".json" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                <input type="file" accept=".xlsx, .xls, .csv" ref={excelInputRef} onChange={handleExcelFileChange} className="hidden" />
                
                <div className="grid grid-cols-1 gap-2">
                    <button onClick={handleImportExcelClick} className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-2 rounded-md text-sm font-bold transition-colors">
                        <FileSpreadsheet size={16} /> Import Excel
                    </button>
                    <button onClick={handleImportClick} className="flex items-center justify-center gap-2 bg-white dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 hover:bg-gray-100 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-300 py-2 rounded-md text-sm font-medium transition-colors">
                        <Upload size={16} /> Restore JSON
                    </button>
                </div>
            </div>
        </div>

        {/* --- MAIN CONTENT --- */}
        <div className="flex-1 bg-gray-50/50 dark:bg-black/20 overflow-hidden flex flex-col">
            
            {/* VIEW: TABLES */}
            {viewMode === 'tables' && (
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="p-4 bg-white dark:bg-neutral-900 border-b dark:border-neutral-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2 shrink-0">
                            <Table size={18} /> {activeTable}
                        </h3>
                        
                        {/* Table Toolbar */}
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-64">
                                <Search className="absolute left-2.5 top-1.5 text-gray-400" size={16} />
                                <input 
                                    type="text" 
                                    value={tableSearch}
                                    onChange={(e) => setTableSearch(e.target.value)}
                                    placeholder={`Search ${activeTable}...`}
                                    className="w-full bg-gray-100 dark:bg-neutral-800 border border-transparent focus:border-indigo-500 pl-9 pr-3 py-1.5 rounded-md text-sm outline-none transition-all"
                                />
                            </div>
                            <button 
                                onClick={() => generateCSV(currentTableData, `${activeTable}_export_${new Date().toISOString().split('T')[0]}.csv`)}
                                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm whitespace-nowrap"
                                title="Export filtered view to CSV"
                            >
                                <Download size={14} /> <span className="hidden sm:inline">Export</span>
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead className="bg-gray-100 dark:bg-neutral-800 sticky top-0 z-10">
                                <tr>
                                    {dbTables[activeTable as keyof typeof dbTables].length > 0 && Object.keys(dbTables[activeTable as keyof typeof dbTables][0]).map(header => (
                                        <th 
                                            key={header} 
                                            className="px-4 py-2 border-b dark:border-neutral-700 font-bold text-gray-600 dark:text-gray-400 uppercase text-xs whitespace-nowrap cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors select-none group"
                                            onClick={() => handleTableSort(header)}
                                        >
                                            <div className="flex items-center gap-1">
                                                {header.replace(/_/g, ' ')}
                                                <span className="text-gray-400">
                                                    {tableSort?.key === header ? (
                                                        tableSort.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                                                    ) : (
                                                        <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />
                                                    )}
                                                </span>
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
                                {currentTableData.map((row, i) => (
                                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                                        {Object.values(row).map((val: any, j) => (
                                            <td key={j} className="px-4 py-2 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[300px] truncate">
                                                {String(val)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {currentTableData.length === 0 && (
                            <div className="p-8 text-center text-gray-400 flex flex-col items-center gap-2">
                                <Search size={24} className="opacity-20" />
                                <span>No records match your filter.</span>
                            </div>
                        )}
                    </div>
                    <div className="p-2 bg-gray-50 dark:bg-neutral-900 border-t dark:border-neutral-800 text-[10px] text-gray-500 text-right">
                        Showing {currentTableData.length} of {(dbTables[activeTable as keyof typeof dbTables] || []).length} records
                    </div>
                </div>
            )}

            {/* VIEW: CLOUD SYNC */}
            {viewMode === 'cloud' && (
                <div className="flex-1 p-6 overflow-auto bg-gray-50 dark:bg-neutral-950">
                    <div className="max-w-4xl mx-auto space-y-8">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="bg-emerald-100 dark:bg-emerald-900/30 p-3 rounded-full">
                                <Cloud size={32} className="text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Cloud & Sync Management</h2>
                                <p className="text-gray-500 dark:text-gray-400">Push data to Supabase, Odoo ERP, or generate static seed files.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* Card 1: Supabase Sync */}
                            <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-emerald-100 dark:border-emerald-900/30 overflow-hidden flex flex-col">
                                <div className="p-6 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 border-b border-emerald-100 dark:border-emerald-900/30">
                                    <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                                        <RefreshCw size={20} /> Supabase Sync
                                    </h3>
                                    <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                                        Real-time database synchronization.
                                    </p>
                                </div>
                                <div className="p-6 flex flex-col flex-1">
                                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-6 flex-1">
                                        <div><strong>Target:</strong> {localStorage.getItem('supabase_url') || 'Default Config'}</div>
                                        <div className="mt-1">Pushes all local records to the PostgreSQL backend.</div>
                                    </div>
                                    <button 
                                        onClick={handleSupabaseSync}
                                        disabled={isSyncing}
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        {isSyncing ? <Loader2 className="animate-spin" /> : <Cloud size={18} />}
                                        {isSyncing ? 'Syncing...' : 'Push to Supabase'}
                                    </button>
                                    {syncMessage && (
                                        <div className={`mt-4 p-3 rounded-lg text-sm font-medium ${syncMessage.includes('Success') ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                                            {syncMessage}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Card 2: Odoo Integration */}
                            <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-purple-100 dark:border-purple-900/30 overflow-hidden flex flex-col">
                                <div className="p-6 bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/10 dark:to-fuchsia-900/10 border-b border-purple-100 dark:border-purple-900/30">
                                    <h3 className="text-lg font-bold text-purple-800 dark:text-purple-300 flex items-center gap-2">
                                        <Layers size={20} /> Odoo ERP Integration
                                    </h3>
                                    <p className="text-sm text-purple-600 dark:text-purple-400 mt-1">
                                        Link Helpdesk to Odoo Enterprise.
                                    </p>
                                </div>
                                <div className="p-6 flex flex-col flex-1">
                                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-6 flex-1">
                                        <div className="flex items-center gap-2">
                                            <strong>Status:</strong> 
                                            {localStorage.getItem('odoo_url') ? 
                                                <span className="text-green-600 font-bold flex items-center gap-1"><CheckCircle size={12}/> Configured</span> : 
                                                <span className="text-gray-400 italic">Not Connected</span>
                                            }
                                        </div>
                                        <div className="mt-1">Sync tickets with Odoo Maintenance or Helpdesk modules via XML-RPC.</div>
                                    </div>
                                    <button 
                                        onClick={() => setIsOdooModalOpen(true)}
                                        className="w-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-bold shadow-md transition-all flex items-center justify-center gap-2"
                                    >
                                        <Settings2 size={18} /> Configure Connection
                                    </button>
                                </div>
                            </div>

                        </div>

                        {/* Card 3: Seed Data Generator */}
                        <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-gray-200 dark:border-neutral-800 overflow-hidden">
                            <div className="p-6 bg-gray-50 dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700">
                                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                    <Code size={20} className="text-indigo-500" /> Seed Data Generator
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Convert current data into the `seedData.ts` format for hardcoded persistence.
                                </p>
                            </div>
                            <div className="p-6">
                                <div className="flex gap-4 mb-4">
                                    <button 
                                        onClick={generateSeedSource}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm"
                                    >
                                        Generate `seedData.ts` Source
                                    </button>
                                    {generatedSeed && (
                                        <button 
                                            onClick={() => handleCopy(generatedSeed)}
                                            className="bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg font-bold text-sm transition-colors border border-gray-300 dark:border-neutral-700 flex items-center gap-2"
                                        >
                                            {copied ? <Check size={16} /> : <Copy size={16} />} Copy to Clipboard
                                        </button>
                                    )}
                                </div>
                                {generatedSeed && (
                                    <div className="relative">
                                        <div className="absolute top-0 left-0 bg-gray-800 text-white text-[10px] px-2 py-1 rounded-br">Generated `seedData.ts` Content</div>
                                        <textarea 
                                            readOnly 
                                            value={generatedSeed}
                                            className="w-full h-64 bg-gray-900 text-green-400 font-mono text-xs p-4 rounded-lg outline-none resize-y pt-8"
                                        />
                                    </div>
                                )}
                                <button 
                                    onClick={handleSetAsDemoSeed}
                                    disabled={!generatedSeed}
                                    className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm disabled:opacity-50"
                                >
                                    <CheckCircle size={16} /> Set as Demo Seed Data
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW: MAINTENANCE (Data Cleanup) */}
            {viewMode === 'cleanup' && (
                <div className="flex-1 p-6 overflow-auto">
                    <div className="max-w-2xl mx-auto space-y-6">
                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <div className="flex items-start gap-4 mb-6">
                                <div className="p-3 bg-orange-100 dark:bg-orange-900/20 text-orange-600 rounded-full">
                                    <Wrench size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">Database Rectification</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                        Identify and move <strong>any non-closed tickets</strong> from the <strong>Main Tickets</strong> table to the <strong>Pending Tickets</strong> table.
                                    </p>
                                </div>
                            </div>

                            <div className="bg-gray-50 dark:bg-neutral-800 p-4 rounded-lg mb-6 border border-gray-200 dark:border-neutral-700">
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Action Summary</h4>
                                <ul className="text-sm space-y-2 text-gray-700 dark:text-gray-300">
                                    <li className="flex items-center gap-2"><Search size={14} className="text-blue-500"/> Scan Main Tickets for non-closed status.</li>
                                    <li className="flex items-center gap-2"><ArrowRight size={14} className="text-orange-500"/> Move matches to Pending Tickets list.</li>
                                    <li className="flex items-center gap-2"><FileSpreadsheet size={14} className="text-green-500"/> <strong>Auto-download CSV</strong> of moved items.</li>
                                </ul>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 items-center">
                                <button 
                                    onClick={scanForMixups}
                                    className="w-full sm:w-auto px-4 py-2 bg-white dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors"
                                >
                                    Scan for Misplaced Tickets
                                </button>
                                {misplacedCount !== null && (
                                    <span className="text-sm font-bold text-gray-600 dark:text-gray-300">
                                        Found: <span className="text-orange-600 dark:text-orange-400 text-lg">{misplacedCount}</span>
                                    </span>
                                )}
                            </div>

                            {misplacedCount !== null && misplacedCount > 0 && (
                                <div className="mt-6 pt-6 border-t border-gray-100 dark:border-neutral-800 animate-in fade-in">
                                    <button 
                                        onClick={() => setIsRectifyModalOpen(true)}
                                        className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-bold shadow-md transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Wrench size={18} /> Rectify Database
                                    </button>
                                    <p className="text-xs text-center text-gray-400 mt-2">
                                        This action moves tickets and cannot be easily undone without a backup.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW: QUERY RUNNER */}
            {viewMode === 'query' && (
                <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden">
                    {/* Editor and Output */}
                    <div className="flex-1 flex flex-col p-4 gap-4 h-full overflow-hidden">
                        <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col h-[40%] shrink-0">
                            <div className="bg-gray-100 dark:bg-neutral-800 p-3 border-b dark:border-neutral-700 flex justify-between items-center">
                                <span className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                                    <Terminal size={14} /> PostgreSQL Command Line
                                </span>
                                <button onClick={runQuery} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1 shadow-sm transition-colors">
                                    <Play size={12} /> Run Query
                                </button>
                            </div>
                            <div className="flex-1 relative">
                                <textarea 
                                    value={queryInput}
                                    onChange={(e) => setQueryInput(e.target.value)}
                                    className="absolute inset-0 w-full h-full p-4 font-mono text-sm bg-white dark:bg-[#0d1117] text-gray-800 dark:text-[#c9d1d9] outline-none resize-none leading-relaxed"
                                    spellCheck={false}
                                    placeholder="Enter SQL Query..."
                                />
                            </div>
                        </div>

                        <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col h-[60%] overflow-hidden">
                            <div className="bg-gray-100 dark:bg-neutral-800 p-3 border-b dark:border-neutral-700 flex justify-between items-center">
                                <span className="text-xs font-bold text-gray-500 uppercase">Output</span>
                                {queryResult && queryResult.length > 0 && (
                                    <button 
                                        onClick={() => generateCSV(queryResult, `query_result_${new Date().toISOString()}.csv`)}
                                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 px-2 py-1 rounded flex items-center gap-1"
                                    >
                                        <Download size={12} /> CSV
                                    </button>
                                )}
                            </div>
                            <div className="flex-1 overflow-auto p-0 bg-gray-50 dark:bg-neutral-950">
                                {queryError ? (
                                    <div className="p-4 text-red-500 font-mono text-sm bg-red-50 dark:bg-red-900/10 h-full">
                                        <AlertCircle size={16} className="inline mr-2" />
                                        {queryError}
                                    </div>
                                ) : queryResult ? (
                                    queryResult.length > 0 ? (
                                        <table className="w-full text-sm text-left border-collapse">
                                            <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-neutral-800">
                                                <tr>
                                                    {Object.keys(queryResult[0]).map(h => (
                                                        <th key={h} className="px-3 py-2 border-b border-gray-300 dark:border-neutral-700 font-bold text-gray-600 dark:text-gray-400 text-xs whitespace-nowrap">{h}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
                                                {queryResult.map((row, i) => (
                                                    <tr key={i} className="hover:bg-blue-50 dark:hover:bg-blue-900/10">
                                                        {Object.values(row).map((v: any, j) => (
                                                            <td key={j} className="px-3 py-2 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-[200px] truncate">{String(v)}</td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    ) : <div className="p-8 text-center text-gray-400 text-sm italic">Query returned 0 rows.</div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm italic gap-2">
                                        <Terminal size={24} className="opacity-50" />
                                        Run a query to see results.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar (History & Helper) */}
                    <div className="w-full lg:w-64 bg-gray-50 dark:bg-neutral-950 border-l dark:border-neutral-800 flex flex-col overflow-hidden h-48 lg:h-full border-t lg:border-t-0">
                        <div className="flex-1 flex flex-col overflow-hidden">
                            <div className="p-3 bg-white dark:bg-neutral-900 border-b dark:border-neutral-800 font-bold text-xs text-gray-500 uppercase flex items-center gap-2">
                                <History size={12} /> Query History
                            </div>
                            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                                {queryHistory.map((q, i) => (
                                    <button 
                                        key={i} 
                                        onClick={() => setQueryInput(q)}
                                        className="w-full text-left text-[10px] font-mono p-2 rounded hover:bg-white dark:hover:bg-neutral-800 border border-transparent hover:border-gray-200 dark:hover:border-neutral-700 text-gray-600 dark:text-gray-400 truncate"
                                        title={q}
                                    >
                                        {q}
                                    </button>
                                ))}
                                {queryHistory.length === 0 && <div className="text-[10px] text-gray-400 p-2 italic">No history yet.</div>}
                            </div>
                        </div>
                        
                        <div className="h-1/2 border-t dark:border-neutral-800 flex flex-col overflow-hidden">
                            <div className="p-3 bg-white dark:bg-neutral-900 border-b dark:border-neutral-800 font-bold text-xs text-gray-500 uppercase flex items-center gap-2">
                                <Columns size={12} /> Schema Reference
                            </div>
                            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                {Object.keys(dbTables).map(table => (
                                    <div key={table} className="group">
                                        <div 
                                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1 cursor-pointer hover:underline"
                                            onClick={() => setQueryInput(prev => `${prev} ${table}`)}
                                        >
                                            {table}
                                        </div>
                                        <div className="pl-2 border-l-2 border-gray-200 dark:border-neutral-800">
                                            {Object.keys(dbTables[table as keyof typeof dbTables][0] || {}).slice(0, 5).map(col => (
                                                <div 
                                                    key={col} 
                                                    className="text-[10px] text-gray-500 dark:text-gray-500 cursor-pointer hover:text-gray-800 dark:hover:text-gray-300"
                                                    onClick={() => setQueryInput(prev => `${prev} ${col}`)}
                                                >
                                                    {col}
                                                </div>
                                            ))}
                                            {(dbTables[table as keyof typeof dbTables][0] && Object.keys(dbTables[table as keyof typeof dbTables][0]).length > 5) && (
                                                <div className="text-[9px] text-gray-400 italic">...more</div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW: EXPORT */}
            {viewMode === 'export' && (
                <div className="flex-1 p-6 overflow-auto">
                    <div className="max-w-3xl mx-auto space-y-6">
                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Full Database Backup</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                Download a complete JSON dump of all reports. Use this for migrating data between devices manually.
                            </p>
                            <button onClick={handleBackupJSON} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold transition-colors">
                                <Download size={18} /> Download JSON Backup
                            </button>
                        </div>

                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">SQL Dump Generator</h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                        Generates a PostgreSQL compatible script to recreate tables and insert all data.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleCopy(sqlScript)} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded transition-colors" title="Copy to Clipboard">
                                        {copied ? <Check size={20} className="text-green-500" /> : <Copy size={20} />}
                                    </button>
                                    <button onClick={handleDownloadSQL} className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition-colors" title="Download .sql">
                                        <Download size={20} />
                                    </button>
                                </div>
                            </div>
                            <div className="bg-gray-900 rounded-lg p-4 overflow-hidden">
                                <div className="h-64 overflow-y-auto custom-scrollbar">
                                    <pre className="font-mono text-xs text-green-400 whitespace-pre-wrap break-all">
                                        {sqlScript}
                                    </pre>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Import Templates</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                Need to import legacy data? Download the CSV template.
                            </p>
                            <button onClick={handleDownloadTemplate} className="flex items-center gap-2 border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg font-bold hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors">
                                <FileText size={18} /> Download CSV Template
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW: AI MANAGER */}
            {viewMode === 'ai_manager' && (
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 space-y-4" ref={aiChatRef}>
                        {aiMessages.map((msg, i) => {
                            const hasSql = msg.text.includes('```sql');
                            const sqlMatch = msg.text.match(/```sql\n([\s\S]*?)\n```/);
                            const sqlContent = sqlMatch ? sqlMatch[1].trim() : null;

                            return (
                            <div key={i} className={`flex ${msg.role === 'ai' ? 'justify-start' : 'justify-end'}`}>
                                <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${msg.role === 'ai' ? 'bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200 rounded-tl-none' : 'bg-indigo-600 text-white rounded-tr-none'}`}>
                                    <div className="flex items-center justify-between mb-2 opacity-50 text-xs font-bold uppercase">
                                        <div className="flex items-center gap-2">
                                            {msg.role === 'ai' ? <Bot size={12} /> : <Users size={12} />}
                                            {msg.role === 'ai' ? 'Database Manager' : 'You'}
                                        </div>
                                        {msg.role === 'ai' && (
                                            <button 
                                                onClick={() => handleChatCopy(msg.text, `${i}-text`)}
                                                className="hover:text-indigo-500 transition-colors"
                                                title="Copy Response"
                                            >
                                                {copiedChatId === `${i}-text` ? <Check size={12} /> : <Copy size={12} />}
                                            </button>
                                        )}
                                    </div>
                                    <div className="prose prose-sm max-w-none dark:prose-invert">
                                        {msg.text.split('\n').map((line, j) => (
                                            <p key={j} className="mb-1">
                                                {line.startsWith('```') ? (
                                                    <code className="block bg-black/10 dark:bg-black/30 p-2 rounded text-xs font-mono my-2 cursor-pointer hover:bg-black/20 transition-colors" onClick={() => applySqlFromAI(msg.text)}>
                                                        {line.replace(/```sql|```/g, '')}
                                                    </code>
                                                ) : line}
                                            </p>
                                        ))}
                                    </div>
                                    {msg.role === 'ai' && hasSql && (
                                        <div className="flex gap-2 mt-2">
                                            <button onClick={() => applySqlFromAI(msg.text)} className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded hover:bg-indigo-200 dark:hover:bg-indigo-900/50 flex items-center gap-1 transition-colors">
                                                <Play size={10} /> Run Query
                                            </button>
                                            {sqlContent && (
                                                <button 
                                                    onClick={() => handleChatCopy(sqlContent, `${i}-sql`)} 
                                                    className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1 transition-colors"
                                                >
                                                    {copiedChatId === `${i}-sql` ? <Check size={10} /> : <Copy size={10} />} Copy SQL
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )})}
                        {isThinking && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-neutral-800 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                                    <Loader2 size={16} className="animate-spin text-indigo-500" />
                                    <span className="text-xs text-gray-500">Thinking...</span>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="p-4 border-t dark:border-neutral-800 bg-white dark:bg-neutral-900">
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={aiInput}
                                onChange={(e) => setAiInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                placeholder="Ask the database manager..."
                                className="flex-1 bg-gray-100 dark:bg-neutral-950 border-none rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                            />
                            <button 
                                onClick={handleSendMessage}
                                disabled={isThinking || !aiInput.trim()}
                                className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
      </div>

      {/* Rectify Modal */}
      {isRectifyModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-xl p-6 max-w-md w-full shadow-2xl border border-orange-200 dark:border-neutral-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                    <AlertTriangle className="text-orange-500" /> Confirm Rectification
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                    This will move <strong>{misplacedCount}</strong> non-closed tickets from the Main list to Pending. 
                    A CSV backup of these tickets will be downloaded automatically.
                </p>
                <div className="flex justify-end gap-3">
                    <button 
                        onClick={() => setIsRectifyModalOpen(false)}
                        className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-lg text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={rectifyMixups}
                        className="px-4 py-2 bg-orange-600 text-white hover:bg-orange-700 rounded-lg text-sm font-bold shadow-sm"
                    >
                        Proceed
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-4xl h-[90vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-800">
                <div className="p-4 border-b dark:border-neutral-800 flex justify-between items-center bg-gray-50 dark:bg-neutral-950 rounded-t-xl">
                    <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <FileSpreadsheet size={20} className="text-green-600" /> Excel Import
                    </h3>
                    <button onClick={closeImportModal}><X size={20} className="text-gray-400" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6">
                    {importStep === 'mapping' && (
                        <div className="space-y-6">
                            <p className="text-sm text-gray-500 dark:text-gray-400">Map your Excel columns to the system fields.</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {IMPORT_FIELDS.map(f => (
                                    <div key={f.key} className="p-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                            {f.label} {f.required && <span className="text-red-500">*</span>}
                                        </label>
                                        <select 
                                            value={fieldMapping[f.key] || ''}
                                            onChange={(e) => setFieldMapping({...fieldMapping, [f.key]: e.target.value})}
                                            className="w-full text-sm bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 rounded p-1"
                                        >
                                            <option value="">Select Column...</option>
                                            {excelHeaders.map(h => (
                                                <option key={h} value={h}>{h} (Ex: {getSampleValue(h)})</option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            {validationError && (
                                <div className="text-red-500 text-sm font-bold flex items-center gap-2 bg-red-50 p-3 rounded">
                                    <AlertTriangle size={16} /> {validationError}
                                </div>
                            )}
                        </div>
                    )}

                    {importStep === 'preview' && previewData && (
                        <div className="space-y-6">
                            {/* Enhanced AI Validation UI */}
                            <div className={`p-4 rounded-lg border flex items-start gap-3 transition-colors ${
                                isValidating ? 'bg-blue-50 border-blue-200 text-blue-800' : 
                                aiValidationResult?.includes('RED') ? 'bg-red-50 border-red-200 text-red-900' :
                                aiValidationResult?.includes('YELLOW') ? 'bg-amber-50 border-amber-200 text-amber-900' :
                                aiValidationResult?.includes('GREEN') ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                                'bg-gray-50 border-gray-200 text-gray-800'
                            }`}>
                                {isValidating ? (
                                    <Loader2 className="animate-spin shrink-0 mt-0.5" />
                                ) : aiValidationResult?.includes('RED') ? (
                                    <ShieldAlert className="shrink-0 mt-0.5 text-red-600" />
                                ) : aiValidationResult?.includes('YELLOW') ? (
                                    <AlertTriangle className="shrink-0 mt-0.5 text-amber-600" />
                                ) : aiValidationResult?.includes('GREEN') ? (
                                    <ShieldCheck className="shrink-0 mt-0.5 text-emerald-600" />
                                ) : (
                                    <Sparkles className="shrink-0 mt-0.5" />
                                )}
                                
                                <div className="flex-1">
                                    <h4 className="font-bold text-sm flex items-center gap-2">
                                        AI Data Integrity Audit
                                        {!isValidating && aiValidationResult && (
                                            <span className={`text-[10px] uppercase border px-1.5 py-0.5 rounded font-extrabold ${
                                                aiValidationResult.includes('RED') ? 'border-red-300 bg-red-100 text-red-700' :
                                                aiValidationResult.includes('YELLOW') ? 'border-amber-300 bg-amber-100 text-amber-700' :
                                                'border-emerald-300 bg-emerald-100 text-emerald-700'
                                            }`}>
                                                {aiValidationResult.includes('RED') ? 'Critical Risk' : 
                                                 aiValidationResult.includes('YELLOW') ? 'Warning' : 'Safe'}
                                            </span>
                                        )}
                                    </h4>
                                    <div className="text-sm mt-1 whitespace-pre-wrap leading-relaxed opacity-90">
                                        {isValidating ? "Validating data structure and checking for integrity risks..." : aiValidationResult}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-4 bg-gray-100 dark:bg-neutral-800 rounded text-center">
                                    <div className="text-2xl font-bold">{Object.keys(previewData).length}</div>
                                    <div className="text-xs uppercase text-gray-500">Days</div>
                                </div>
                                <div className="p-4 bg-gray-100 dark:bg-neutral-800 rounded text-center">
                                    <div className="text-2xl font-bold text-orange-600">{duplicateIds.size}</div>
                                    <div className="text-xs uppercase text-gray-500">Duplicates</div>
                                </div>
                                <div className="p-4 bg-gray-100 dark:bg-neutral-800 rounded text-center">
                                    <div className="text-2xl font-bold text-yellow-600">{importWarnings.length}</div>
                                    <div className="text-xs uppercase text-gray-500">Warnings</div>
                                </div>
                            </div>

                            {diffSummary && (
                                <div className="bg-gray-50 dark:bg-neutral-800 p-4 rounded text-xs font-mono whitespace-pre-wrap border border-gray-200 dark:border-neutral-700">
                                    {diffSummary}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t dark:border-neutral-800 flex justify-end gap-3 bg-gray-50 dark:bg-neutral-950 rounded-b-xl">
                    {importStep === 'mapping' && (
                        <button onClick={processMappingToPreview} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold">
                            Next: Preview
                        </button>
                    )}
                    {importStep === 'preview' && (
                        <>
                            <button onClick={() => setImportStep('mapping')} className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-200 rounded">Back</button>
                            <button onClick={confirmExcelImport} className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-bold flex items-center gap-2">
                                <CheckCircle size={16} /> Confirm Import
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
      )}

      <OdooIntegrationModal isOpen={isOdooModalOpen} onClose={() => setIsOdooModalOpen(false)} />
    </div>
  );
};

export default DatabaseView;