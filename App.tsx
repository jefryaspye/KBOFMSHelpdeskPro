import React, { useState, useEffect, useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider, useAppContext } from './context/AppContext';
import LoginScreen from './components/LoginScreen';
import DashboardView from './components/DashboardView';
import ServiceDeskView from './components/ServiceDeskView';
import ComplianceView from './components/ComplianceView';
import EmployeeKPIView from './components/EmployeeKPIView';
import InsightsView from './components/InsightsView';
import DatabaseView from './components/DatabaseView';
import SIEMView from './components/SIEMView';
import PMPView from './components/PMPView';
import WorkOrderView from './components/WorkOrderView';
import UserProfileModal from './components/UserProfileModal';
import OllamaModal from './components/OllamaModal';
import { 
  LayoutDashboard, 
  Headset, 
  ShieldCheck, 
  User, 
  BarChart2, 
  Database, 
  Bot, 
  Menu, 
  Sun, 
  Moon, 
  UserCircle, 
  Settings, 
  LogOut,
  Home,
  ChevronRight,
  Calendar,
  ChevronLeft,
  ChevronDown,
  BrainCircuit,
  ShieldAlert,
  CalendarCheck,
  ClipboardList
} from 'lucide-react';
import { encryptData } from './utils/security'; // encryptData is now passphrase-aware

const App: React.FC = () => {
  const { 
    isAuthenticated, 
    login, // Login now accepts optional passphrase
    logout, 
    currentUser,
    userRole,
    userGroup,
    userDepartment, 
    reports, 
    setReports, 
    updateReport, 
    importData, 
    auditHistory,
    saveAudit,
    updateUserProfile,
    isDarkMode, 
    toggleTheme,
    printOrientation,
    isProductionMode, // New: Get production mode state
    toggleProductionMode, // New: Get toggle function
  } = useAppContext();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOllamaModalOpen, setIsOllamaModalOpen] = useState(false);
  
  // --- Report Navigation Helpers ---
  const availableDates = useMemo(() => {
      return Object.keys(reports).sort().reverse(); // Newest first
  }, [reports]);

  // Navigation State - Initialize to latest available date
  const [currentViewDate, setCurrentViewDate] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    if (reports[today]) {
        return today;
    }
    // Since availableDates isn't available in the initializer scope, recalculate.
    const allDates = Object.keys(reports).sort().reverse();
    return allDates.length > 0 ? allDates[0] : today;
  });

  // Settings State - Pre-fill URL from Config if available
  const [apiKey, setApiKey] = useState('');
  const [supabaseUrl, setSupabaseUrl] = useState(localStorage.getItem('supabase_url') || 'https://uqqtffachnhwsazopjed.supabase.co');
  const [supabaseKey, setSupabaseKey] = useState('');

  const isAdmin = userGroup === 'Administrator Group';

  // Apply Theme
  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  const handleSaveSettings = async () => {
      // encryptData now internally checks for the session passphrase
      if (apiKey) localStorage.setItem('gemini_api_key', await encryptData(apiKey));
      if (supabaseUrl) localStorage.setItem('supabase_url', supabaseUrl);
      if (supabaseKey) localStorage.setItem('supabase_key', await encryptData(supabaseKey));
      setIsSettingsOpen(false);
      alert("Settings Saved. Please refresh if API Key changed.");
  };

  const handleDateStep = (step: number) => {
    if (availableDates.length === 0) return;

    const currentIndex = availableDates.indexOf(currentViewDate);

    // Defensive fallback if current date isn't in the list
    if (currentIndex === -1) {
        const d = new Date(currentViewDate);
        d.setDate(d.getDate() + step);
        setCurrentViewDate(d.toISOString().split('T')[0]);
        return;
    }

    if (step < 0) { // Moving backwards to previous available date
      // availableDates is sorted DESC, so "previous" date is at a higher index.
      const prevIndex = currentIndex + 1;
      if (prevIndex < availableDates.length) {
        setCurrentViewDate(availableDates[prevIndex]);
      }
    } else { // Moving forwards to next available date
      // "Next" date is at a lower index.
      const nextIndex = currentIndex - 1;
      if (nextIndex >= 0) {
        setCurrentViewDate(availableDates[nextIndex]);
      }
    }
  };

  const handleTabChange = (id: string) => {
      setActiveTab(id);
      if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  if (!isAuthenticated) {
    return (
        <LoginScreen 
            onLoginSuccess={login} 
            isDarkMode={isDarkMode} 
            toggleTheme={toggleTheme} 
            isProductionMode={isProductionMode} // Pass production mode state
        />
    );
  }

  const renderContent = () => {
      switch(activeTab) {
          case 'dashboard': return <DashboardView reports={reports} />;
          // Force re-mount when date changes using key to update internal state of ServiceDeskView
          case 'servicedesk': return <ServiceDeskView key={currentViewDate} reports={reports} currentDate={currentViewDate} onUpdateReport={updateReport} />;
          case 'compliance': return <ComplianceView reports={reports} history={auditHistory} onSaveHistory={saveAudit} />;
          case 'employees': return <EmployeeKPIView reports={reports} />;
          case 'insights': return <InsightsView reports={reports} />;
          case 'database': return <DatabaseView reports={reports} onImport={importData} onUpdateReports={setReports} />;
          case 'siem': return <SIEMView />;
          case 'pmp': return <PMPView />;
          case 'workorder': return <WorkOrderView />;
          default: return <DashboardView reports={reports} />;
      }
  };

  const NavItem = ({ id, label, icon: Icon }: any) => (
      <button 
        onClick={() => handleTabChange(id)}
        className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-r-4 ${
            activeTab === id 
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400' 
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 border-transparent'
        }`}
      >
          <Icon size={20} />
          {label}
      </button>
  );

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-black text-gray-900 dark:text-white overflow-hidden transition-colors duration-300 font-sans">
        
        {/* Dynamic Print Styles */}
        <style>
          {`
            @media print {
              @page {
                size: ${printOrientation};
                margin: 10mm;
              }
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
                overflow: visible !important;
                background: white !important;
                color: black !important;
              }
              /* Ensure tables fit and break correctly */
              table {
                width: 100% !important;
                max-width: 100% !important;
                page-break-inside: auto;
              }
              tr {
                page-break-inside: avoid; 
                page-break-after: auto;
              }
              thead {
                display: table-header-group;
              }
              tfoot {
                display: table-footer-group;
              }
              /* Hide scrolls in print, allow content to expand */
              .overflow-x-auto, .overflow-y-auto {
                overflow: visible !important;
                height: auto !important;
                max-height: none !important;
              }
              /* Hide fixed elements */
              .fixed {
                position: static !important;
              }
              /* Dark mode override for print */
              .dark .print\\:text-black { color: black !important; }
              .dark .print\\:bg-white { background: white !important; }
              .dark .print\\:border-black { border-color: black !important; }
            }
          `}
        </style>

        {/* Sidebar */}
        <div className={`fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 transform transition-transform duration-300 lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} print:hidden`}>
            <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-neutral-800">
                <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white">
                    <ShieldCheck className="text-blue-600" /> Helpdesk Pro
                    {isProductionMode && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-sm">
                            PROD
                        </span>
                    )}
                </div>
            </div>
            
            <div className="py-4 flex flex-col gap-1 overflow-y-auto h-[calc(100vh-4rem)]">
                <div className="px-4 mb-2 text-xs font-bold text-gray-400 uppercase tracking-wider">Main Menu</div>
                <NavItem id="dashboard" label="Dashboard" icon={LayoutDashboard} />
                <NavItem id="servicedesk" label="Service Desk" icon={Headset} />
                <NavItem id="employees" label="Employee KPIs" icon={User} />
                
                <div className="px-4 mb-2 mt-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Management</div>
                <NavItem id="insights" label="Insights & Trends" icon={BarChart2} />
                <NavItem id="compliance" label="Compliance Audit" icon={ShieldCheck} />
                <NavItem id="workorder" label="Work Orders" icon={ClipboardList} />
                <NavItem id="pmp" label="PMP Schedule" icon={CalendarCheck} />

                
                <div className="px-4 mb-2 mt-4 text-xs font-bold text-gray-400 uppercase tracking-wider">System</div>
                <NavItem id="siem" label="SIEM Monitoring" icon={ShieldAlert} />
                <NavItem id="database" label="Database Studio" icon={Database} />
            </div>
        </div>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
            <div className="fixed inset-0 bg-black/50 z-20 lg:hidden print:hidden" onClick={() => setIsSidebarOpen(false)}></div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden print:overflow-visible">
            
            {/* Header */}
            <header className="h-16 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 flex items-center justify-between px-4 lg:px-6 z-10 shrink-0 print:hidden">
                <div className="flex items-center gap-3">
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-lg lg:hidden">
                        <Menu size={20} className="text-gray-600 dark:text-gray-300" />
                    </button>
                    
                    {/* BREADCRUMB NAVIGATION */}
                    <div className="hidden sm:flex items-center gap-2 text-sm">
                        <button 
                            onClick={() => handleTabChange('dashboard')} 
                            className={`flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-neutral-800 px-2 py-1 rounded transition-colors ${activeTab === 'dashboard' ? 'text-gray-900 dark:text-white font-bold' : 'text-gray-500 dark:text-gray-400'}`}
                        >
                            <Home size={16} />
                            <span>Home</span>
                        </button>
                        
                        <ChevronRight size={14} className="text-gray-300" />
                        
                        <div className={`font-medium ${activeTab === 'servicedesk' ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white font-bold'}`}>
                            {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace(/([A-Z])/g, ' $1').trim()}
                        </div>

                        {/* Date Selector for Service Desk */}
                        {activeTab === 'servicedesk' && (
                            <>
                                <ChevronRight size={14} className="text-gray-300" />
                                <div className="flex items-center gap-1 bg-gray-100 dark:bg-neutral-800 rounded-md p-0.5 border border-gray-200 dark:border-neutral-700">
                                    <button 
                                        onClick={() => handleDateStep(-1)}
                                        className="p-1 hover:bg-white dark:hover:bg-neutral-700 rounded-md text-gray-500 dark:text-gray-400 transition-colors"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    
                                    <div className="relative group">
                                        <div className="flex items-center gap-2 px-2 py-1 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                                            <Calendar size={14} className="text-blue-500" />
                                            <span className="font-mono font-bold text-gray-800 dark:text-gray-200 text-xs">
                                                {currentViewDate}
                                            </span>
                                            <ChevronDown size={12} className="text-gray-400" />
                                        </div>
                                        
                                        {/* Dropdown for quick jump to available reports */}
                                        <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-xl hidden group-hover:block z-50 max-h-60 overflow-y-auto">
                                            <div className="p-2 text-[10px] uppercase font-bold text-gray-400 border-b border-gray-100 dark:border-neutral-800">Available Reports</div>
                                            {availableDates.length > 0 ? availableDates.map(date => (
                                                <button
                                                    key={date}
                                                    onClick={() => setCurrentViewDate(date)}
                                                    className={`w-full text-left px-3 py-2 text-xs flex justify-between items-center hover:bg-gray-50 dark:hover:bg-neutral-800 ${currentViewDate === date ? 'text-blue-600 font-bold bg-blue-50 dark:bg-blue-900/20' : 'text-gray-600 dark:text-gray-300'}`}
                                                >
                                                    {date}
                                                    {currentViewDate === date && <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>}
                                                </button>
                                            )) : (
                                                <div className="p-3 text-xs text-gray-400 text-center italic">No history found</div>
                                            )}
                                        </div>
                                    </div>

                                    <button 
                                        onClick={() => handleDateStep(1)}
                                        className="p-1 hover:bg-white dark:hover:bg-neutral-700 rounded-md text-gray-500 dark:text-gray-400 transition-colors"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                   <button onClick={toggleTheme} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-yellow-300" title="Toggle Dark Mode">
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                  </button>

                  <button onClick={() => setIsProfileModalOpen(true)} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-white" title="User Profile">
                    <UserCircle size={20} />
                  </button>

                  {isAdmin && (
                    <>
                        <button onClick={() => setIsSettingsOpen(true)} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-white" title="System Configuration">
                            <Settings size={20} />
                        </button>
                        {/* Ollama Modal Button */}
                        <button onClick={() => setIsOllamaModalOpen(true)} className="p-2 rounded-full bg-purple-600 hover:bg-purple-700 transition-colors border border-purple-500 text-white" title="Ollama Local AI Chat">
                            <BrainCircuit size={20} />
                        </button>
                    </>
                  )}

                   <button onClick={logout} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-colors border border-red-600/30 hover:border-red-500" title="Sign Out">
                    <LogOut size={16} /> <span className="hidden md:inline">Logout</span>
                   </button>
                </div>
            </header>

            <main className="flex-1 overflow-auto bg-gray-50 dark:bg-black/50 relative print:bg-white print:overflow-visible">
                {renderContent()}
            </main>
        </div>

        {/* Modals */}
        <UserProfileModal 
            isOpen={isProfileModalOpen} 
            onClose={() => setIsProfileModalOpen(false)}
            currentUser={currentUser}
            onUpdate={updateUserProfile}
            initialRole={userRole}
            initialGroup={userGroup}
            initialDept={userDepartment}
        />
        
        <OllamaModal isOpen={isOllamaModalOpen} onClose={() => setIsOllamaModalOpen(false)} />

        {/* Inline Settings Modal */}
        {isSettingsOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                <div className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-xl shadow-2xl border border-gray-200 dark:border-neutral-800 p-6 animate-in fade-in zoom-in-95 duration-200">
                    <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white flex items-center gap-2">
                        <Settings size={20} /> System Configuration
                    </h2>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold mb-1 text-gray-700 dark:text-gray-300">Gemini API Key</label>
                            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} className="w-full p-2 border border-gray-300 dark:border-neutral-700 rounded dark:bg-neutral-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Paste API Key here..." />
                            <p className="text-xs text-gray-500 mt-1">Required for AI features.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-1 text-gray-700 dark:text-gray-300">Supabase URL</label>
                            <input type="text" value={supabaseUrl} onChange={e => setSupabaseUrl(e.target.value)} className="w-full p-2 border border-gray-300 dark:border-neutral-700 rounded dark:bg-neutral-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="https://xyz.supabase.co" />
                            <p className="text-xs text-gray-500 mt-1">Auto-configured from project config.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-1 text-gray-700 dark:text-gray-300">Supabase Service Key</label>
                            <input type="password" value={supabaseKey} onChange={e => setSupabaseKey(e.target.value)} className="w-full p-2 border border-gray-300 dark:border-neutral-700 rounded dark:bg-neutral-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Service Role Secret" />
                            <p className="text-xs text-gray-500 mt-1">Optional for Cloud Sync.</p>
                        </div>

                        {/* Production Mode Toggle */}
                        <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-700">
                            <label htmlFor="production-mode-toggle" className="flex flex-col text-sm font-bold text-gray-700 dark:text-gray-300">
                                Enable Production Mode
                                <span className="text-xs font-normal text-gray-500 dark:text-gray-400 mt-0.5">Disables Demo Login and shows 'PROD' badge.</span>
                            </label>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    value="" 
                                    id="production-mode-toggle" 
                                    className="sr-only peer" 
                                    checked={isProductionMode}
                                    onChange={toggleProductionMode}
                                />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                            </label>
                        </div>

                        <div className="flex justify-end gap-2 mt-6">
                            <button onClick={() => setIsSettingsOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded transition-colors">Cancel</button>
                            <button onClick={handleSaveSettings} className="px-4 py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700 shadow-md transition-colors">Save Config</button>
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default App;