
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ReportData, ComplianceAuditResult } from '../types';
import { getMockReports } from '../services/mockData';
import { mergeReportDatasets } from '../services/Data';

interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  currentUser: string;
  login: (username: string) => void;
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

  // Compliance History
  auditHistory: ComplianceAuditResult[];
  saveAudit: (audit: ComplianceAuditResult) => void;

  // Theme
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'helpdesk_reports_data';
const AUTH_KEY = 'kbofms_auth_session';
const ROLE_KEY = 'kbofms_auth_role';
const GROUP_KEY = 'kbofms_auth_group';
const DEPT_KEY = 'kbofms_auth_dept';
const AUDIT_KEY = 'kbofms_audit_history';
const THEME_KEY = 'kbofms_theme';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- Auth State ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<string>('');
  
  // Default roles based on legacy login or storage
  const [userRole, setUserRole] = useState<string>('');
  const [userGroup, setUserGroup] = useState<string>('');
  const [userDepartment, setUserDepartment] = useState<string>('');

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

  const login = (username: string) => {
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

    setIsAuthenticated(false);
    setCurrentUser('');
    setUserRole('');
    setUserGroup('');
  };

  const updateUserProfile = (data: { name: string; role: string; group: string; department: string }) => {
      setCurrentUser(data.name);
      setUserRole(data.role);
      setUserGroup(data.group);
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
  const [reports, setReportsState] = useState<Record<string, ReportData>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to load from localStorage:", e);
    }
    return getMockReports();
  });

  // Persist Reports
  useEffect(() => {
    if (isDemo) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch (e) {
      console.error("Failed to save to localStorage:", e);
    }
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
      auditHistory,
      saveAudit,
      isDarkMode,
      toggleTheme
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
