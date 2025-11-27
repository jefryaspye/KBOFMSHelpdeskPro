
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  ReportData, 
  MainTicket, 
  CollabTicket, 
  PendingTicket, 
  TechTeamMetric, 
  UpcomingProject
} from './types';
import { useAppContext } from './context/AppContext';
import TableSection from './components/TableSection';
import DatabaseView from './components/DatabaseView';
import DashboardView from './components/DashboardView';
import InsightsView from './components/InsightsView';
import ComplianceView from './components/ComplianceView';
import EmployeeKPIView from './components/EmployeeKPIView';
import AIAnalysisView from './components/AIAnalysisView';
import ServiceDeskView from './components/ServiceDeskView';
import TicketLookupModal from './components/TicketLookupModal';
import LoginScreen from './components/LoginScreen';
import SecurityGateModal from './components/SecurityGateModal';
import GoogleIntegrationModal from './components/GoogleIntegrationModal';
import UserProfileModal from './components/UserProfileModal';
import { parseImageToReport, validateGeminiApiKey } from './services/geminiService';
import { encryptData, decryptData } from './utils/security';
import { checkSupabaseConnection } from './services/supabaseService';
import { useSupabasePull, useSupabasePush, useGeminiAnalysis } from './hooks/useAppQueries';
import { Loader2, Sparkles, FileDown, Calendar, Filter, ChevronRight, ChevronUp, PlusCircle, History, ClipboardList, ScanLine, Camera, Eye, X, Moon, Sun, Database, FileText, CalendarRange, Settings, Key, LayoutDashboard, LogOut, User, ShieldCheck, RectangleHorizontal, RectangleVertical, Users, Lock, FolderOpen, File, Folder, Cloud, CloudCog, RefreshCw, ListFilter, Printer, Bot, CheckCircle2, AlertCircle, Search, ChevronDown, Check, BarChart3, Headset, ZoomIn, ZoomOut, Share2, UserCircle } from 'lucide-react';

// --- Utils ---
// Convert "DD/MM/YYYY" to "YYYY-MM-DD" for storage keys and inputs
const toISODate = (displayDate: string) => {
  if (!displayDate) return new Date().toISOString().split('T')[0];
  const parts = displayDate.split('/');
  if (parts.length === 3) {
    // Basic check for DD/MM/YYYY vs YYYY-MM-DD
    if (parts.length === 3 && parts[0].length === 4) return displayDate; // Already YYYY-MM-DD
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return displayDate;
};

// Convert "YYYY-MM-DD" to "DD/MM/YYYY" for display
const toDisplayDate = (isoDate: string) => {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return isoDate;
};

const getTodayISO = () => {
    return new Date().toISOString().split('T')[0];
};

const generateId = () => Math.random().toString(36).substring(2, 9);

// --- Encryption Utility for Watermark (AES-256) ---
const EncryptedWatermark: React.FC = () => {
  const [encryptedData, setEncryptedData] = useState<string>("");

  useEffect(() => {
    const encryptSignature = async () => {
      try {
        const text = "facilitateby:Tc.JefryMohamadshah.";
        const encoder = new TextEncoder();
        const data = encoder.encode(text);

        // Generate a consistent key based on a static phrase
        const keyMaterial = await window.crypto.subtle.digest(
          'SHA-256', 
          encoder.encode("HelpdeskPro_Watermark_SecureKey_2025")
        );
        
        const key = await window.crypto.subtle.importKey(
          "raw", 
          keyMaterial, 
          { name: "AES-GCM" }, 
          false, 
          ["encrypt"]
        );

        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const encrypted = await window.crypto.subtle.encrypt(
          { name: "AES-GCM", iv: iv }, 
          key, 
          data
        );

        const combined = new Uint8Array(iv.length + new Uint8Array(encrypted).length);
        combined.set(iv);
        combined.set(new Uint8Array(encrypted), iv.length);

        const base64 = btoa(String.fromCharCode(...combined));
        setEncryptedData(base64);
      } catch (e) {
        console.error("Watermark generation failed", e);
      }
    };
    encryptSignature();
  }, []);

  return (
    <div 
      id="app-watermark" 
      data-encrypted-signature={encryptedData}
      style={{ 
        position: 'fixed', 
        bottom: 0, 
        right: 0, 
        opacity: 0.01, 
        fontSize: '1px', 
        pointerEvents: 'none', 
        color: 'rgba(0,0,0,0.01)',
        zIndex: -1 
      }}
      aria-hidden="true"
    >
      {encryptedData}
    </div>
  );
};

const createEmptyReport = (isoDate: string): ReportData => ({
  date: toDisplayDate(isoDate),
  mainTickets: [],
  collabTickets: [],
  pendingTickets: [],
  techTeamMetrics: [
    { id: generateId(), name: 'Ariff', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' },
    { id: generateId(), name: 'Jefry', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' },
    { id: generateId(), name: 'Syawal', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' },
    { id: generateId(), name: 'Syahmi', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' },
  ],
  upcomingProjects: []
});

const MultiSelectFilter = ({ 
  label, 
  options, 
  selected, 
  onChange, 
  isOpen, 
  onToggle 
}: { 
  label: string, 
  options: { val: string, count: number }[], 
  selected: string[], 
  onChange: (val: string) => void,
  isOpen: boolean,
  onToggle: () => void
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isOpen) onToggle(); 
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onToggle]);

  return (
    <div className="relative" ref={containerRef}>
      <button 
        onClick={onToggle}
        className={`text-xs border rounded px-2 py-1.5 flex items-center gap-2 transition-colors ${
          selected.length > 0 
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-bold shadow-sm' 
            : 'border-gray-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-800'
        }`}
      >
        <span>{label}</span>
        {selected.length > 0 && (
          <span className="bg-blue-600 text-white text-[10px] px-1.5 rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
            {selected.length}
          </span>
        )}
        <ChevronDown size={12} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto">
          <div className="p-1">
            {options.length === 0 ? (
              <div className="p-2 text-center text-xs text-gray-400 italic">No options available</div>
            ) : (
              options.map((opt) => {
                const isSelected = selected.includes(opt.val);
                return (
                  <div 
                    key={opt.val} 
                    onClick={() => onChange(opt.val)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs select-none ${
                      isSelected 
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' 
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'bg-blue-600 border-blue-600' 
                        : 'bg-white dark:bg-neutral-800 border-gray-400 dark:border-neutral-600'
                    }`}>
                      {isSelected && <Check size={10} className="text-white" />}
                    </div>
                    <span className="flex-1 truncate">{opt.val}</span>
                    <span className="text-gray-400 text-[10px]">({opt.count})</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  // --- Context Consumer ---
  const { 
    isAuthenticated, 
    currentUser, 
    login, 
    logout, 
    isDemo, 
    userRole,
    userGroup,
    userDepartment,
    updateUserProfile,
    reports, 
    setReports, 
    updateReport,
    importData, 
    auditHistory, 
    saveAudit, 
    isDarkMode, 
    toggleTheme 
  } = useAppContext();

  // Role-Based Permissions
  const isAdmin = userGroup === 'Administrator Group';
  const isStandardUser = userGroup === 'User Group';
  const isExecutive = userGroup === 'C-Suite Group';
  // C-Suite & Demo are Read-Only for ticket editing
  const isReadOnlyMode = isExecutive || isDemo; 

  // Navigation State - Default to Dashboard
  const [currentView, setCurrentView] = useState<'editor' | 'database' | 'dashboard' | 'insights' | 'compliance' | 'employees' | 'analysis' | 'servicedesk'>('dashboard');
  const [selectedIsoDate, setSelectedIsoDate] = useState(getTodayISO());
  
  // Browser/Navigation State (Hierarchical)
  const [browserYear, setBrowserYear] = useState<string | null>(null);
  const [browserMonth, setBrowserMonth] = useState<string | null>(null);

  // Sorting State for Pending Tickets
  const [pendingSort, setPendingSort] = useState<{ key: keyof PendingTicket; direction: 'asc' | 'desc' } | null>(null);
  
  // Filtering State for Pending Tickets
  const [pendingFilters, setPendingFilters] = useState<{ status: string[], priority: string[], assignee: string[], search: string }>({
    status: [],
    priority: [],
    assignee: [],
    search: ''
  });
  const [activeFilterDropdown, setActiveFilterDropdown] = useState<string | null>(null);

  // Ticket Lookup Modal State
  const [selectedTicketNumber, setSelectedTicketNumber] = useState<string | null>(null);

  // Security Gate State for Database
  const [isSecurityGateOpen, setIsSecurityGateOpen] = useState(false);

  // Google Integration Modal State
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  // Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Date Filters
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

  const [dateFilter, setDateFilter] = useState<{ start: string, end: string }>({
    start: firstDayOfMonth,
    end: lastDayOfMonth
  });
  const [activeRangeType, setActiveRangeType] = useState<string>('thisMonth');

  // AI & Scanning State
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // UI State
  const [isPrintPreview, setIsPrintPreview] = useState(false);
  const [printOrientation, setPrintOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [printScale, setPrintScale] = useState(1); // Scale factor for print preview
  
  // Settings State & Secret Trigger
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [geminiStatus, setGeminiStatus] = useState<'valid' | 'invalid' | null>(null);
  const [isGeminiTesting, setIsGeminiTesting] = useState(false);
  
  const [supabaseUrlInput, setSupabaseUrlInput] = useState('');
  const [supabaseKeyInput, setSupabaseKeyInput] = useState('');
  const [logoClicks, setLogoClicks] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  // --- React Query Hooks ---
  const pullMutation = useSupabasePull();
  const pushMutation = useSupabasePush();
  const analysisMutation = useGeminiAnalysis();

  // --- Initialize API Key Inputs (Decrypt) ---
  useEffect(() => {
    const loadKeys = async () => {
      const storedGemini = localStorage.getItem('gemini_api_key');
      if (storedGemini) {
        const plain = await decryptData(storedGemini);
        if (plain) setApiKeyInput(plain);
      }
      
      const storedSupabaseUrl = localStorage.getItem('supabase_url');
      const storedSupabaseKey = localStorage.getItem('supabase_key');
      if(storedSupabaseUrl) setSupabaseUrlInput(storedSupabaseUrl);
      if(storedSupabaseKey) {
          const plainKey = await decryptData(storedSupabaseKey);
          if(plainKey) setSupabaseKeyInput(plainKey);
      }

      // Check connection on load
      if(storedSupabaseUrl && storedSupabaseKey) {
          const status = await checkSupabaseConnection();
          setIsConnected(status);
      }
    };
    loadKeys();
  }, [isSettingsOpen]);

  // --- Secret Menu Trigger ---
  const handleLogoClick = () => {
    if (!isAdmin) return; // Only Admins can access hidden settings
    setLogoClicks(prev => prev + 1);
    if (logoClicks + 1 === 3) {
      setIsSettingsOpen(true);
      setLogoClicks(0);
    }
    // Reset clicks after 2 seconds
    setTimeout(() => setLogoClicks(0), 2000);
  };

  // --- Database Navigation Handler ---
  const handleDatabaseClick = () => {
    if (!isAdmin) {
      alert("Access Restricted: Only Administrators can access the database.");
      return;
    }
    // Trigger Security Gate for Admin
    setIsSecurityGateOpen(true);
  };

  const handleSecurityGateSuccess = () => {
      setIsSecurityGateOpen(false);
      setCurrentView('database');
  };

  const getCurrentUserPassword = () => {
      // In a real app, we wouldn't store this client side or check it like this.
      // This is just a gate mechanism for the demo logic.
      if (currentUser === 'System Administrator' || userRole === 'System Administrator') return 'KboFM@2025';
      return 'KboFM@2025'; // Default fallback for this demo environment
  };

  // --- Computed ---
  const currentReportData = useMemo(() => {
    if (reports[selectedIsoDate]) {
      return reports[selectedIsoDate];
    }
    return createEmptyReport(selectedIsoDate);
  }, [reports, selectedIsoDate]);

  const availableReportDates = useMemo(() => {
    return Object.keys(reports).filter(date => {
      if (!dateFilter.start && !dateFilter.end) return true;
      const d = new Date(date);
      const start = dateFilter.start ? new Date(dateFilter.start) : new Date('1970-01-01');
      const end = dateFilter.end ? new Date(dateFilter.end) : new Date('2100-01-01');
      return d >= start && d <= end;
    }).sort().reverse();
  }, [reports, dateFilter]);

  // --- Group Reports by Year > Month for Browser ---
  const reportTree = useMemo(() => {
    const tree: Record<string, Record<string, string[]>> = {};
    availableReportDates.forEach(date => {
        const d = new Date(date);
        const year = d.getFullYear().toString();
        // Key: YYYY-MM for sorting and uniqueness
        const monthKey = `${year}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
        
        if (!tree[year]) tree[year] = {};
        if (!tree[year][monthKey]) tree[year][monthKey] = [];
        tree[year][monthKey].push(date);
    });
    return tree;
  }, [availableReportDates]);

  // Get readable month name from YYYY-MM
  const getMonthOnlyName = (yearMonthKey: string) => {
    if (!yearMonthKey) return '';
    const [y, m] = yearMonthKey.split('-');
    const date = new Date(parseInt(y), parseInt(m) - 1, 1);
    return date.toLocaleString('default', { month: 'long' });
  };

  // Derive technician list for autocomplete
  const techOptions = useMemo(() => {
    return currentReportData.techTeamMetrics
      .map(t => t.name)
      .filter(n => n && n !== '-' && n.trim() !== '');
  }, [currentReportData.techTeamMetrics]);

  // Define standard teams
  const teamOptions = useMemo(() => ['Helpdesk', 'Networking', 'Facilities', 'Vendor', 'Management'], []);

  // --- Pending Tickets Logic (Sorting & Filtering) ---
  // ... (Pending Filters logic remains same) ...
  const pendingFilterOptions = useMemo(() => {
    const statusMap = new Map<string, number>();
    const priorityMap = new Map<string, number>();
    const assigneeMap = new Map<string, number>();

    currentReportData.pendingTickets.forEach(t => {
      if (t.status) statusMap.set(t.status, (statusMap.get(t.status) || 0) + 1);
      if (t.priority) priorityMap.set(t.priority, (priorityMap.get(t.priority) || 0) + 1);
      if (t.assignee) assigneeMap.set(t.assignee, (assigneeMap.get(t.assignee) || 0) + 1);
    });

    return {
      statuses: Array.from(statusMap.entries()).sort().map(([val, count]) => ({ val, count })),
      priorities: Array.from(priorityMap.entries()).sort().map(([val, count]) => ({ val, count })),
      assignees: Array.from(assigneeMap.entries()).sort().map(([val, count]) => ({ val, count }))
    };
  }, [currentReportData.pendingTickets]);

  const filteredPendingTickets = useMemo(() => {
    let tickets = [...currentReportData.pendingTickets];

    // Apply Filters
    if (pendingFilters.status.length || pendingFilters.priority.length || pendingFilters.assignee.length || pendingFilters.search) {
      const searchLower = pendingFilters.search.toLowerCase();
      tickets = tickets.filter(t => {
        const matchStatus = pendingFilters.status.length > 0 
            ? pendingFilters.status.some(s => t.status?.toLowerCase() === s.toLowerCase()) 
            : true;
        const matchPriority = pendingFilters.priority.length > 0 
            ? pendingFilters.priority.some(p => t.priority?.toLowerCase() === p.toLowerCase()) 
            : true;
        const matchAssignee = pendingFilters.assignee.length > 0 
            ? pendingFilters.assignee.some(a => t.assignee?.toLowerCase() === a.toLowerCase()) 
            : true;
        
        const matchSearch = pendingFilters.search 
            ? (t.item?.toLowerCase().includes(searchLower) || t.ticketNumber?.toLowerCase().includes(searchLower) || t.remarks?.toLowerCase().includes(searchLower)) 
            : true;
        
        return matchStatus && matchPriority && matchAssignee && matchSearch;
      });
    }

    // Apply Sort
    if (pendingSort) {
      tickets.sort((a, b) => {
        const valA = a[pendingSort.key] || '';
        const valB = b[pendingSort.key] || '';
        
        if (pendingSort.key === 'ticketAgeHours') {
           const numA = parseFloat(String(valA).replace(/[^0-9.]/g, '')) || 0;
           const numB = parseFloat(String(valB).replace(/[^0-9.]/g, '')) || 0;
           return pendingSort.direction === 'asc' ? numA - numB : numB - numA;
        }

        if (pendingSort.key === 'createdOn') {
            const partsA = String(valA).split('/');
            const dateA = partsA.length === 3 ? new Date(`${partsA[2]}-${partsA[1]}-${partsA[0]}`).getTime() : 0;
            const partsB = String(valB).split('/');
            const dateB = partsB.length === 3 ? new Date(`${partsB[2]}-${partsB[1]}-${partsB[0]}`).getTime() : 0;
            return pendingSort.direction === 'asc' ? dateA - dateB : dateB - dateA;
        }

        return pendingSort.direction === 'asc' 
          ? String(valA).localeCompare(String(valB)) 
          : String(valB).localeCompare(String(valA));
      });
    }
    return tickets;
  }, [currentReportData.pendingTickets, pendingSort, pendingFilters]);

  const getPendingRowClass = (ticket: PendingTicket) => {
    if (!ticket.createdOn) return '';
    const parts = ticket.createdOn.split('/');
    if (parts.length !== 3) return '';
    const createdDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    const reportParts = currentReportData.date.split('/');
    const reportDate = reportParts.length === 3 
      ? new Date(`${reportParts[2]}-${reportParts[1]}-${reportParts[0]}`)
      : new Date();
    const diffTime = reportDate.getTime() - createdDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays > 7) return 'bg-red-50 dark:bg-red-900/20';
    return '';
  };

  // --- Sub-handlers and Effects ---

  const handleUpdateCurrentReport = (updater: (prev: ReportData) => ReportData) => {
    if (isReadOnlyMode) return;
    // Calculate new state for just this report
    const newData = updater(currentReportData);
    updateReport(selectedIsoDate, newData);
  };

  const setPredefinedRange = (type: string) => {
    setActiveRangeType(type);
    const d = new Date();
    let start = '', end = '';

    if (type === 'today') {
        start = end = getTodayISO();
    } else if (type === 'yesterday') {
        d.setDate(d.getDate() - 1);
        start = end = d.toISOString().split('T')[0];
    } else if (type === 'last7Days') {
        end = getTodayISO();
        d.setDate(d.getDate() - 6);
        start = d.toISOString().split('T')[0];
    } else if (type === 'thisWeek') {
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        start = monday.toISOString().split('T')[0];
        const sunday = new Date(monday.setDate(monday.getDate() + 6));
        end = sunday.toISOString().split('T')[0];
    } else if (type === 'lastWeek') {
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1) - 7;
        const monday = new Date(d.setDate(diff));
        start = monday.toISOString().split('T')[0];
        const sunday = new Date(monday.setDate(monday.getDate() + 6));
        end = sunday.toISOString().split('T')[0];
    } else if (type === 'last30Days') {
        end = getTodayISO();
        d.setDate(d.getDate() - 29);
        start = d.toISOString().split('T')[0];
    } else if (type === 'thisMonth') {
        start = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
        end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (type === 'lastMonth') {
        start = new Date(d.getFullYear(), d.getMonth() - 1, 1).toISOString().split('T')[0];
        end = new Date(d.getFullYear(), d.getMonth(), 0).toISOString().split('T')[0];
    } else if (type === 'thisQuarter') {
        const quarterMonth = Math.floor((d.getMonth() / 3)) * 3;
        start = new Date(d.getFullYear(), quarterMonth, 1).toISOString().split('T')[0];
        end = new Date(d.getFullYear(), quarterMonth + 3, 0).toISOString().split('T')[0];
    } else if (type === 'lastQuarter') {
        const quarterMonth = Math.floor((d.getMonth() / 3)) * 3;
        start = new Date(d.getFullYear(), quarterMonth - 3, 1).toISOString().split('T')[0];
        end = new Date(d.getFullYear(), quarterMonth, 0).toISOString().split('T')[0];
    } else if (type === 'thisYear') {
        start = new Date(d.getFullYear(), 0, 1).toISOString().split('T')[0];
        end = new Date(d.getFullYear(), 11, 31).toISOString().split('T')[0];
    } else if (type === 'all') {
        start = '2020-01-01';
        end = new Date().toISOString().split('T')[0];
    } else {
        // Fallback for custom ranges if needed, though they usually set start/end directly
        start = dateFilter.start;
        end = dateFilter.end;
    }
    
    setDateFilter({ start, end });
  };

  const togglePendingFilter = (type: 'status' | 'priority' | 'assignee', value: string) => {
      setPendingFilters(prev => {
          const list = prev[type];
          if (list.includes(value)) {
              return { ...prev, [type]: list.filter(v => v !== value) };
          } else {
              return { ...prev, [type]: [...list, value] };
          }
      });
  };

  const handleDateChange = (val: string) => {
      handleUpdateCurrentReport(prev => ({ ...prev, date: val }));
  };

  const handleDateBlur = () => {
      if (isReadOnlyMode) return;
      const newIso = toISODate(currentReportData.date);
      if (newIso !== selectedIsoDate && newIso.match(/^\d{4}-\d{2}-\d{2}$/)) {
          // We need to move the data from old key to new key
          // This requires full reports update, so we use setReports from context
          const newReportsMap = { ...reports };
          const data = newReportsMap[selectedIsoDate];
          delete newReportsMap[selectedIsoDate];
          newReportsMap[newIso] = data;
          setReports(newReportsMap);
          setSelectedIsoDate(newIso);
      }
  };

  const handleTicketClick = (ticketNumber: string) => {
      setSelectedTicketNumber(ticketNumber);
  };

  const matchedTickets = useMemo(() => {
    if (!selectedTicketNumber) return { main: [], collab: [], pending: [], projects: [] };
    const res = { main: [] as MainTicket[], collab: [] as CollabTicket[], pending: [] as PendingTicket[], projects: [] as UpcomingProject[] };
    Object.values(reports).forEach(r => {
        r.mainTickets.filter(t => t.ticketNumber === selectedTicketNumber).forEach(t => res.main.push(t));
        r.collabTickets.filter(t => t.ticketNumber === selectedTicketNumber).forEach(t => res.collab.push(t));
        r.pendingTickets.filter(t => t.ticketNumber === selectedTicketNumber).forEach(t => res.pending.push(t));
        r.upcomingProjects.filter(t => t.ticketNumber === selectedTicketNumber).forEach(t => res.projects.push(t));
    });
    return res;
  }, [selectedTicketNumber, reports]);

  const handleTestGemini = async () => {
    setIsGeminiTesting(true);
    const valid = await validateGeminiApiKey(apiKeyInput);
    setGeminiStatus(valid ? 'valid' : 'invalid');
    setIsGeminiTesting(false);
  };

  // --- React Query Usage for Sync/Analysis ---
  const handlePushSync = () => {
      pushMutation.mutate(reports, {
          onSuccess: (res) => alert(res.message),
          onError: (err) => alert("Sync failed: " + err.message)
      });
  };

  const handlePullSync = () => {
      pullMutation.mutate(undefined, {
          onSuccess: (data) => {
              if (data) {
                  importData(data);
                  alert("Data pulled successfully.");
              }
          },
          onError: () => alert("Failed to pull data.")
      });
  };

  const handleAnalyze = () => { 
      if (isDemo) { 
          alert("AI Analysis is simulated in Demo Mode."); 
          setAnalysisResult("# Demo Analysis\n\n* System running optimally.\n* Ticket closure rate at 95%.\n* No critical incidents reported."); 
          return; 
      } 
      setAnalysisResult(null); 
      analysisMutation.mutate(currentReportData, {
          onSuccess: (result) => setAnalysisResult(result),
          onError: () => alert("Analysis failed.")
      });
  };

  const saveSettings = async () => {
      if (apiKeyInput) {
          const enc = await encryptData(apiKeyInput);
          localStorage.setItem('gemini_api_key', enc);
      }
      if (supabaseUrlInput) localStorage.setItem('supabase_url', supabaseUrlInput);
      if (supabaseKeyInput) {
          const enc = await encryptData(supabaseKeyInput);
          localStorage.setItem('supabase_key', enc);
      }
      setIsSettingsOpen(false);
  };

  // --- Update Document Title ---
  useEffect(() => {
    document.title = `Helpdesk Report - ${toDisplayDate(selectedIsoDate)}`;
  }, [selectedIsoDate]);

  // --- Table Sub-handlers ---
  const updateMainTickets = (data: MainTicket[]) => handleUpdateCurrentReport(prev => ({ ...prev, mainTickets: data }));
  const addMainTicket = () => { if (isReadOnlyMode) return; const newRow: MainTicket = { id: generateId(), no: (currentReportData.mainTickets.length + 1).toString(), item: '', ticketNumber: '', createdBy: '', duration: '', assignee: '', status: '', priority: 'Medium', team: 'Helpdesk', ticketAgeHours: '', escalation: '', remarks: '' }; handleUpdateCurrentReport(prev => ({ ...prev, mainTickets: [...prev.mainTickets, newRow] })); };
  const deleteMainTicket = (id: string) => handleUpdateCurrentReport(prev => ({ ...prev, mainTickets: prev.mainTickets.filter(r => r.id !== id) }));

  const updateCollabTickets = (data: CollabTicket[]) => handleUpdateCurrentReport(prev => ({ ...prev, collabTickets: data }));
  const addCollabTicket = () => { if (isReadOnlyMode) return; const newRow: CollabTicket = { id: generateId(), no: (currentReportData.collabTickets.length + 1).toString(), item: '', ticketNumber: '', createdBy: '', duration: '', collab: '', status: '', priority: 'Medium', team: 'Helpdesk', ticketAgeHours: '', assignee: '', escalation: '', remarks: '' }; handleUpdateCurrentReport(prev => ({ ...prev, collabTickets: [...prev.collabTickets, newRow] })); };
  const deleteCollabTicket = (id: string) => handleUpdateCurrentReport(prev => ({ ...prev, collabTickets: prev.collabTickets.filter(r => r.id !== id) }));

  const updatePendingTickets = (data: PendingTicket[]) => handleUpdateCurrentReport(prev => ({ ...prev, pendingTickets: data }));
  const addPendingTicket = () => { 
      if (isReadOnlyMode) return; 
      const defaultDate = currentReportData.date || toDisplayDate(new Date().toISOString().split('T')[0]); 
      const newRow: PendingTicket = { 
          id: generateId(), 
          createdOn: defaultDate, 
          item: '', 
          ticketNumber: '', 
          createdBy: currentUser || 'System',
          duration: '', 
          assignee: '', 
          status: '', 
          priority: 'Medium', 
          team: 'Helpdesk', 
          ticketAgeHours: '', 
          escalation: '', 
          remarks: '' 
      }; 
      handleUpdateCurrentReport(prev => ({ ...prev, pendingTickets: [...prev.pendingTickets, newRow] })); 
  };
  const deletePendingTicket = (id: string) => handleUpdateCurrentReport(prev => ({ ...prev, pendingTickets: prev.pendingTickets.filter(r => r.id !== id) }));
  
  const handlePendingSort = (key: keyof PendingTicket) => { setPendingSort(prev => { if (prev?.key === key) { return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }; } return { key, direction: 'asc' }; }); };

  const updateTechTeam = (data: TechTeamMetric[]) => handleUpdateCurrentReport(prev => ({ ...prev, techTeamMetrics: data }));
  const addTechTeam = () => { if (isReadOnlyMode) return; const newRow: TechTeamMetric = { id: generateId(), name: '', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' }; handleUpdateCurrentReport(prev => ({ ...prev, techTeamMetrics: [...prev.techTeamMetrics, newRow] })); };
  const deleteTechTeam = (id: string) => handleUpdateCurrentReport(prev => ({ ...prev, techTeamMetrics: prev.techTeamMetrics.filter(r => r.id !== id) }));

  const updateUpcoming = (data: UpcomingProject[]) => handleUpdateCurrentReport(prev => ({ ...prev, upcomingProjects: data }));
  const addUpcoming = () => { if (isReadOnlyMode) return; const newRow: UpcomingProject = { id: generateId(), date: '', item: '', ticketNumber: '', duration: '', assignee: '', status: '', team: '', ticketAgeHours: '', escalation: '', deadline: '', dueDate: '', remarks: '' }; handleUpdateCurrentReport(prev => ({ ...prev, upcomingProjects: [...prev.upcomingProjects, newRow] })); };
  const deleteUpcoming = (id: string) => handleUpdateCurrentReport(prev => ({ ...prev, upcomingProjects: prev.upcomingProjects.filter(r => r.id !== id) }));

  // ... (AI Analysis & OCR Handlers) ...
  const handleScanClick = () => { if (isReadOnlyMode) { alert("Scanning disabled in current user mode."); return; } fileInputRef.current?.click(); };
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; setIsScanning(true); try { const reader = new FileReader(); reader.onloadend = async () => { const base64String = reader.result?.toString().split(',')[1]; if (base64String) { const extractedData = await parseImageToReport(base64String); if (extractedData) { handleUpdateCurrentReport(() => extractedData); if (extractedData.date) { const iso = toISODate(extractedData.date); if (iso.match(/^\d{4}-\d{2}-\d{2}$/)) { if (iso !== selectedIsoDate) { updateReport(iso, extractedData); setSelectedIsoDate(iso); } } } } else { alert("Could not extract data from the image. Please check API Key and image clarity."); } } setIsScanning(false); }; reader.readAsDataURL(file); } catch (error) { console.error("Scan failed", error); setIsScanning(false); alert("Error scanning image."); } finally { if (fileInputRef.current) fileInputRef.current.value = ''; } };
  const handlePrint = () => { window.print(); };

  // Update container width for Print Preview to use Scale
  const containerClasses = isPrintPreview 
    ? `mx-auto bg-white shadow-2xl p-[10mm] relative print:shadow-none ${printOrientation === 'portrait' ? 'w-[210mm] min-h-[297mm]' : 'w-[297mm] min-h-[210mm]'}` 
    : "max-w-[1200px] mx-auto bg-white dark:bg-neutral-900 shadow-xl dark:shadow-black/50 print:shadow-none p-8 min-h-[1100px] relative transition-colors duration-300";

  const printContentStyle = isPrintPreview ? {
      transform: `scale(${printScale})`,
      transformOrigin: 'top left',
      width: `${(100 / printScale)}%`
  } : {};

  if (!isAuthenticated) {
    return (
      <div className={isDarkMode ? 'dark' : ''}>
        <LoginScreen onLoginSuccess={login} isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      </div>
    );
  }

  return (
    <div className={`${isDarkMode ? 'dark' : ''} h-full`}>
      <style>{` 
        @media print { 
            @page { size: ${printOrientation}; margin: 10mm; } 
            body {
                /* Scale body based on printScale to affect actual print output */
                transform: scale(${printScale});
                transform-origin: top left;
                width: ${100 / printScale}%;
            }
        } 
      `}</style>
      <EncryptedWatermark />
      <SecurityGateModal isOpen={isSecurityGateOpen} onClose={() => setIsSecurityGateOpen(false)} onSuccess={handleSecurityGateSuccess} expectedPassword={getCurrentUserPassword()} />
      
      <GoogleIntegrationModal 
        isOpen={isGoogleModalOpen} 
        onClose={() => setIsGoogleModalOpen(false)} 
        onPrint={() => setIsPrintPreview(true)} 
      />

      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onUpdate={updateUserProfile}
        initialRole={userRole}
        initialGroup={userGroup}
        initialDept={userDepartment}
      />

      <div className={`min-h-screen font-sans ${isPrintPreview ? 'bg-gray-800 p-8 flex justify-center print:bg-white print:p-0' : 'bg-gray-100 dark:bg-neutral-950 p-4 md:p-8 print:p-0 print:bg-white transition-colors duration-300'}`}>
        
        {!isPrintPreview && (
          <div className="max-w-[1200px] mx-auto bg-slate-800 dark:bg-black/40 text-slate-100 rounded-lg shadow-lg mb-8 p-4 print:hidden backdrop-blur-sm border border-slate-700/50">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 border-b border-slate-600 pb-4">
                <div className="flex items-center gap-3 mb-2 xl:mb-0 cursor-pointer select-none" onClick={handleLogoClick} title="Helpdesk Pro">
                  <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
                    <ClipboardList size={24} className="text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold leading-tight tracking-wide">Helpdesk Pro</h1>
                    <div className="flex items-center gap-2">
                         <span className="text-xs text-slate-400 font-medium">Daily Report Manager</span>
                         {isDemo && <span className="text-[10px] bg-amber-500 text-black px-1.5 rounded font-bold uppercase flex items-center gap-1"><Lock size={8}/> Demo Mode</span>}
                         {isExecutive && <span className="text-[10px] bg-purple-500 text-white px-1.5 rounded font-bold uppercase flex items-center gap-1"><User size={8}/> Executive View</span>}
                         {isConnected && <span className="text-[10px] bg-emerald-500 text-black px-1.5 rounded font-bold uppercase flex items-center gap-1"><Cloud size={8}/> Sync On</span>}
                         {!isExecutive && !isDemo && !isAdmin && <span className="text-[10px] bg-blue-500 text-white px-1.5 rounded font-bold uppercase flex items-center gap-1"><Users size={8}/> User Access</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 w-full xl:w-auto items-center">
                   <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-700 overflow-x-auto">
                     {/* Navigation Buttons */}
                     <button onClick={() => setCurrentView('dashboard')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'dashboard' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <LayoutDashboard size={16} /> Dashboard
                     </button>
                     <button onClick={() => setCurrentView('servicedesk')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'servicedesk' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <Headset size={16} /> Service Desk
                     </button>
                     <button onClick={() => setCurrentView('insights')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'insights' ? 'bg-violet-500 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <BarChart3 size={16} /> Insights
                     </button>
                     <button onClick={() => setCurrentView('employees')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'employees' ? 'bg-violet-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <Users size={16} /> Employees
                     </button>
                     <button onClick={() => setCurrentView('compliance')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'compliance' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <ShieldCheck size={16} /> Compliance
                     </button>
                     <button onClick={() => setCurrentView('analysis')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'analysis' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <Bot size={16} /> AI Analyst
                     </button>
                     <button onClick={() => setCurrentView('editor')} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'editor' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                       <FileText size={16} /> Report
                     </button>
                     <button onClick={handleDatabaseClick} className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${currentView === 'database' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white hover:bg-slate-700'} ${(!isAdmin) ? 'opacity-50 cursor-not-allowed' : ''}`}>
                       <Database size={16} /> Database
                     </button>
                   </div>

                   <button onClick={toggleTheme} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-yellow-300" title="Toggle Dark Mode">
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                  </button>

                  <button onClick={() => setIsProfileModalOpen(true)} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-white" title="User Profile">
                    <UserCircle size={20} />
                  </button>

                   <button onClick={logout} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-colors border border-red-600/30 hover:border-red-500" title="Sign Out">
                    <LogOut size={16} /> <span className="hidden md:inline">Logout</span>
                   </button>

                  {(currentView === 'editor' || currentView === 'servicedesk') && (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-blue-900/30 p-2 rounded-lg border border-blue-500/30">
                      <label className="flex items-center gap-2 text-blue-300 font-bold text-sm"><Calendar size={16} /><span>Selected:</span></label>
                      <input type="date" value={selectedIsoDate} onChange={(e) => { if (isReadOnlyMode) return; setSelectedIsoDate(e.target.value); }} disabled={isReadOnlyMode} className={`bg-white text-slate-900 font-bold px-3 py-1 rounded border-2 border-blue-500 shadow focus:ring-2 focus:ring-blue-400 outline-none text-sm ${isReadOnlyMode ? 'opacity-70 cursor-not-allowed' : ''}`}/>
                    </div>
                  )}
                </div>
              </div>

              {/* Advanced Filter Controls (Editor Mode Only) */}
              {currentView === 'editor' && (
                <div className="bg-slate-700/30 p-3 rounded-lg border border-slate-600/50 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                   <div className="flex items-center gap-2 text-sm text-slate-300 min-w-[100px]">
                      <Filter size={16} className="text-blue-400" />
                      <span className="font-semibold">Filter:</span>
                   </div>
                   
                   <div className="flex flex-wrap gap-2 items-center text-xs">
                      <div className="flex bg-slate-800/50 rounded-lg p-1 gap-1 border border-slate-700">
                          <button onClick={() => setPredefinedRange('today')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'today' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Today</button>
                          <button onClick={() => setPredefinedRange('yesterday')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'yesterday' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Yesterday</button>
                          <button onClick={() => setPredefinedRange('last7Days')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'last7Days' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Last 7 Days</button>
                      </div>
                      <div className="flex bg-slate-800/50 rounded-lg p-1 gap-1 border border-slate-700">
                          <button onClick={() => setPredefinedRange('thisWeek')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'thisWeek' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>This Week</button>
                          <button onClick={() => setPredefinedRange('lastWeek')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'lastWeek' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Last Week</button>
                          <button onClick={() => setPredefinedRange('last30Days')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'last30Days' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Last 30 Days</button>
                      </div>
                      <div className="flex bg-slate-800/50 rounded-lg p-1 gap-1 border border-slate-700">
                          <button onClick={() => setPredefinedRange('thisMonth')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'thisMonth' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>This Month</button>
                          <button onClick={() => setPredefinedRange('lastMonth')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'lastMonth' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Last Month</button>
                      </div>
                      <div className="flex bg-slate-800/50 rounded-lg p-1 gap-1 border border-slate-700">
                          <button onClick={() => setPredefinedRange('thisQuarter')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'thisQuarter' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>This Quarter</button>
                          <button onClick={() => setPredefinedRange('lastQuarter')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'lastQuarter' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>Last Quarter</button>
                          <button onClick={() => setPredefinedRange('thisYear')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'thisYear' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>This Year</button>
                          <button onClick={() => setPredefinedRange('all')} className={`px-3 py-1.5 rounded transition-colors ${activeRangeType === 'all' ? 'bg-purple-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>All Time</button>
                      </div>
                   </div>

                   <div className="flex items-center gap-2 text-xs ml-auto bg-slate-900/50 p-1.5 rounded border border-slate-700">
                      <CalendarRange size={14} className="text-slate-400"/>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-[10px] uppercase font-bold">From</span>
                          <input type="date" value={dateFilter.start} onChange={e => { setDateFilter(prev => ({...prev, start: e.target.value})); setActiveRangeType('custom'); }} className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-slate-200 w-28 outline-none focus:border-blue-500 transition-colors" />
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-[10px] uppercase font-bold">To</span>
                          <input type="date" value={dateFilter.end} onChange={e => { setDateFilter(prev => ({...prev, end: e.target.value})); setActiveRangeType('custom'); }} className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-slate-200 w-28 outline-none focus:border-blue-500 transition-colors" />
                        </div>
                      </div>
                   </div>
                </div>
              )}

              {/* ... (Existing History Browser - Unchanged) ... */}
              {currentView === 'editor' && (
                <div className="flex flex-col gap-2">
                   <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      <span className="flex items-center gap-1"><History size={12}/> Reports</span>
                      <ChevronRight size={10} />
                      <button onClick={() => { setBrowserYear(null); setBrowserMonth(null); }} className={`hover:text-blue-400 transition-colors ${!browserYear ? 'text-white' : ''}`}>All Years</button>
                      {browserYear && (
                        <>
                           <ChevronRight size={10} />
                           <button onClick={() => setBrowserMonth(null)} className={`hover:text-blue-400 transition-colors ${!browserMonth ? 'text-white' : ''}`}>{browserYear}</button>
                        </>
                      )}
                      {browserYear && browserMonth && (
                        <>
                           <ChevronRight size={10} />
                           <span className="text-white">{getMonthOnlyName(browserMonth)}</span>
                        </>
                      )}
                   </div>

                   <div className="bg-slate-900/30 border border-slate-700 rounded-lg p-3 min-h-[80px]">
                      {availableReportDates.length === 0 ? (
                         <div className="text-slate-500 text-xs italic p-2">No reports found in selected range.</div>
                      ) : !browserYear ? (
                        <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-left-4 duration-300">
                           {Object.keys(reportTree).sort().reverse().map(year => (
                              <button key={year} onClick={() => setBrowserYear(year)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-600 hover:bg-slate-700 hover:border-slate-500 transition-all group">
                                <FolderOpen size={16} className="text-amber-500 group-hover:text-amber-400" />
                                <div className="text-left"><div className="text-xs font-bold text-slate-200 group-hover:text-white">{year}</div><div className="text-[10px] text-slate-400">{Object.keys(reportTree[year]).length} months</div></div>
                              </button>
                           ))}
                        </div>
                      ) : !browserMonth ? (
                        <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-left-4 duration-300">
                           <button onClick={() => setBrowserYear(null)} className="px-3 py-2 rounded-lg border border-transparent text-slate-500 hover:text-slate-300 text-xs flex items-center gap-1"><ChevronUp size={14} className="rotate-90 transform"/> Back</button>
                           {Object.keys(reportTree[browserYear]).sort().reverse().map(monthKey => (
                              <button key={monthKey} onClick={() => setBrowserMonth(monthKey)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800 border border-slate-600 hover:bg-slate-700 hover:border-slate-500 transition-all group">
                                <Folder size={16} className="text-blue-500 group-hover:text-blue-400" />
                                <div className="text-left"><div className="text-xs font-bold text-slate-200 group-hover:text-white">{getMonthOnlyName(monthKey)}</div><div className="text-[10px] text-slate-400">{reportTree[browserYear][monthKey].length} reports</div></div>
                              </button>
                           ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-left-4 duration-300">
                           <button onClick={() => setBrowserMonth(null)} className="px-3 py-2 rounded-lg border border-transparent text-slate-500 hover:text-slate-300 text-xs flex items-center gap-1"><ChevronUp size={14} className="rotate-90 transform"/> Back</button>
                           {reportTree[browserYear][browserMonth]?.map(date => (
                              <button key={date} onClick={() => setSelectedIsoDate(date)} className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${date === selectedIsoDate ? 'bg-blue-600 border-blue-500 text-white shadow-lg' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white hover:border-slate-500'}`}>
                                <FileText size={14} className={date === selectedIsoDate ? 'text-blue-200' : 'text-slate-400'} />
                                <span className="text-xs font-mono font-bold">{toDisplayDate(date)}</span>
                              </button>
                           ))}
                        </div>
                      )}
                   </div>
                </div>
              )}
            </div>
          </div>
        )}

        {currentView === 'dashboard' ? (
           <DashboardView reports={reports} />
        ) : currentView === 'insights' ? (
           <InsightsView reports={reports} />
        ) : currentView === 'compliance' ? (
           <ComplianceView reports={reports} history={auditHistory} onSaveHistory={saveAudit} />
        ) : currentView === 'employees' ? (
           <EmployeeKPIView reports={reports} />
        ) : currentView === 'analysis' ? (
           <AIAnalysisView reports={reports} />
        ) : currentView === 'servicedesk' ? (
           <ServiceDeskView reports={reports} currentDate={selectedIsoDate} onUpdateReport={updateReport} />
        ) : currentView === 'database' ? (
          <DatabaseView reports={reports} onImport={importData} onUpdateReports={setReports} />
        ) : (
          <div className={containerClasses}>
            <div style={printContentStyle} className="origin-top-left">
            {/* ... existing report editor JSX (unchanged but hidden behind view check) ... */}
            {isScanning && <div className="absolute inset-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg"><div className="animate-spin text-blue-600 mb-4"><ScanLine size={48} /></div><h2 className="text-2xl font-bold text-blue-900 dark:text-blue-400">Scanning Document...</h2><p className="text-slate-600 dark:text-slate-300 mt-2">Extracting data with AI vision...</p></div>}
            
            {/* React Query State Indicators */}
            {(pushMutation.isPending || pullMutation.isPending) && (
              <div className="absolute inset-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg">
                <div className="animate-spin text-emerald-600 mb-4"><RefreshCw size={48} /></div>
                <h2 className="text-2xl font-bold text-emerald-900 dark:text-emerald-400">Syncing Database...</h2>
                <p className="text-slate-600 dark:text-slate-300 mt-2">Synchronizing reports with Supabase...</p>
              </div>
            )}

            <div className="flex justify-end mb-4 print:hidden gap-2">
              <button onClick={() => setIsGoogleModalOpen(true)} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors" title="Export Options"><Share2 size={16} /><span>Google / PDF Export</span></button>
              <div className="w-px h-4 bg-slate-300 dark:bg-neutral-700 self-center"></div>
              <button onClick={() => setIsPrintPreview(true)} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors" title="Print Preview"><Eye size={16} /><span>Print Preview</span></button>
            </div>

            <div className="mb-6">
              <div className="border-2 border-black dark:border-neutral-500 p-2 mb-2 text-center bg-white dark:bg-neutral-800 print:bg-white print:border-black"><h1 className="text-2xl font-black uppercase tracking-wide text-black dark:text-white print:text-black">HELPDESK DAILY REPORT</h1></div>
              <div className="flex border border-black dark:border-neutral-600 w-64 relative print:border-black"><div className="bg-white dark:bg-neutral-800 font-bold px-2 py-1 border-r border-black dark:border-neutral-600 text-sm flex items-center text-black dark:text-white print:bg-white print:border-black print:text-black">DATE:</div><input type="text" value={currentReportData.date} onChange={(e) => handleDateChange(e.target.value)} onBlur={handleDateBlur} disabled={isReadOnlyMode} placeholder="DD/MM/YYYY" className={`w-full px-2 py-1 outline-none font-medium text-sm bg-gray-50 dark:bg-neutral-900 text-black dark:text-white focus:bg-blue-50 dark:focus:bg-blue-900/20 transition-colors print:hidden ${isPrintPreview ? 'hidden' : 'block'} ${isReadOnlyMode ? 'bg-transparent cursor-not-allowed' : ''}`}/><div className={`w-full px-2 py-1 font-medium text-sm text-black print:block ${isPrintPreview ? 'block' : 'hidden'}`}>{currentReportData.date}</div></div>
            </div>

            <TableSection title="" data={currentReportData.mainTickets} onUpdate={updateMainTickets} onAdd={addMainTicket} onDelete={deleteMainTicket} isPrintPreview={isPrintPreview} isReadOnly={isReadOnlyMode} onTicketClick={handleTicketClick} columns={[{ key: 'no', header: 'No.', width: 'w-10' }, { key: 'item', header: 'ITEM', width: 'w-[20%]', align: 'left' }, { key: 'ticketNumber', header: 'Ticket Number', width: 'w-24' }, { key: 'createdBy', header: 'Created By', width: 'w-24' }, { key: 'duration', header: 'Duration of Work (Minutes)', width: 'w-24' }, { key: 'assignee', header: 'Assigned To', width: 'w-24', options: techOptions }, { key: 'status', header: 'STATUS', width: 'w-24', isStatus: true }, { key: 'priority', header: 'PRIORITY', width: 'w-20', isStatus: true }, { key: 'team', header: 'TEAM', width: 'w-24', options: teamOptions, strictSelect: true }, { key: 'ticketAgeHours', header: 'Ticket Age (Hours)', width: 'w-24' }, { key: 'escalation', header: 'ESCALATION', width: 'w-24' }, { key: 'remarks', header: 'REMARKS', align: 'left' }]} />
            <TableSection title="Collab Tickets" data={currentReportData.collabTickets} onUpdate={updateCollabTickets} onAdd={addCollabTicket} onDelete={deleteCollabTicket} isPrintPreview={isPrintPreview} isReadOnly={isReadOnlyMode} onTicketClick={handleTicketClick} columns={[{ key: 'no', header: 'No', width: 'w-10' }, { key: 'item', header: 'ITEM', width: 'w-[20%]', align: 'left' }, { key: 'ticketNumber', header: 'Ticket Number', width: 'w-24' }, { key: 'createdBy', header: 'Created By', width: 'w-24' }, { key: 'duration', header: 'Duration', width: 'w-24' }, { key: 'collab', header: 'COLLAB', width: 'w-24' }, { key: 'status', header: 'STATUS', width: 'w-24', isStatus: true }, { key: 'priority', header: 'PRIORITY', width: 'w-20', isStatus: true }, { key: 'team', header: 'TEAM', width: 'w-24', options: teamOptions, strictSelect: true }, { key: 'ticketAgeHours', header: 'Ticket Age (Hours)', width: 'w-24' }, { key: 'assignee', header: 'Assigned To', width: 'w-24', options: techOptions }, { key: 'escalation', header: 'ESCALATION', width: 'w-24' }, { key: 'remarks', header: 'REMARKS', align: 'left' }]} />

            <div className="relative group/filter">
              {!isPrintPreview && (
                <div className="mb-2 p-2 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700 flex flex-wrap items-center gap-2 print:hidden">
                    <div className="flex items-center gap-1 text-xs font-bold text-gray-500 uppercase mr-2"><ListFilter size={14} /> Filter Pending:</div>
                    <div className="relative"><Search className="absolute left-2 top-1.5 text-gray-400" size={14} /><input type="text" placeholder="Search pending..." value={pendingFilters.search} onChange={(e) => setPendingFilters(prev => ({...prev, search: e.target.value}))} className="text-xs border border-gray-300 dark:border-neutral-600 rounded pl-7 pr-2 py-1.5 outline-none focus:border-blue-500 transition-colors bg-white dark:bg-neutral-900 text-gray-700 dark:text-gray-300 w-32 focus:w-48"/></div>
                    <MultiSelectFilter label="Status" options={pendingFilterOptions.statuses} selected={pendingFilters.status} onChange={(val) => togglePendingFilter('status', val)} isOpen={activeFilterDropdown === 'status'} onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'status' ? null : 'status')} />
                    <MultiSelectFilter label="Priority" options={pendingFilterOptions.priorities} selected={pendingFilters.priority} onChange={(val) => togglePendingFilter('priority', val)} isOpen={activeFilterDropdown === 'priority'} onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'priority' ? null : 'priority')} />
                    <MultiSelectFilter label="Assignee" options={pendingFilterOptions.assignees} selected={pendingFilters.assignee} onChange={(val) => togglePendingFilter('assignee', val)} isOpen={activeFilterDropdown === 'assignee'} onToggle={() => setActiveFilterDropdown(activeFilterDropdown === 'assignee' ? null : 'assignee')} />
                    {(pendingFilters.status.length > 0 || pendingFilters.priority.length > 0 || pendingFilters.assignee.length > 0 || pendingFilters.search) && (
                        <button onClick={() => setPendingFilters({ status: [], priority: [], assignee: [], search: '' })} className="text-xs text-red-500 hover:text-red-700 ml-auto font-medium px-2 py-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors flex items-center gap-1"><X size={12} /> Clear Filters</button>
                    )}
                </div>
              )}
              <TableSection 
                title="Pending Tickets" 
                data={filteredPendingTickets} 
                onUpdate={updatePendingTickets} 
                onAdd={addPendingTicket} 
                onDelete={deletePendingTicket} 
                isPrintPreview={isPrintPreview} 
                isReadOnly={isReadOnlyMode} 
                onSort={handlePendingSort} 
                sortConfig={pendingSort} 
                getRowClassName={getPendingRowClass} 
                onTicketClick={handleTicketClick} 
                columns={[
                    { key: 'createdOn', header: 'CREATED ON', width: 'w-24' }, 
                    { key: 'item', header: 'ITEM', width: 'w-[20%]', align: 'left' }, 
                    { key: 'ticketNumber', header: 'Ticket Number', width: 'w-24' }, 
                    { key: 'createdBy', header: 'Created By', width: 'w-24' }, 
                    { key: 'duration', header: 'Duration', width: 'w-20' }, 
                    { key: 'assignee', header: 'ASSIGNEE', width: 'w-32', options: techOptions }, 
                    { key: 'status', header: 'STATUS', width: 'w-24', isStatus: true }, 
                    { key: 'priority', header: 'PRIORITY', width: 'w-20', isStatus: true }, 
                    { key: 'team', header: 'TEAM', width: 'w-24', options: teamOptions, strictSelect: true }, 
                    { key: 'ticketAgeHours', header: 'Ticket Age (Hours)', width: 'w-24' }, 
                    { key: 'escalation', header: 'ESCALATION', width: 'w-20' }, 
                    { key: 'remarks', header: 'REMARKS', align: 'left' }
                ]} 
              />
            </div>

            <TableSection title="Tech Team Tickets" data={currentReportData.techTeamMetrics} onUpdate={updateTechTeam} onAdd={addTechTeam} onDelete={deleteTechTeam} isPrintPreview={isPrintPreview} isReadOnly={isReadOnlyMode} columns={[{ key: 'name', header: 'NAME', width: 'w-32' }, { key: 'open', header: 'Open', width: 'w-16' }, { key: 'inProgress', header: 'In Progress', width: 'w-20' }, { key: 'onHold', header: 'On Hold', width: 'w-16' }, { key: 'scheduled', header: 'Scheduled', width: 'w-20' }, { key: 'resolved', header: 'Resolved', width: 'w-16' }, { key: 'closed', header: 'Closed', width: 'w-16' }, { key: 'totalTickets', header: 'Total Tickets', width: 'w-24' }, { key: 'totalWorkHours', header: 'Total Work Hours' }, { key: 'avgResolutionTime', header: 'Avg Resolution', width: 'w-24' }]} />
            <TableSection title="Upcoming Projects" data={currentReportData.upcomingProjects} onUpdate={updateUpcoming} onAdd={addUpcoming} onDelete={deleteUpcoming} isPrintPreview={isPrintPreview} isReadOnly={isReadOnlyMode} onTicketClick={handleTicketClick} columns={[{ key: 'date', header: 'Date', width: 'w-24' }, { key: 'item', header: 'ITEM', width: 'w-[30%]', align: 'left' }, { key: 'ticketNumber', header: 'Ticket Number', width: 'w-24' }, { key: 'duration', header: 'Duration', width: 'w-20' }, { key: 'assignee', header: 'ASSIGNEE', width: 'w-32', options: techOptions }, { key: 'status', header: 'STATUS', width: 'w-24', isStatus: true }, { key: 'team', header: 'TEAM', width: 'w-24', options: teamOptions, strictSelect: true }, { key: 'ticketAgeHours', header: 'Ticket Age (Hours)', width: 'w-24' }, { key: 'escalation', header: 'ESCALATION', width: 'w-24' }, { key: 'deadline', header: 'Deadline', width: 'w-24' }, { key: 'dueDate', header: 'Due Date', width: 'w-24' }, { key: 'remarks', header: 'REMARKS', align: 'left' }]} />
            </div>

            {!isPrintPreview ? (
              <div className="fixed bottom-6 right-6 flex flex-col gap-3 print:hidden">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                {!isReadOnlyMode && (<button onClick={handleScanClick} disabled={isScanning || analysisMutation.isPending} className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-emerald-700 transition-all font-semibold disabled:opacity-70 disabled:cursor-not-allowed">{isScanning ? <Loader2 className="animate-spin" size={20} /> : <Camera size={20} />}{isScanning ? 'Scanning...' : 'Scan Image'}</button>)}
                <button onClick={() => setIsGoogleModalOpen(true)} className="flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-full shadow-lg hover:bg-black transition-all font-semibold"><Cloud size={20} /> Cloud Export</button>
                <button onClick={handleAnalyze} disabled={analysisMutation.isPending || isScanning} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-full shadow-lg hover:from-blue-700 hover:to-indigo-700 transition-all font-semibold disabled:opacity-70 disabled:cursor-not-allowed">{analysisMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}{analysisMutation.isPending ? 'Analyzing...' : 'AI Analysis'}</button>
              </div>
            ) : (
              <div className="fixed bottom-6 right-6 print:hidden flex flex-col items-end gap-3">
                 <div className="bg-gray-800 p-2 rounded-lg flex items-center gap-2 shadow-lg">
                    <button onClick={() => setPrintScale(s => Math.max(0.5, s - 0.1))} className="p-2 rounded text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Zoom Out"><ZoomOut size={20} /></button>
                    <span className="text-white text-xs font-bold min-w-[40px] text-center">{Math.round(printScale * 100)}%</span>
                    <button onClick={() => setPrintScale(s => Math.min(1.5, s + 0.1))} className="p-2 rounded text-gray-400 hover:bg-gray-700 hover:text-white transition-colors" title="Zoom In"><ZoomIn size={20} /></button>
                    <div className="w-px h-6 bg-gray-600 mx-1"></div>
                    <button onClick={() => setPrintOrientation('portrait')} className={`p-2 rounded transition-colors ${printOrientation === 'portrait' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`} title="Portrait Mode"><RectangleVertical size={20} /></button>
                    <button onClick={() => setPrintOrientation('landscape')} className={`p-2 rounded transition-colors ${printOrientation === 'landscape' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-700 hover:text-white'}`} title="Landscape Mode"><RectangleHorizontal size={20} /></button>
                 </div>
                 <button onClick={handlePrint} className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-green-700 transition-all font-semibold"><Printer size={20} /> Print</button>
                 <button onClick={() => setIsPrintPreview(false)} className="flex items-center gap-2 bg-red-600 text-white px-6 py-3 rounded-full shadow-lg hover:bg-red-700 transition-all font-semibold"><X size={20} /> Exit Preview</button>
              </div>
            )}

            {analysisResult && (
               <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 print:hidden">
                 <div className="bg-white dark:bg-neutral-800 rounded-lg w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-700">
                   <div className="p-6 border-b dark:border-neutral-700 flex justify-between items-center bg-indigo-50 dark:bg-neutral-900 rounded-t-lg"><h2 className="text-xl font-bold text-indigo-900 dark:text-indigo-400 flex items-center gap-2"><Sparkles size={20} className="text-indigo-600 dark:text-indigo-400"/> AI Executive Summary</h2><button onClick={() => setAnalysisResult(null)} className="text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white text-xl font-bold">&times;</button></div>
                   <div className="p-6 overflow-y-auto prose prose-sm max-w-none dark:prose-invert">{analysisResult.split('\n').map((line, i) => <p key={i} className={`mb-2 text-gray-800 dark:text-gray-200 ${line.startsWith('#') ? 'font-bold text-lg text-indigo-800 dark:text-indigo-300' : line.startsWith('*') || line.startsWith('-') ? 'pl-4' : ''}`}>{line.replace(/#/g, '').replace(/\*/g, '• ')}</p>)}</div>
                   <div className="p-4 border-t dark:border-neutral-700 bg-gray-50 dark:bg-neutral-900 rounded-b-lg flex justify-end"><button onClick={() => setAnalysisResult(null)} className="px-4 py-2 bg-gray-800 dark:bg-neutral-700 text-white rounded hover:bg-gray-900 dark:hover:bg-neutral-600">Close</button></div>
                 </div>
               </div>
            )}

            {selectedTicketNumber && <TicketLookupModal ticketNumber={selectedTicketNumber} date={currentReportData.date} data={matchedTickets} onClose={() => setSelectedTicketNumber(null)} />}

            {isSettingsOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 print:hidden">
                <div className="bg-white dark:bg-neutral-800 rounded-lg w-full max-w-md shadow-2xl border border-gray-200 dark:border-neutral-700">
                  <div className="p-6 border-b dark:border-neutral-700 flex justify-between items-center bg-slate-50 dark:bg-neutral-900 rounded-t-lg">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2"><Settings size={20} /> App Settings</h2>
                    <button onClick={() => setIsSettingsOpen(false)} className="text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white text-xl font-bold">&times;</button>
                  </div>
                  <div className="p-6 max-h-[60vh] overflow-y-auto">
                    <div className="mb-6 border-b border-gray-200 dark:border-neutral-700 pb-6">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1"><Key size={16} /> Google Gemini API Key</label>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Required for AI Analysis & OCR Scanning. Encrypted locally.</p>
                      <div className="flex gap-2 mb-2"><input type="password" value={apiKeyInput} onChange={(e) => { setApiKeyInput(e.target.value); setGeminiStatus(null); }} placeholder="AIzaSy..." className="flex-1 p-2 border border-slate-300 dark:border-neutral-600 rounded bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"/><button onClick={handleTestGemini} disabled={isGeminiTesting || !apiKeyInput} className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 disabled:opacity-50 text-xs font-bold">{isGeminiTesting ? <Loader2 className="animate-spin" size={14} /> : 'Test'}</button></div>
                      {geminiStatus && <div className={`text-xs flex items-center gap-1 font-bold ${geminiStatus === 'valid' ? 'text-emerald-600' : 'text-red-600'}`}>{geminiStatus === 'valid' ? <CheckCircle2 size={14}/> : <AlertCircle size={14}/>}{geminiStatus === 'valid' ? 'Connection Successful' : 'Connection Failed'}</div>}
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1"><CloudCog size={16} /> Supabase Configuration</label>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Connect a live database for syncing.</p>
                        <div className="space-y-3"><input type="text" value={supabaseUrlInput} onChange={(e) => setSupabaseUrlInput(e.target.value)} placeholder="Project URL (https://xyz.supabase.co)" className="w-full p-2 border border-slate-300 dark:border-neutral-600 rounded bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-xs"/><input type="password" value={supabaseKeyInput} onChange={(e) => setSupabaseKeyInput(e.target.value)} placeholder="Anon Key" className="w-full p-2 border border-slate-300 dark:border-neutral-600 rounded bg-white dark:bg-neutral-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none text-xs"/></div>
                         <div className="mt-4 flex gap-2">{isConnected ? <div className="text-xs text-emerald-600 flex items-center gap-1 bg-emerald-100 dark:bg-emerald-900/20 px-2 py-1 rounded"><Cloud size={14} /> Connected to Cloud</div> : <div className="text-xs text-slate-400 italic">Not Connected</div>}{isConnected && <><button onClick={handlePushSync} disabled={pushMutation.isPending} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">Push Local</button><button onClick={handlePullSync} disabled={pullMutation.isPending} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200">Pull Cloud</button></>}</div>
                    </div>
                    <div className="flex justify-end gap-3 mt-6 pt-4 border-t dark:border-neutral-700"><button onClick={() => setIsSettingsOpen(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-neutral-700 rounded">Cancel</button><button onClick={saveSettings} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Save & Close</button></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
