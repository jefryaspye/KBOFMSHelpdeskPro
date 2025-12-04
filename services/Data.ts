
import * as XLSX from 'xlsx';
import { ReportData } from '../types';
import { SEED_DATA } from './seedData';

export const DATA_VERSION = '1.0.0';
const STORAGE_KEY = 'helpdesk_reports_data';

const generateId = () => Math.random().toString(36).substring(2, 9);

// --- Persistence Layer ---

export const savePersistedData = (data: Record<string, ReportData>) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error("Failed to save data to persistent storage:", e);
    }
};

export const loadPersistedData = (): Record<string, ReportData> => {
    let data: Record<string, ReportData> = {};
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            data = JSON.parse(saved);
        } else {
            // Fallback to Seed Data if storage is clean
            data = { ...SEED_DATA };
        }

        // --- Data Migration / Cleanup Rules ---
        // Ensure strictly requested dates are removed on load
        const datesToRemove = ['2025-11-24', '2025-11-25', '2025-11-26'];
        let hasChanges = false;
        datesToRemove.forEach(date => {
            if (data[date]) {
                delete data[date];
                hasChanges = true;
            }
        });

        // Auto-save cleaned data back to storage
        if (hasChanges) {
            savePersistedData(data);
        }

    } catch (e) {
        console.error("Failed to load persistent data:", e);
        data = { ...SEED_DATA };
    }
    return data;
};

// Legacy accessor - now redirects to persistent storage
export const getMockReports = () => loadPersistedData();

// --- Export / Import Utilities ---

export const getSampleCSV = () => {
    const header = "Ticket IDs Sequence,Priority,Subject,Assigned to,Customer,Activities,SLA Deadline,Kanban State,Stage,Duration,Created By,Ticket Age Hours";
    const row1 = "1001,Medium,Printer Issue,Jefry,Helpdesk,Replaced toner,10/10/2025 14:00,In progress,Closed,30 Minutes,System,0.5";
    const row2 = "1002,High,Server Down,Ariff Nordin,IT,Check logs,10/10/2025 15:00,New,Open,2 Hours,Admin,2";
    const row3 = "1003,Medium,Hardware Check,Syawal,Facilities,Check stock,10/10/2025 16:00,On Hold,Open,1 Hour,Admin,1.5";
    return `${header}\n${row1}\n${row2}\n${row3}`;
};

export const parseExcelDate = (dateVal: any): string | null => {
    if (!dateVal) return null;
    let date: Date | null = null;

    if (dateVal instanceof Date) {
      date = dateVal;
    } else if (typeof dateVal === 'number') {
      // Excel serial date (days since 1900-01-01)
      // Subtract 25569 to adjust for Unix epoch (1970-01-01)
      date = new Date(Math.round((dateVal - 25569) * 86400 * 1000));
    } else if (typeof dateVal === 'string') {
      const d = new Date(dateVal);
      if (!isNaN(d.getTime())) date = d;
    }

    if (date && !isNaN(date.getTime())) {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD
    }
    return null;
};

export const readExcelFile = (data: ArrayBuffer) => {
    try {
        const workbook = XLSX.read(data, { type: 'array' });
        
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            throw new Error("Workbook is empty (no sheets found)");
        }

        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        if (!worksheet) {
             throw new Error("Worksheet content is missing");
        }

        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        const headers = jsonData.length > 0 ? Object.keys(jsonData[0] as object) : [];
        return { headers, rawData: jsonData };
    } catch (e: any) {
        console.error("Read Excel Error:", e);
        // Return safe empty data instead of crashing if possible, or rethrow for UI handling
        throw new Error(e.message || "Failed to read Excel file");
    }
};

export const guessColumnMapping = (header: string): string | null => {
    const h = header.toLowerCase().trim();
    
    // Ordered by priority to prevent incorrect matches
    if (h.includes('date') || h.includes('deadline') || h.includes('created on')) return 'date';
    if (h.includes('subject') || h.includes('item') || h.includes('issue')) return 'item';
    if (h.includes('ticket') || h.includes('sequence') || h.includes('id')) return 'ticketNumber';
    if (h.includes('assign') || h.includes('tech')) return 'assignee';
    if (h.includes('status') || h.includes('stage') || h.includes('kanban')) return 'status';
    if (h.includes('priority')) return 'priority';
    if (h.includes('team') || h.includes('category') || h.includes('customer')) return 'team';
    if (h.includes('remark') || h.includes('activit') || h.includes('description') || h.includes('resolution')) return 'remarks';
    if (h.includes('created by')) return 'createdBy';
    if (h.includes('duration') || h.includes('time spent')) return 'duration';
    if (h.includes('age') || h.includes('open time')) return 'ticketAgeHours';
    if (h.includes('escalation')) return 'escalation';
    if (h.includes('vendor') || h.includes('collab')) return 'collab';
    
    return null;
};

export const mapExcelDataToReports = (rawData: any[], mapping: Record<string, string>) => {
    const reports: Record<string, ReportData> = {};
    const warnings: string[] = [];
    const duplicateIds = new Set<string>();

    rawData.forEach((row, index) => {
        // Essential: Date
        const dateKey = mapping['date'];
        if (!dateKey || !row[dateKey]) return;

        const dateStr = parseExcelDate(row[dateKey]);
        if (!dateStr) {
            return; // Skip invalid date rows
        }

        const displayDate = dateStr.split('-').reverse().join('/'); // YYYY-MM-DD -> DD/MM/YYYY

        if (!reports[dateStr]) {
            reports[dateStr] = {
                date: displayDate,
                mainTickets: [],
                collabTickets: [],
                pendingTickets: [],
                techTeamMetrics: [],
                upcomingProjects: []
            };
        }

        // Map fields
        const item: any = {
            id: generateId(),
            no: '',
            item: mapping['item'] ? String(row[mapping['item']] || '') : '',
            ticketNumber: mapping['ticketNumber'] ? String(row[mapping['ticketNumber']] || '') : '',
            createdBy: mapping['createdBy'] ? String(row[mapping['createdBy']] || '') : 'Import',
            duration: mapping['duration'] ? String(row[mapping['duration']] || '') : '',
            assignee: mapping['assignee'] ? String(row[mapping['assignee']] || '') : 'Unassigned',
            status: mapping['status'] ? String(row[mapping['status']] || '') : 'Open',
            priority: mapping['priority'] ? String(row[mapping['priority']] || '') : 'Medium',
            team: mapping['team'] ? String(row[mapping['team']] || '') : 'Helpdesk',
            ticketAgeHours: mapping['ticketAgeHours'] ? String(row[mapping['ticketAgeHours']] || '') : '',
            escalation: mapping['escalation'] ? String(row[mapping['escalation']] || '') : 'No',
            remarks: mapping['remarks'] ? String(row[mapping['remarks']] || '') : '',
        };

        // Determine Type
        const typeKey = mapping['type'];
        let type = 'Main';
        if (typeKey && row[typeKey]) type = String(row[typeKey]);
        
        // Auto-categorize based on Assignee count (Collab detection)
        // If assignee contains ',' or '&', we treat it as collaborative
        const assignee = item.assignee || '';
        const isMultiAssignee = assignee.includes(',') || assignee.includes('&');

        // Auto-categorize if no explicit type column found
        if (!typeKey) {
            const s = item.status.toLowerCase();
            if (s.includes('pending') || s.includes('hold')) type = 'Pending';
            else if (s.includes('project')) type = 'Project';
            else if (isMultiAssignee) type = 'Collab';
            else type = 'Main';
        }

        if (type.toLowerCase().includes('pending')) {
            reports[dateStr].pendingTickets.push({ ...item, createdOn: displayDate });
        } else if (type.toLowerCase().includes('collab')) {
            reports[dateStr].collabTickets.push({ ...item, collab: 'Joint Effort' });
        } else if (type.toLowerCase().includes('project')) {
            reports[dateStr].upcomingProjects.push({ ...item, date: displayDate, deadline: '', dueDate: '' });
        } else {
            // Main Ticket
            item.no = (reports[dateStr].mainTickets.length + 1).toString();
            reports[dateStr].mainTickets.push(item);
        }
    });

    return { reports, warnings, duplicateIds };
};

export const generateSqlScript = (reports: Record<string, ReportData>): string => {
    let script = `-- Generated SQL Dump\n-- Date: ${new Date().toISOString()}\n\n`;
    
    script += `CREATE TABLE IF NOT EXISTS daily_reports (report_date DATE PRIMARY KEY);\n`;
    
    script += `CREATE TABLE IF NOT EXISTS main_tickets (
        id TEXT PRIMARY KEY, 
        report_date DATE, 
        ticket_number TEXT, 
        item TEXT, 
        status TEXT, 
        assignee TEXT, 
        priority TEXT, 
        team TEXT,
        created_by TEXT,
        duration TEXT,
        ticket_age_hours TEXT,
        escalation TEXT,
        remarks TEXT
    );\n`; 

    script += `CREATE TABLE IF NOT EXISTS pending_tickets (
        id TEXT PRIMARY KEY, 
        report_date DATE, 
        created_on DATE,
        ticket_number TEXT, 
        item TEXT, 
        status TEXT, 
        assignee TEXT, 
        priority TEXT, 
        team TEXT,
        created_by TEXT,
        duration TEXT,
        ticket_age_hours TEXT,
        escalation TEXT,
        remarks TEXT
    );\n`;

    script += `CREATE TABLE IF NOT EXISTS collab_tickets (
        id TEXT PRIMARY KEY, 
        report_date DATE, 
        ticket_number TEXT, 
        item TEXT, 
        status TEXT, 
        assignee TEXT, 
        priority TEXT, 
        team TEXT,
        created_by TEXT,
        duration TEXT,
        ticket_age_hours TEXT,
        escalation TEXT,
        remarks TEXT,
        collab_partner TEXT
    );\n`;

    script += `CREATE TABLE IF NOT EXISTS upcoming_projects (
        id TEXT PRIMARY KEY, 
        report_date DATE, 
        project_date DATE,
        ticket_number TEXT, 
        item TEXT, 
        status TEXT, 
        assignee TEXT, 
        team TEXT, 
        duration TEXT, 
        ticket_age_hours TEXT, 
        escalation TEXT, 
        deadline TEXT, 
        due_date TEXT, 
        remarks TEXT
    );\n`;

    script += `CREATE TABLE IF NOT EXISTS tech_metrics (
        id TEXT PRIMARY KEY,
        report_date DATE,
        technician_name TEXT,
        open_count TEXT,
        in_progress_count TEXT,
        on_hold_count TEXT,
        scheduled_count TEXT,
        resolved_count TEXT,
        closed_count TEXT,
        total_tickets TEXT,
        total_work_hours TEXT,
        avg_resolution_time TEXT
    );\n`;

    script += `\n`;

    Object.keys(reports).forEach(date => {
        script += `INSERT INTO daily_reports (report_date) VALUES ('${date}') ON CONFLICT (report_date) DO NOTHING;\n`;
        const r = reports[date];
        
        const safeString = (str: string) => (str || '').replace(/'/g, "''");

        r.mainTickets.forEach(t => {
            script += `INSERT INTO main_tickets (id, report_date, ticket_number, item, status, assignee, priority, team, created_by, duration, ticket_age_hours, escalation, remarks) VALUES ('${t.id}', '${date}', '${safeString(t.ticketNumber)}', '${safeString(t.item)}', '${safeString(t.status)}', '${safeString(t.assignee)}', '${safeString(t.priority)}', '${safeString(t.team)}', '${safeString(t.createdBy)}', '${safeString(t.duration)}', '${safeString(t.ticketAgeHours)}', '${safeString(t.escalation)}', '${safeString(t.remarks)}');\n`;
        });

        r.pendingTickets.forEach(t => {
            script += `INSERT INTO pending_tickets (id, report_date, created_on, ticket_number, item, status, assignee, priority, team, created_by, duration, ticket_age_hours, escalation, remarks) VALUES ('${t.id}', '${date}', '${safeString(t.createdOn)}', '${safeString(t.ticketNumber)}', '${safeString(t.item)}', '${safeString(t.status)}', '${safeString(t.assignee)}', '${safeString(t.priority)}', '${safeString(t.team)}', '${safeString(t.createdBy)}', '${safeString(t.duration)}', '${safeString(t.ticketAgeHours)}', '${safeString(t.escalation)}', '${safeString(t.remarks)}');\n`;
        });

        r.collabTickets.forEach(t => {
            script += `INSERT INTO collab_tickets (id, report_date, ticket_number, item, status, assignee, priority, team, created_by, duration, ticket_age_hours, escalation, remarks, collab_partner) VALUES ('${t.id}', '${date}', '${safeString(t.ticketNumber)}', '${safeString(t.item)}', '${safeString(t.status)}', '${safeString(t.assignee)}', '${safeString(t.priority)}', '${safeString(t.team)}', '${safeString(t.createdBy)}', '${safeString(t.duration)}', '${safeString(t.ticketAgeHours)}', '${safeString(t.escalation)}', '${safeString(t.remarks)}', '${safeString(t.collab)}');\n`;
        });

        r.upcomingProjects.forEach(t => {
            script += `INSERT INTO upcoming_projects (id, report_date, project_date, ticket_number, item, status, assignee, team, duration, ticket_age_hours, escalation, deadline, due_date, remarks) VALUES ('${t.id}', '${date}', '${safeString(t.date)}', '${safeString(t.ticketNumber)}', '${safeString(t.item)}', '${safeString(t.status)}', '${safeString(t.assignee)}', '${safeString(t.team)}', '${safeString(t.duration)}', '${safeString(t.ticketAgeHours)}', '${safeString(t.escalation)}', '${safeString(t.deadline)}', '${safeString(t.dueDate)}', '${safeString(t.remarks)}');\n`;
        });

        r.techTeamMetrics.forEach(t => {
             script += `INSERT INTO tech_metrics (id, report_date, technician_name, open_count, in_progress_count, on_hold_count, scheduled_count, resolved_count, closed_count, total_tickets, total_work_hours, avg_resolution_time) VALUES ('${t.id}', '${date}', '${safeString(t.name)}', '${safeString(t.open)}', '${safeString(t.inProgress)}', '${safeString(t.onHold)}', '${safeString(t.scheduled)}', '${safeString(t.resolved)}', '${safeString(t.closed)}', '${safeString(t.totalTickets)}', '${safeString(t.totalWorkHours)}', '${safeString(t.avgResolutionTime)}');\n`;
        });
    });
    
    return script;
};

export const generateJsonBackup = (reports: Record<string, ReportData>) => {
    const jsonStr = JSON.stringify(reports, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helpdesk_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

export const generateCSV = (data: any[], filename: string) => {
    if (data.length === 0) return;
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(fieldName => {
            let val = row[fieldName] === null || row[fieldName] === undefined ? '' : String(row[fieldName]);
            val = val.replace(/"/g, '""');
            if (val.search(/("|,|\n)/g) >= 0) val = `"${val}"`;
            return val;
        }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const mergeReportDatasets = (existing: Record<string, ReportData>, incoming: Record<string, ReportData>) => {
    const merged = { ...existing };
    Object.keys(incoming).forEach(date => {
        if (!merged[date]) {
            merged[date] = incoming[date];
        } else {
            // Smart Merge: Concat lists
            merged[date] = {
                ...merged[date],
                mainTickets: [...merged[date].mainTickets, ...incoming[date].mainTickets],
                collabTickets: [...merged[date].collabTickets, ...incoming[date].collabTickets],
                pendingTickets: [...merged[date].pendingTickets, ...incoming[date].pendingTickets],
                upcomingProjects: [...merged[date].upcomingProjects, ...incoming[date].upcomingProjects],
            };
        }
    });
    return merged;
};

export const generateExcelReport = (report: ReportData) => {
    const wb = XLSX.utils.book_new();
    let hasSheets = false;
    
    if (report.mainTickets.length > 0) {
        const ws = XLSX.utils.json_to_sheet(report.mainTickets);
        XLSX.utils.book_append_sheet(wb, ws, "Main Tickets");
        hasSheets = true;
    }
    if (report.collabTickets.length > 0) {
        const ws = XLSX.utils.json_to_sheet(report.collabTickets);
        XLSX.utils.book_append_sheet(wb, ws, "Collab Tickets");
        hasSheets = true;
    }
    if (report.pendingTickets.length > 0) {
        const ws = XLSX.utils.json_to_sheet(report.pendingTickets);
        XLSX.utils.book_append_sheet(wb, ws, "Pending Tickets");
        hasSheets = true;
    }
    if (report.techTeamMetrics.length > 0) {
        const ws = XLSX.utils.json_to_sheet(report.techTeamMetrics);
        XLSX.utils.book_append_sheet(wb, ws, "Metrics");
        hasSheets = true;
    }
    if (report.upcomingProjects.length > 0) {
        const ws = XLSX.utils.json_to_sheet(report.upcomingProjects);
        XLSX.utils.book_append_sheet(wb, ws, "Projects");
        hasSheets = true;
    }

    if (!hasSheets) {
        // Safe-guard against "Workbook is empty" error by adding a placeholder sheet
        const ws = XLSX.utils.json_to_sheet([{ "Status": "No data available for this report." }]);
        XLSX.utils.book_append_sheet(wb, ws, "Report");
    }

    XLSX.writeFile(wb, `Daily_Report_${report.date.replace(/\//g, '-')}.xlsx`);
};
