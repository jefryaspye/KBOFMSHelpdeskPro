
export interface MainTicket {
  id: string;
  no: string;
  item: string;
  ticketNumber: string;
  createdBy: string;
  duration: string;
  assignee: string;
  status: string;
  priority: string;
  team: string;
  ticketAgeHours: string; // Added Ticket Age (Hours)
  escalation: string;
  remarks: string;
}

export interface CollabTicket {
  id: string;
  no: string;
  item: string;
  ticketNumber: string;
  createdBy: string;
  duration: string;
  collab: string;
  status: string;
  priority: string;
  team: string;
  ticketAgeHours: string; // Added Ticket Age (Hours)
  assignee: string;
  escalation: string;
  remarks: string;
}

export interface PendingTicket {
  id: string;
  createdOn: string;
  item: string;
  ticketNumber: string;
  createdBy: string;
  duration: string;
  assignee: string;
  status: string;
  priority: string;
  team: string;
  ticketAgeHours: string; // Added Ticket Age (Hours)
  escalation: string;
  remarks: string;
}

export interface TechTeamMetric {
  id: string;
  name: string;
  open: string;
  inProgress: string;
  onHold: string;
  scheduled: string;
  resolved: string;
  closed: string;
  totalTickets: string;
  totalWorkHours: string;
  avgResolutionTime: string;
}

export interface UpcomingProject {
  id: string;
  date: string;
  item: string;
  ticketNumber: string;
  duration: string;
  assignee: string;
  status: string;
  team: string;
  ticketAgeHours: string;
  escalation: string;
  deadline: string;
  dueDate: string;
  remarks: string;
}

export interface ReportData {
  date: string;
  mainTickets: MainTicket[];
  collabTickets: CollabTicket[];
  pendingTickets: PendingTicket[];
  techTeamMetrics: TechTeamMetric[];
  upcomingProjects: UpcomingProject[];
}

export type DashboardTimeframe = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

// --- New Compliance Types ---

export interface ComplianceMatrixItem {
  standard: string;
  clause: string;
  status: 'Pass' | 'Fail' | 'Warn';
  findings: string;
}

export interface ComplianceActionItem {
  id: string;
  category: 'Process' | 'Prevention' | 'Training';
  action: string;
  priority: 'High' | 'Medium' | 'Low';
  completed: boolean;
}

export interface ComplianceAuditResult {
  id: string;
  auditDate: string; // When the audit was run
  timeframe: string; // The period audited
  overallScore: number; // 0-100
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  summary: string;
  matrix: ComplianceMatrixItem[];
  hazards: string[];
  actions: ComplianceActionItem[];
}
