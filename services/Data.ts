import * as XLSX from 'xlsx';
import { ReportData, MainTicket, CollabTicket, PendingTicket, UpcomingProject, TechTeamMetric } from '../types';
import { SEED_DATA } from './seedData';

export const DATA_VERSION = '1.0.0';

const BATCH_SIZE = 100;

const generateId = () => Math.random().toString(36).substring(2, 9);

const toDisplayDate = (isoDate: string) => {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return isoDate;
};

// Helper to convert JS Date, Excel serial, or String to YYYY-MM-DD
const parseExcelDate = (dateVal: any): string | null => {
    if (!dateVal) return null;
    let date: Date | null = null;

    if (dateVal instanceof Date) {
      date = dateVal;
    } else if (typeof dateVal === 'number') {
      // Excel serial date (approximate)
      date = new Date((dateVal - (25567 + 2)) * 86400 * 1000);
    } else if (typeof dateVal === 'string') {
        const trimmed = dateVal.trim();
        
        // 1. Handle DD/MM/YYYY HH:MM:SS
        const dmyTimeMatch = trimmed.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
        
        // 2. Handle DD-Mon-YYYY
        const dMonYMatch = trimmed.match(/^(\d{1,2})[\s-]([a-zA-Z]{3})[\s-](\d{4})/);

        // 3. Handle YYYY-MM-DD
        const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

        if (dmyTimeMatch) {
            const [_, d, m, y] = dmyTimeMatch;
            date = new Date(`${y}-${m}-${d}`);
        } else if (dMonYMatch) {
            date = new Date(dateVal);
        } else if (isoMatch) {
             const [_, y, m, d] = isoMatch;
             date = new Date(`${y}-${m}-${d}`);
        } else {
            const d = new Date(dateVal);
            if (!isNaN(d.getTime())) date = d;
        }
    }

    if (!date || isNaN(date.getTime())) return null;
    try {
      return date.toISOString().split('T')[0];
    } catch (e) {
      return null;
    }
};

export const readExcelFile = (data: ArrayBuffer) => {
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  
  if (jsonData.length === 0) return { headers: [], rawData: [] };

  const headers = jsonData[0] as string[];
  const rawData = XLSX.utils.sheet_to_json(worksheet);
  
  return { headers, rawData };
};

export const guessColumnMapping = (header: string): string | null => {
    const h = header.toLowerCase();
    if (h.includes('date') || h.includes('deadline')) return 'date';
    if (h.includes('item') || h.includes('subject') || h.includes('description')) return 'item';
    if (h.includes('ticket') || h.includes('ref') || h.includes('no')) return 'ticketNumber';
    if (h.includes('status') || h.includes('kanban') || h.includes('stage')) return 'status';
    if (h.includes('priority')) return 'priority';
    if (h.includes('assign') || h.includes('tech')) return 'assignee';
    if (h.includes('creat')) return 'createdBy';
    if (h.includes('duration') || h.includes('time')) return 'duration';
    if (h.includes('team') || h.includes('customer')) return 'team';
    if (h.includes('remark') || h.includes('note') || h.includes('activity')) return 'remarks';
    if (h.includes('age')) return 'ticketAgeHours';
    if (h.includes('escalat')) return 'escalation';
    if (h.includes('collab')) return 'collab';
    if (h.includes('type')) return 'type';
    return null;
};

export const calculateDailyTechMetrics = (report: ReportData): TechTeamMetric[] => {
    const techMap: Record<string, { 
        open: number, 
        inProgress: number, 
        onHold: number, 
        scheduled: number, 
        resolved: number, 
        closed: number,
        totalWorkMinutes: number,
        totalResolutionMinutes: number,
        resolutionCount: number
    }> = {};

    const allTickets = [...report.mainTickets, ...report.collabTickets, ...report.pendingTickets, ...report.upcomingProjects];

    allTickets.forEach((t: any) => {
        let name = t.assignee ? t.assignee.trim() : 'Unassigned';
        if (name.includes(',')) {
            const parts = name.split(',').map((s: string) => s.trim());
            name = parts[parts.length - 1]; 
        }
        name = name.replace(/['"]/g, '');
        
        if (!name || name.toLowerCase() === 'unassigned' || name === '-') return;

        if (!techMap[name]) {
            techMap[name] = { 
                open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0, 
                totalWorkMinutes: 0, totalResolutionMinutes: 0, resolutionCount: 0 
            };
        }

        const status = t.status ? t.status.toLowerCase() : '';

        if (status.includes('closed') || status.includes('done')) techMap[name].closed++;
        else if (status.includes('resolved')) techMap[name].resolved++;
        else if (status.includes('progress') || status.includes('ongoing')) techMap[name].inProgress++;
        else if (status.includes('hold') || status.includes('pending')) techMap[name].onHold++;
        else if (status.includes('scheduled')) techMap[name].scheduled++;
        else techMap[name].open++;

        const durationStr = t.duration ? t.duration.toLowerCase() : '';
        let mins = 0;
        if (durationStr.includes('minute')) {
            mins = parseInt(durationStr.replace(/[^0-9]/g, '')) || 0;
        } else if (durationStr.includes('hour')) {
            mins = (parseInt(durationStr.replace(/[^0-9]/g, '')) || 0) * 60;
        }
        
        techMap[name].totalWorkMinutes += mins;

        if ((status.includes('closed') || status.includes('resolved') || status.includes('done')) && mins > 0) {
            techMap[name].totalResolutionMinutes += mins;
            techMap[name].resolutionCount++;
        }
    });

    return Object.keys(techMap).sort().map(name => {
        const d = techMap[name];
        const total = d.open + d.inProgress + d.onHold + d.scheduled + d.resolved + d.closed;
        
        let workStr = '-';
        if (d.totalWorkMinutes > 0) {
            const h = Math.floor(d.totalWorkMinutes / 60);
            const m = d.totalWorkMinutes % 60;
            workStr = m > 0 ? `${h}h ${m}m` : `${h} Hours`;
        }

        let avgResStr = '-';
        if (d.resolutionCount > 0) {
            const avgMins = Math.round(d.totalResolutionMinutes / d.resolutionCount);
            const h = Math.floor(avgMins / 60);
            const m = avgMins % 60;
            if (h > 0) avgResStr = `${h}h ${m}m`;
            else avgResStr = `${m}m`;
        }

        return {
            id: generateId(),
            name: name,
            open: d.open > 0 ? d.open.toString() : '-',
            inProgress: d.inProgress > 0 ? d.inProgress.toString() : '-',
            onHold: d.onHold > 0 ? d.onHold.toString() : '-',
            scheduled: d.scheduled > 0 ? d.scheduled.toString() : '-',
            resolved: d.resolved > 0 ? d.resolved.toString() : '-',
            closed: d.closed > 0 ? d.closed.toString() : '-',
            totalTickets: total.toString(),
            totalWorkHours: workStr,
            avgResolutionTime: avgResStr
        };
    });
};

export const mapExcelDataToReports = (data: any[], mapping: Record<string, string>): { reports: Record<string, ReportData>, warnings: string[], duplicateIds: Set<string> } => {
    const reports: Record<string, ReportData> = {};
    const warnings: string[] = [];
    const duplicateIds = new Set<string>();

    data.forEach((row, index) => {
        const dateRaw = row[mapping['date']];
        const date = parseExcelDate(dateRaw);
        
        if (!date) {
            warnings.push(`Row ${index + 2}: Invalid or missing date.`);
            return;
        }

        if (!reports[date]) {
            reports[date] = {
                date: toDisplayDate(date),
                mainTickets: [],
                collabTickets: [],
                pendingTickets: [],
                techTeamMetrics: [],
                upcomingProjects: []
            };
        }

        const item = {
            id: generateId(),
            item: String(row[mapping['item']] || ''),
            ticketNumber: String(row[mapping['ticketNumber']] || ''),
            createdBy: String(row[mapping['createdBy']] || ''),
            duration: String(row[mapping['duration']] || ''),
            assignee: String(row[mapping['assignee']] || ''),
            status: String(row[mapping['status']] || ''),
            priority: String(row[mapping['priority']] || ''),
            team: String(row[mapping['team']] || ''),
            ticketAgeHours: String(row[mapping['ticketAgeHours']] || ''),
            escalation: String(row[mapping['escalation']] || ''),
            remarks: String(row[mapping['remarks']] || ''),
            collab: String(row[mapping['collab']] || ''),
            deadline: String(row[mapping['deadline']] || ''),
            dueDate: String(row[mapping['dueDate']] || '')
        };

        const type = String(row[mapping['type']] || '').toLowerCase();

        if (type.includes('collab')) {
            reports[date].collabTickets.push({ ...item, no: String(reports[date].collabTickets.length + 1) } as CollabTicket);
        } else if (type.includes('pending')) {
            reports[date].pendingTickets.push({ ...item, createdOn: toDisplayDate(date) } as PendingTicket);
        } else if (type.includes('project')) {
            reports[date].upcomingProjects.push({ ...item, date: toDisplayDate(date) } as UpcomingProject);
        } else {
            reports[date].mainTickets.push({ ...item, no: String(reports[date].mainTickets.length + 1) } as MainTicket);
        }
    });

    Object.values(reports).forEach(r => {
        r.techTeamMetrics = calculateDailyTechMetrics(r);
    });

    return { reports, warnings, duplicateIds };
};

export const generateSqlScript = (reports: Record<string, ReportData>): string => {
    let script = `-- Helpdesk Pro Database Dump\n-- Generated: ${new Date().toISOString()}\n\n`;
    
    script += `
CREATE TABLE IF NOT EXISTS daily_reports (
    report_date DATE PRIMARY KEY
);\n
CREATE TABLE IF NOT EXISTS main_tickets (
    id TEXT PRIMARY KEY,
    report_date DATE REFERENCES daily_reports(report_date),
    item TEXT,
    ticket_number TEXT,
    created_by TEXT,
    duration TEXT,
    assignee TEXT,
    status TEXT,
    priority TEXT,
    team TEXT,
    ticket_age_hours TEXT,
    escalation TEXT,
    remarks TEXT
);\n
\n`;

    Object.keys(reports).forEach(date => {
        script += `INSERT INTO daily_reports (report_date) VALUES ('${date}') ON CONFLICT DO NOTHING;\n`;
        const r = reports[date];
        r.mainTickets.forEach(t => {
            script += `INSERT INTO main_tickets (id, report_date, item, ticket_number, status) VALUES ('${t.id}', '${date}', '${t.item.replace(/'/g, "''")}', '${t.ticketNumber}', '${t.status}');\n`;
        });
    });

    return script;
};

export const generateJsonBackup = (reports: Record<string, ReportData>) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reports));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "helpdesk_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
};

export const generateCSV = (data: any[], filename: string) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};

export const generateExcelReport = (report: ReportData) => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.mainTickets), "Main Tickets");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.collabTickets), "Collab Tickets");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.pendingTickets), "Pending Tickets");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.techTeamMetrics), "Metrics");
    XLSX.writeFile(wb, `Helpdesk_Report_${report.date.replace(/\//g, '-')}.xlsx`);
};

export const getSampleCSV = () => {
    return "Date,Item,Ticket Number,Status,Assignee\n2025-01-01,Printer Issue,INC-1001,Open,Jefry";
};

export const mergeReportDatasets = (existingData: Record<string, ReportData>, newData: Record<string, ReportData>): Record<string, ReportData> => {
    const merged = { ...existingData };
    Object.keys(newData).forEach(isoDate => {
        merged[isoDate] = newData[isoDate];
    });
    return merged;
};

export const getMockReports = (): Record<string, ReportData> => {
    return SEED_DATA;
};
