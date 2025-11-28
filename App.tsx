
import React, { useState, useEffect } from 'react';
import { useAppContext } from './context/AppContext';
import LoginScreen from './components/LoginScreen';
import DashboardView from './components/DashboardView';
import ServiceDeskView from './components/ServiceDeskView';
import ComplianceView from './components/ComplianceView';
import EmployeeKPIView from './components/EmployeeKPIView';
import InsightsView from './components/InsightsView';
import DatabaseView from './components/DatabaseView';
import AIAnalysisView from './components/AIAnalysisView';
import UserProfileModal from './components/UserProfileModal';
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
  LogOut 
} from 'lucide-react';
import { encryptData } from './utils/security';

const App: React.FC = () => {
  const { 
    isAuthenticated, 
    login, 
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
    toggleTheme 
  } = useAppContext();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Settings State
  const [apiKey, setApiKey] = useState('');
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');

  const isAdmin = userGroup === 'Administrator Group';

  // Apply Theme
  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDarkMode]);

  const handleSaveSettings = async () => {
      if (apiKey) localStorage.setItem('gemini_api_key', await encryptData(apiKey));
      if (supabaseUrl) localStorage.setItem('supabase_url', supabaseUrl);
      if (supabaseKey) localStorage.setItem('supabase_key', await encryptData(supabaseKey));
      setIsSettingsOpen(false);
      alert("Settings Saved. Please refresh if API Key changed.");
  };

  if (!isAuthenticated) {
    return (
        <LoginScreen 
            onLoginSuccess={login} 
            isDarkMode={isDarkMode} 
            toggleTheme={toggleTheme} 
        />
    );
  }

  const renderContent = () => {
      switch(activeTab) {
          case 'dashboard': return <DashboardView reports={reports} />;
          case 'servicedesk': return <ServiceDeskView reports={reports} currentDate={new Date().toISOString().split('T')[0]} onUpdateReport={updateReport} />;
          case 'compliance': return <ComplianceView reports={reports} history={auditHistory} onSaveHistory={saveAudit} />;
          case 'employees': return <EmployeeKPIView reports={reports} />;
          case 'insights': return <InsightsView reports={reports} />;
          case 'database': return <DatabaseView reports={reports} onImport={importData} onUpdateReports={setReports} />;
          case 'ai': return <AIAnalysisView reports={reports} />;
          default: return <DashboardView reports={reports} />;
      }
  };

  const NavItem = ({ id, label, icon: Icon }: any) => (
      <button 
        onClick={() => { setActiveTab(id); if (window.innerWidth < 1024) setIsSidebarOpen(false); }}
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
        
        {/* Sidebar */}
        <div className={`fixed inset-y-0 left-0 z-30 w-64 bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 transform transition-transform duration-300 lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-neutral-800">
                <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white">
                    <ShieldCheck className="text-blue-600" /> Helpdesk Pro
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
                
                <div className="px-4 mb-2 mt-4 text-xs font-bold text-gray-400 uppercase tracking-wider">System</div>
                <NavItem id="ai" label="AI Assistant" icon={Bot} />
                <NavItem id="database" label="Database Studio" icon={Database} />
            </div>
        </div>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
            <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setIsSidebarOpen(false)}></div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* Header */}
            <header className="h-16 bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 flex items-center justify-between px-4 lg:px-6 z-10 shrink-0">
                <div className="flex items-center gap-3">
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-lg lg:hidden">
                        <Menu size={20} className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <h2 className="text-lg font-bold text-gray-700 dark:text-gray-200 hidden sm:block">
                        {activeTab.charAt(0).toUpperCase() + activeTab.slice(1).replace(/([A-Z])/g, ' $1').trim()}
                    </h2>
                </div>

                <div className="flex items-center gap-3">
                   <button onClick={toggleTheme} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-yellow-300" title="Toggle Dark Mode">
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                  </button>

                  <button onClick={() => setIsProfileModalOpen(true)} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-white" title="User Profile">
                    <UserCircle size={20} />
                  </button>

                  {isAdmin && (
                    <button onClick={() => setIsSettingsOpen(true)} className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 transition-colors border border-slate-600 text-white" title="AI & Cloud Settings">
                      <Settings size={20} />
                    </button>
                  )}

                   <button onClick={logout} className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-colors border border-red-600/30 hover:border-red-500" title="Sign Out">
                    <LogOut size={16} /> <span className="hidden md:inline">Logout</span>
                   </button>
                </div>
            </header>

            <main className="flex-1 overflow-auto bg-gray-50 dark:bg-black/50 relative">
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
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-1 text-gray-700 dark:text-gray-300">Supabase Service Key</label>
                            <input type="password" value={supabaseKey} onChange={e => setSupabaseKey(e.target.value)} className="w-full p-2 border border-gray-300 dark:border-neutral-700 rounded dark:bg-neutral-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Service Role Secret" />
                            <p className="text-xs text-gray-500 mt-1">Optional for Cloud Sync.</p>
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
