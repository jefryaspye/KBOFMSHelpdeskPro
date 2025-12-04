
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ReportData, ComplianceAuditResult, PmpTask } from '../types';
import { loadPersistedData, savePersistedData, mergeReportDatasets } from '../services/Data';
import { setSessionPassphrase, clearSessionPassphrase } from '../utils/security'; // Import new functions
import { PMP_SEED_DATA } from '../services/pmpSeedData';

interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  currentUser: string;
  login: (username: string, passphrase?: string) => void; // Updated to accept optional passphrase
  logout: () => void;
  isDemo: boolean;
  isHR: boolean; // Legacy: Use isReadOnly for C-Suite check
  
  // Role Management
  userRole: string;
  userGroup: string;
  userDepartment: string;
  updateUserProfile: (data: { name: string; role: string; group: string; department: string }) => void;

  // Data
  reports: Record<string, ReportData>;
  setReports: (reports: Record<string, ReportData>) => void; // Direct setter for bulk updates
  updateReport: (date: string, data: ReportData) => void; // Specific update
  importData: (data: Record<string, ReportData>) => void; // Merge import

  // PMP Data
  pmpTasks: PmpTask[];
  setPmpTasks: (tasks: PmpTask[]) => void;

  // Compliance History
  auditHistory: ComplianceAuditResult[];
  saveAudit: (audit: ComplianceAuditResult) => void;

  // Theme
  isDarkMode: boolean;
  toggleTheme: () => void;

  // Print Settings
  printOrientation: 'portrait' | 'landscape';
  setPrintOrientation: (orientation: 'portrait' | 'landscape') => void;

  // Production Mode
  isProductionMode: boolean;
  toggleProductionMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const AUTH_KEY = 'kbofms_auth_session';
const ROLE_KEY = 'kbofms_auth_role';
const GROUP_KEY = 'kbofms_auth_group';
const DEPT_KEY = 'kbofms_auth_dept';
const AUDIT_KEY = 'kbofms_audit_history';
const PMP_KEY = 'kbofms_pmp_tasks';
const THEME_KEY = 'kbofms_theme';
const PRODUCTION_MODE_KEY = 'kbofms_production_mode'; // New key for production mode

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- Auth State ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<string>('');
  
  // Default roles based on legacy login or storage
  const [userRole, setUserRole] = useState<string>('');
  const [userGroup, setUserGroup] = useState<string>('');
  const [userDepartment, setUserDepartment] = useState<string>('');

  // --- Production Mode State ---
  const [isProductionMode, setIsProductionMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(PRODUCTION_MODE_KEY);
    return saved === 'true'; // Default to false if not set
  });

  const toggleProductionMode = () => {
    setIsProductionMode(prev => {
      const newState = !prev;
      localStorage.setItem(PRODUCTION_MODE_KEY, String(newState));
      return newState;
    });
  };

  useEffect(() => {
    // Try to load from session storage first, then fall back to local storage (persistence)
    let session = sessionStorage.getItem(AUTH_KEY);
    let role = sessionStorage.getItem(ROLE_KEY);
    let group = sessionStorage.getItem(GROUP_KEY);
    let dept = sessionStorage.getItem(DEPT_KEY);

    if (!session) {
        session = localStorage.getItem(AUTH_KEY);
        role = localStorage.getItem(ROLE_KEY);
        group = localStorage.getItem(GROUP_KEY);
        dept = localStorage.getItem(DEPT_KEY);
    }

    if (session) {
      setIsAuthenticated(true);
      setCurrentUser(session);
      
      // Restore role/group if available, otherwise infer
      if (role && group) {
          setUserRole(role);
          setUserGroup(group);
          setUserDepartment(dept || 'IT Support');
      } else {
          // Fallback inference for legacy sessions
          if (session === 'System Administrator' || session.toLowerCase() === 'jefry@kbofm.com') {
              setUserRole('System Administrator');
              setUserGroup('Administrator Group');
          } else if (session === 'HR User') {
              setUserRole('Human Resources (HR)');
              setUserGroup('C-Suite Group');
          } else {
              setUserRole('Help Desk Technician');
              setUserGroup('User Group');
          }
      }
    }
  }, []);

  const login = (username: string, passphrase?: string) => { // Accept optional passphrase
    sessionStorage.setItem(AUTH_KEY, username);
    setCurrentUser(username);
    setIsAuthenticated(true);

    // Set Initial Roles based on login type
    let role = 'Help Desk Technician';
    let group = 'User Group';
    let dept = 'IT Support';

    if (username === 'System Administrator' || username.toLowerCase() === 'jefry@kbofm.com') {
        role = 'System Administrator';
        group = 'Administrator Group';
        dept = 'IT Support';
        if (passphrase) {
            setSessionPassphrase(passphrase); // Set passphrase for admin session
        }
    } else if (username === 'HR User') {
        role = 'Human Resources (HR)';
        group = 'C-Suite Group';
        dept = 'Human Resources';
    } else if (username === 'Demo User') {
        role = 'Viewer';
        group = 'C-Suite Group'; // Treat demo like read-only exec
    }

    setUserRole(role);
    setUserGroup(group);
    setUserDepartment(dept);
    
    sessionStorage.setItem(ROLE_KEY, role);
    sessionStorage.setItem(GROUP_KEY, group);
    sessionStorage.setItem(DEPT_KEY, dept);
  };

  const logout = () => {
    sessionStorage.clear(); // Clears session keys
    // Also clear persistence keys to ensure clean logout
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(GROUP_KEY);
    localStorage.removeItem(DEPT_KEY);
    clearSessionPassphrase(); // Clear encryption passphrase

    setIsAuthenticated(false);
    setCurrentUser('');
    setUserRole('');
    setUserGroup('');
  };

  const updateUserProfile = (data: { name: string; role: string; group: string; department: string }) => {
      setCurrentUser(data.name);
      setUserRole(data.role);
      setUserGroup(data.group);
      // Fix: Use the correct setter for userDepartment
      setUserDepartment(data.department);
      
      sessionStorage.setItem(AUTH_KEY, data.name);
      sessionStorage.setItem(ROLE_KEY, data.role);
      sessionStorage.setItem(GROUP_KEY, data.group);
      sessionStorage.setItem(DEPT_KEY, data.department);
      
      // Also update local storage to keep in sync with modal's persistence if used
      localStorage.setItem(AUTH_KEY, data.name);
      localStorage.setItem(ROLE_KEY, data.role);
      localStorage.setItem(GROUP_KEY, data.group);
      localStorage.setItem(DEPT_KEY, data.department);
  };

  const isDemo = currentUser === 'Demo User';
  const isHR = userGroup === 'C-Suite Group'; // Map legacy isHR prop to C-Suite group

  // --- Reports Data State ---
  // Initialize state using the Data service's persistent loader
  const [reports, setReportsState] = useState<Record<string, ReportData>>(() => {
    return loadPersistedData();
  });

  // Persist Reports via Data service whenever they change
  useEffect(() => {
    if (isDemo) return;
    savePersistedData(reports);
  }, [reports, isDemo]);

  const setReports = (data: Record<string, ReportData>) => {
      setReportsState(data);
  };

  const updateReport = (date: string, data: ReportData) => {
      if (isDemo) return;
      setReportsState(prev => ({ ...prev, [date]: data }));
  };

  const importData = (data: Record<string, ReportData>) => {
      setReportsState(prev => mergeReportDatasets(prev, data));
  };
  
  // --- PMP Data State ---
  const [pmpTasks, setPmpTasks] = useState<PmpTask[]>(() => {
    try {
        const saved = localStorage.getItem(PMP_KEY);
        return saved ? JSON.parse(saved) : PMP_SEED_DATA;
    } catch (e) {
        return PMP_SEED_DATA;
    }
  });
  
  useEffect(() => {
      if (isDemo) return;
      localStorage.setItem(PMP_KEY, JSON.stringify(pmpTasks));
  }, [pmpTasks, isDemo]);


  // --- Audit History State ---
  const [auditHistory, setAuditHistory] = useState<ComplianceAuditResult[]>(() => {
    try {
        const saved = localStorage.getItem(AUDIT_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
  });

  const saveAudit = (audit: ComplianceAuditResult) => {
      setAuditHistory(prev => {
          const idx = prev.findIndex(a => a.id === audit.id);
          let updated;
          if (idx >= 0) {
              updated = [...prev];
              updated[idx] = audit;
          } else {
              updated = [audit, ...prev];
          }
          localStorage.setItem(AUDIT_KEY, JSON.stringify(updated));
          return updated;
      });
  };

  // --- Theme State ---
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    localStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(prev => !prev);

  // --- Print State ---
  const [printOrientation, setPrintOrientation] = useState<'portrait' | 'landscape'>('landscape');

  return (
    <AppContext.Provider value={{
      isAuthenticated,
      currentUser,
      login,
      logout,
      isDemo,
      isHR,
      userRole,
      userGroup,
      userDepartment,
      updateUserProfile,
      reports,
      setReports,
      updateReport,
      importData,
      pmpTasks,
      setPmpTasks,
      auditHistory,
      saveAudit,
      isDarkMode,
      toggleTheme,
      printOrientation,
      setPrintOrientation,
      isProductionMode, // Expose production mode
      toggleProductionMode, // Expose toggle function
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
