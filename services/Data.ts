
import * as XLSX from 'xlsx';
import { ReportData, MainTicket, CollabTicket, PendingTicket, UpcomingProject, TechTeamMetric } from '../types';

export const DATA_VERSION = '1.0.0';

const BATCH_SIZE = 100;

const generateId = () => Math.random().toString(36).substring(2, 9);

// --- Helpers ---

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
        
        // 1. Handle DD/MM/YYYY HH:MM:SS (e.g. "10/01/2024 18:55:03")
        // Matches 10/01/2024 or 10-01-2024
        const dmyTimeMatch = trimmed.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
        
        // 2. Handle DD-Mon-YYYY (e.g. 09-Jan-2025)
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
            // Fallback
            const d = new Date(dateVal);
            if (!isNaN(d.getTime())) date = d;
        }
    }

    if (!date || isNaN(date.getTime())) return null;
    
    // Format to YYYY-MM-DD
    try {
      return date.toISOString().split('T')[0];
    } catch (e) {
      return null;
    }
};

// --- Aggregation Logic for Tech Team Metrics ---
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

    // Combine all tickets
    const allTickets = [...report.mainTickets, ...report.collabTickets, ...report.pendingTickets, ...report.upcomingProjects];

    allTickets.forEach((t: any) => {
        // Clean assignee name
        let name = t.assignee ? t.assignee.trim() : 'Unassigned';
        // Handle multi-assignee (e.g. "Teleperformance, Denesbabu") - take last part or first known tech
        if (name.includes(',')) {
            const parts = name.split(',').map((s: string) => s.trim());
            // Heuristic: If one of the parts is a known tech name, use it. Otherwise use the last one.
            name = parts[parts.length - 1]; 
        }
        // Remove quotes
        name = name.replace(/['"]/g, '');
        
        if (!name || name.toLowerCase() === 'unassigned' || name === '-') return;

        if (!techMap[name]) {
            techMap[name] = { 
                open: 0, inProgress: 0, onHold: 0, scheduled: 0, resolved: 0, closed: 0, 
                totalWorkMinutes: 0, totalResolutionMinutes: 0, resolutionCount: 0 
            };
        }

        const status = t.status ? t.status.toLowerCase() : '';

        // Status Counting
        if (status.includes('closed') || status.includes('done')) techMap[name].closed++;
        else if (status.includes('resolved')) techMap[name].resolved++;
        else if (status.includes('progress') || status.includes('ongoing')) techMap[name].inProgress++;
        else if (status.includes('hold') || status.includes('pending')) techMap[name].onHold++;
        else if (status.includes('scheduled')) techMap[name].scheduled++;
        else techMap[name].open++; // Default to open

        // Duration Parsing & Summing
        const durationStr = t.duration ? t.duration.toLowerCase() : '';
        let mins = 0;
        if (durationStr.includes('minute')) {
            mins = parseInt(durationStr.replace(/[^0-9]/g, '')) || 0;
        } else if (durationStr.includes('hour')) {
            mins = (parseInt(durationStr.replace(/[^0-9]/g, '')) || 0) * 60;
        }
        
        // Total Work Hours (for all tickets with duration)
        techMap[name].totalWorkMinutes += mins;

        // Resolution Time Logic (Only for Closed/Resolved tickets)
        if ((status.includes('closed') || status.includes('resolved') || status.includes('done')) && mins > 0) {
            techMap[name].totalResolutionMinutes += mins;
            techMap[name].resolutionCount++;
        }
    });

    // Convert to Array
    return Object.keys(techMap).sort().map(name => {
        const d = techMap[name];
        const total = d.open + d.inProgress + d.onHold + d.scheduled + d.resolved + d.closed;
        
        // Format total work hours
        let workStr = '-';
        if (d.totalWorkMinutes > 0) {
            const h = Math.floor(d.totalWorkMinutes / 60);
            const m = d.totalWorkMinutes % 60;
            workStr = m > 0 ? `${h}h ${m}m` : `${h} Hours`;
        }

        // Calculate Avg Resolution Time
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

// --- Intelligent Merge Logic (Preserves Ticket Identity & IDs) ---
export const mergeReportDatasets = (existingData: Record<string, ReportData>, newData: Record<string, ReportData>): Record<string, ReportData> => {
    const merged = { ...existingData };

    Object.keys(newData).forEach(isoDate => {
        const newReport = newData[isoDate];

        // If no report exists for this date, simply add it
        if (!merged[isoDate]) {
            merged[isoDate] = newReport;
            return;
        }

        // If report exists, we need to cross-check Ticket IDs
        const existingReport = merged[isoDate];
        
        // 1. Index existing tickets by Ticket Number for fast lookup (and track where they are)
        // This ensures "Ticket Number ties to Ticket Number" logic
        const existingTicketMap = new Map<string, { ticket: any, section: 'main' | 'collab' | 'pending' | 'project' }>();
        
        // Helper to index
        const indexTickets = (list: any[], section: 'main' | 'collab' | 'pending' | 'project') => {
            list.forEach(t => {
                if (t.ticketNumber) {
                    existingTicketMap.set(t.ticketNumber.trim(), { ticket: t, section });
                }
            });
        };

        indexTickets(existingReport.mainTickets, 'main');
        indexTickets(existingReport.collabTickets, 'collab');
        indexTickets(existingReport.pendingTickets, 'pending');
        indexTickets(existingReport.upcomingProjects, 'project');

        // 2. Prepare new lists starting with existing data (we will filter out updated ones later)
        let newMainList = [...existingReport.mainTickets];
        let newCollabList = [...existingReport.collabTickets];
        let newPendingList = [...existingReport.pendingTickets];
        let newProjectList = [...existingReport.upcomingProjects];

        // Helper to remove a ticket from its old list (by ID)
        const removeTicket = (id: string, section: string) => {
            if (section === 'main') newMainList = newMainList.filter(t => t.id !== id);
            else if (section === 'collab') newCollabList = newCollabList.filter(t => t.id !== id);
            else if (section === 'pending') newPendingList = newPendingList.filter(t => t.id !== id);
            else if (section === 'project') newProjectList = newProjectList.filter(t => t.id !== id);
        };

        // 3. Process Incoming Tickets
        // We iterate through ALL sections of the NEW report and place them
        // If they existed before, we remove the old version (even if it was in a different section)
        
        const processIncomingList = (list: any[], targetSection: 'main' | 'collab' | 'pending' | 'project') => {
            list.forEach(incomingTicket => {
                const tNum = incomingTicket.ticketNumber ? incomingTicket.ticketNumber.trim() : null;
                
                if (tNum && existingTicketMap.has(tNum)) {
                    // Collision detected! Match Ticket Number to Ticket Number
                    const existingInfo = existingTicketMap.get(tNum)!;
                    
                    // Remove the OLD version from wherever it was
                    removeTicket(existingInfo.ticket.id, existingInfo.section);
                    
                    // Note: We use the Incoming Ticket's data as the latest truth
                    // but we preserve the ID to avoid React key issues if possible.
                    // This satisfies "ID to ID" preservation for LocalStorage consistency.
                    incomingTicket.id = existingInfo.ticket.id; 
                }

                // Add to the target list
                if (targetSection === 'main') newMainList.push(incomingTicket);
                else if (targetSection === 'collab') newCollabList.push(incomingTicket);
                else if (targetSection === 'pending') newPendingList.push(incomingTicket);
                else if (targetSection === 'project') newProjectList.push(incomingTicket);
            });
        };

        processIncomingList(newReport.mainTickets, 'main');
        processIncomingList(newReport.collabTickets, 'collab');
        processIncomingList(newReport.pendingTickets, 'pending');
        processIncomingList(newReport.upcomingProjects, 'project');

        // 4. Re-sort the lists by Ticket Number
        const sortFn = (a: any, b: any) => (a.ticketNumber || '').localeCompare(b.ticketNumber || '', undefined, {numeric: true});
        newMainList.sort(sortFn);
        newCollabList.sort(sortFn);
        newPendingList.sort(sortFn);
        newProjectList.sort(sortFn);

        // 5. Re-number Sequence
        newMainList.forEach((t, i) => t.no = (i + 1).toString());
        newCollabList.forEach((t, i) => t.no = (i + 1).toString());

        // 6. Update the Report
        const mergedReport = {
            ...existingReport,
            mainTickets: newMainList,
            collabTickets: newCollabList,
            pendingTickets: newPendingList,
            upcomingProjects: newProjectList
        };

        // 7. Recalculate Metrics based on merged data
        mergedReport.techTeamMetrics = calculateDailyTechMetrics(mergedReport);

        merged[isoDate] = mergedReport;
    });

    return merged;
};


// --- Excel Import Logic ---

export const readExcelFile = (data: ArrayBuffer): { headers: string[], rawData: any[] } => {
    const workbook = XLSX.read(data, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);
    
    if (jsonData.length === 0) return { headers: [], rawData: [] };
    
    const headers = Object.keys(jsonData[0]);
    return { headers, rawData: jsonData };
};

export const guessColumnMapping = (header: string): string | null => {
    const h = header.toLowerCase().trim();
    
    const rules: Record<string, RegExp[]> = {
        'date': [
            /sla\s*deadline/i, 
            /created\s*on/i, 
            /date/i, 
            /day/i, 
            /timestamp/i, 
            /time/i
        ],
        'item': [
            /subject/i,
            /item/i, 
            /desc/i, 
            /issue/i, 
            /summary/i, 
            /task/i, 
            /title/i, 
            /activity/i
        ],
        'ticketNumber': [
            /ticket\s*ids\s*sequence/i,
            /ticket\s*(id|no|num|#|ids|sequence)/i, 
            /ref\s*(num|no|id)?/i, 
            /^id$/i, 
            /^no\.?$/i, 
            /^#$/i, 
            /sequence/i
        ],
        'status': [
            /stage/i,
            /kanban\s*state/i,
            /kanban/i,
            /status/i, 
            /state/i, 
            /condition/i,
            /phase/i
        ],
        'priority': [/priority/i, /severity/i, /level/i],
        'assignee': [
            /assigned\s*to/i, 
            /assignee/i, 
            /tech/i, 
            /person/i, 
            /engineer/i, 
            /owner/i
        ],
        'team': [
            /customer/i, 
            /team/i, 
            /dept/i, 
            /department/i, 
            /unit/i
        ],
        'type': [/type/i, /category/i, /section/i, /group/i],
        'createdBy': [/created\s*by/i, /reporter/i, /author/i, /logger/i, /user/i],
        'duration': [/duration/i, /minutes/i, /hours/i, /effort/i, /time\s*spent/i, /hours\s*spent/i],
        'remarks': [/activities/i, /remark/i, /note/i, /comment/i, /observation/i, /detail/i],
        'ticketAgeHours': [/age/i, /open\s*time/i, /open\s*hours/i, /pending\s*time/i, /hours\s*open/i, /opened/i, /ticket\s*age/i],
        'escalation': [/escalation/i, /manager/i],
        'collab': [/collab/i, /partner/i, /assist/i],
        'deadline': [/deadline/i, /target/i],
        'dueDate': [/due\s*date/i, /finish\s*by/i]
    };

    for (const [field, regexes] of Object.entries(rules)) {
        if (regexes.some(regex => regex.test(h))) {
           return field;
        }
    }
    return null;
};


export const mapExcelDataToReports = (
    rawData: any[], 
    mapping: Record<string, string>
): { reports: Record<string, ReportData>, warnings: string[], duplicateIds: Set<string> } => {
    
    const newReports: Record<string, ReportData> = {};
    const warnings: string[] = [];
    const duplicateIds = new Set<string>();
    const seenTickets = new Set<string>(); // Format: DATE-TYPE-TICKETNUM

    // Sort raw data by date to ensure reports are built chronologically
    const sortedData = [...rawData].sort((a, b) => {
        const dateA = parseExcelDate(a[mapping['date']]);
        const dateB = parseExcelDate(b[mapping['date']]);
        if (dateA && dateB) return dateA.localeCompare(dateB);
        return 0;
    });

    sortedData.forEach((row: any) => {
         const dateVal = row[mapping['date']];
         const isoDate = parseExcelDate(dateVal);
         
         // Skip if no valid date found
         if (!isoDate) return; 

         // Initialize Report
         if (!newReports[isoDate]) {
             newReports[isoDate] = {
                 date: toDisplayDate(isoDate),
                 mainTickets: [],
                 collabTickets: [],
                 pendingTickets: [],
                 techTeamMetrics: [],
                 upcomingProjects: []
             };
         }

         // Helper to get value from mapping
         const getVal = (key: string) => {
             const header = mapping[key];
             return header && row[header] !== undefined ? String(row[header]).trim() : '';
         };

         const typeVal = getVal('type').toLowerCase();
         const item = getVal('item');
         const ticketNumber = getVal('ticketNumber');
         let statusVal = getVal('status');
         
         // --- Enhanced Status Normalization & Sound-Alike Matching ---
         const sLower = statusVal.toLowerCase();
         
         if (sLower.includes('on-hold') || sLower.includes('on hold') || sLower === 'hold' || sLower.includes('block') || sLower.includes('wait')) {
             statusVal = 'On-Hold';
         } else if (sLower.includes('progress') || sLower.includes('ongoing') || sLower.includes('doing') || sLower.includes('wip') || sLower.includes('started')) {
             statusVal = 'In Progress';
         } else if (sLower.includes('closed') || sLower.includes('close') || sLower.includes('resolved') || sLower.includes('resolve') || sLower.includes('done') || sLower.includes('complete') || sLower.includes('finish')) {
             statusVal = 'Closed';
         } else if (sLower.includes('open') || sLower.includes('to do') || sLower.includes('new') || sLower.includes('backlog') || sLower.includes('ready')) {
             statusVal = 'Open';
         } else if (sLower.includes('scheduled') || sLower.includes('planned')) {
             statusVal = 'Scheduled';
         }

         // Skip invalid rows (must have item OR ticket number)
         if (!item && !ticketNumber) return;

         const id = generateId();

         // Clean Priority
         let priority = getVal('priority') || 'Medium';
         if (priority.toLowerCase().includes('medium')) priority = 'Medium';
         else if (priority.toLowerCase().includes('high')) priority = 'High';
         else if (priority.toLowerCase().includes('urgent') || priority.toLowerCase().includes('critical')) priority = 'Critical';
         else if (priority.toLowerCase().includes('low')) priority = 'Low';

         // Clean Team/Assignee (Remove quotes if present)
         const team = (getVal('team') || 'Helpdesk').replace(/^"|"$/g, '');
         const assignee = (getVal('assignee') || '').replace(/^"|"$/g, '');

         const commonProps = {
             id,
             item,
             ticketNumber,
             createdBy: getVal('createdBy'),
             duration: getVal('duration'),
             assignee: assignee,
             status: statusVal,
             priority: priority,
             team: team, 
             remarks: getVal('remarks'),
             ticketAgeHours: getVal('ticketAgeHours'),
             escalation: getVal('escalation'),
         };

         // Logic to categorize ticket based on STRICT Rules
         let targetSection = 'main';
         
         if (typeVal) {
             if (typeVal.includes('collab')) targetSection = 'collab';
             else if (typeVal.includes('pending')) targetSection = 'pending';
             else if (typeVal.includes('project') || typeVal.includes('upcoming')) targetSection = 'project';
         } 
         
         // --- RULE: Main Tickets MUST be Closed. All others -> Pending ---
         if (targetSection === 'main') {
             const isClosed = statusVal === 'Closed';
             if (!isClosed) {
                 targetSection = 'pending';
             }
         }

         // Duplicate Check
         if (ticketNumber) {
             const uniqueKey = `${isoDate}-${ticketNumber}`;
             if (seenTickets.has(uniqueKey)) {
                 // duplicate handling in merge
             } else {
                 seenTickets.add(uniqueKey);
                 
                 // Add to appropriate section
                 if (targetSection === 'collab') {
                     newReports[isoDate].collabTickets.push({
                         ...commonProps,
                         no: (newReports[isoDate].collabTickets.length + 1).toString(),
                         collab: getVal('collab') || 'Unknown'
                     } as CollabTicket);
                 } else if (targetSection === 'pending') {
                     newReports[isoDate].pendingTickets.push({
                         ...commonProps,
                         createdOn: getVal('date') || toDisplayDate(isoDate), 
                     } as PendingTicket);
                 } else if (targetSection === 'project') {
                     newReports[isoDate].upcomingProjects.push({
                         ...commonProps,
                         date: getVal('date') || '', 
                         deadline: getVal('deadline'),
                         dueDate: getVal('dueDate')
                     } as UpcomingProject);
                 } else {
                     // Main Tickets (Only 'Closed' ones reach here due to rule above)
                     newReports[isoDate].mainTickets.push({
                         ...commonProps,
                         no: (newReports[isoDate].mainTickets.length + 1).toString(),
                     } as MainTicket);
                 }
             }
         }
     });

     // --- Post-Processing for Each Date ---
     Object.keys(newReports).forEach(isoDate => {
         const report = newReports[isoDate];
         
         const sortFn = (a: any, b: any) => (a.ticketNumber || '').localeCompare(b.ticketNumber || '', undefined, {numeric: true});
         report.mainTickets.sort(sortFn);
         report.collabTickets.sort(sortFn);
         report.pendingTickets.sort(sortFn);
         
         report.mainTickets.forEach((t, i) => t.no = (i + 1).toString());
         report.collabTickets.forEach((t, i) => t.no = (i + 1).toString());

         report.techTeamMetrics = calculateDailyTechMetrics(report);
     });

     return { reports: newReports, warnings, duplicateIds };
};


// --- SQL Export Logic ---

export const generateSqlScript = (reports: Record<string, ReportData>): string => {
    const dates = Object.keys(reports).sort();
    if (dates.length === 0) return "-- No data available to export.";

    try {
        let sql = `-- PostgreSQL Database Export for Helpdesk Pro
-- Generated on ${new Date().toLocaleString()}

-- 1. Schema Definitions
CREATE TABLE IF NOT EXISTS daily_reports (
    report_date DATE PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS main_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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
);

CREATE TABLE IF NOT EXISTS collab_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_date DATE REFERENCES daily_reports(report_date),
    item TEXT,
    ticket_number TEXT,
    created_by TEXT,
    duration TEXT,
    collab_partner TEXT,
    status TEXT,
    priority TEXT,
    team TEXT,
    ticket_age_hours TEXT,
    assignee TEXT,
    escalation TEXT,
    remarks TEXT
);

CREATE TABLE IF NOT EXISTS pending_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_date DATE REFERENCES daily_reports(report_date),
    created_on TEXT,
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
);

CREATE TABLE IF NOT EXISTS tech_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_date DATE REFERENCES daily_reports(report_date),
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
);

CREATE TABLE IF NOT EXISTS upcoming_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_date DATE REFERENCES daily_reports(report_date),
    project_date TEXT,
    item TEXT,
    ticket_number TEXT,
    duration TEXT,
    assignee TEXT,
    status TEXT,
    team TEXT,
    ticket_age_hours TEXT,
    escalation TEXT,
    deadline TEXT,
    due_date TEXT,
    remarks TEXT
);

-- 2. Data Insertion
BEGIN;
`;
        // Robust string escaping
        const esc = (val: any): string => {
            if (val === null || val === undefined) return 'NULL';
            const s = String(val).trim();
            if (s === '') return 'NULL';
            return `'${s.replace(/'/g, "''")}'`;
        };

        const dailyReportsRows: string[] = [];
        const mainTicketsRows: string[] = [];
        const collabTicketsRows: string[] = [];
        const pendingTicketsRows: string[] = [];
        const techMetricsRows: string[] = [];
        const upcomingProjectsRows: string[] = [];

        dates.forEach(date => {
          const report = reports[date];
          const dateStr = `'${date}'`;
          
          dailyReportsRows.push(`(${dateStr})`);

          // Main Tickets
          [...report.mainTickets]
            .sort((a, b) => (a.ticketNumber || '').localeCompare(b.ticketNumber || ''))
            .forEach(t => {
              if (!t.item && !t.ticketNumber) return; 
              mainTicketsRows.push(`(${dateStr}, ${esc(t.item)}, ${esc(t.ticketNumber)}, ${esc(t.createdBy)}, ${esc(t.duration)}, ${esc(t.assignee)}, ${esc(t.status)}, ${esc(t.priority)}, ${esc(t.team)}, ${esc(t.ticketAgeHours)}, ${esc(t.escalation)}, ${esc(t.remarks)})`);
          });

          // Collab Tickets
          [...report.collabTickets]
            .sort((a, b) => (a.ticketNumber || '').localeCompare(b.ticketNumber || ''))
            .forEach(t => {
              if (!t.item && !t.ticketNumber) return;
              collabTicketsRows.push(`(${dateStr}, ${esc(t.item)}, ${esc(t.ticketNumber)}, ${esc(t.createdBy)}, ${esc(t.duration)}, ${esc(t.collab)}, ${esc(t.status)}, ${esc(t.priority)}, ${esc(t.team)}, ${esc(t.ticketAgeHours)}, ${esc(t.assignee)}, ${esc(t.escalation)}, ${esc(t.remarks)})`);
          });

          // Pending Tickets
          [...report.pendingTickets]
            .sort((a, b) => (a.ticketNumber || '').localeCompare(b.ticketNumber || ''))
            .forEach(t => {
              if (!t.item && !t.ticketNumber) return;
              pendingTicketsRows.push(`(${dateStr}, ${esc(t.createdOn)}, ${esc(t.item)}, ${esc(t.ticketNumber)}, ${esc(t.createdBy)}, ${esc(t.duration)}, ${esc(t.assignee)}, ${esc(t.status)}, ${esc(t.priority)}, ${esc(t.team)}, ${esc(t.ticketAgeHours)}, ${esc(t.escalation)}, ${esc(t.remarks)})`);
          });

          // Tech Metrics
          report.techTeamMetrics.forEach(t => {
            if (!t.name) return;
            techMetricsRows.push(`(${dateStr}, ${esc(t.name)}, ${esc(t.open)}, ${esc(t.inProgress)}, ${esc(t.onHold)}, ${esc(t.scheduled)}, ${esc(t.resolved)}, ${esc(t.closed)}, ${esc(t.totalTickets)}, ${esc(t.totalWorkHours)}, ${esc(t.avgResolutionTime)})`);
          });

          // Upcoming Projects
          [...report.upcomingProjects]
            .sort((a, b) => (a.ticketNumber || '').localeCompare(b.ticketNumber || ''))
            .forEach(t => {
              if (!t.item) return;
              upcomingProjectsRows.push(`(${dateStr}, ${esc(t.date)}, ${esc(t.item)}, ${esc(t.ticketNumber)}, ${esc(t.duration)}, ${esc(t.assignee)}, ${esc(t.status)}, ${esc(t.team)}, ${esc(t.ticketAgeHours)}, ${esc(t.escalation)}, ${esc(t.deadline)}, ${esc(t.dueDate)}, ${esc(t.remarks)})`);
          });
        });

        const generateBatchInsert = (table: string, columns: string, rows: string[]) => {
           if (rows.length === 0) return '';
           let result = '';
           for(let i=0; i < rows.length; i += BATCH_SIZE) {
              const chunk = rows.slice(i, i + BATCH_SIZE);
              result += `INSERT INTO ${table} ${columns} VALUES\n${chunk.join(',\n')}`;
              if (table === 'daily_reports') {
                  result += `\nON CONFLICT (report_date) DO NOTHING;\n`;
              } else {
                  result += `;\n`;
              }
           }
           return result;
        };

        sql += generateBatchInsert('daily_reports', '(report_date)', dailyReportsRows);
        sql += generateBatchInsert('main_tickets', '(report_date, item, ticket_number, created_by, duration, assignee, status, priority, team, ticket_age_hours, escalation, remarks)', mainTicketsRows);
        sql += generateBatchInsert('collab_tickets', '(report_date, item, ticket_number, created_by, duration, collab_partner, status, priority, team, ticket_age_hours, assignee, escalation, remarks)', collabTicketsRows);
        sql += generateBatchInsert('pending_tickets', '(report_date, created_on, item, ticket_number, created_by, duration, assignee, status, priority, team, ticket_age_hours, escalation, remarks)', pendingTicketsRows);
        sql += generateBatchInsert('tech_metrics', '(report_date, technician_name, open_count, in_progress_count, on_hold_count, scheduled_count, resolved_count, closed_count, total_tickets, total_work_hours, avg_resolution_time)', techMetricsRows);
        sql += generateBatchInsert('upcoming_projects', '(report_date, project_date, item, ticket_number, duration, assignee, status, team, ticket_age_hours, escalation, deadline, due_date, remarks)', upcomingProjectsRows);

        sql += `\nCOMMIT;`;
        return sql;
    } catch (error) {
        console.error("SQL Generation Failed:", error);
        return `-- Error generating SQL script: ${error}`;
    }
};

// --- JSON Backup Logic ---
export const generateJsonBackup = (reports: Record<string, ReportData>): void => {
    const blob = new Blob([JSON.stringify(reports, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `helpdesk_full_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// --- CSV Export Logic ---
export const generateCSV = (data: any[], fileName: string) => {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(fieldName => {
            let val = row[fieldName] ? String(row[fieldName]) : '';
            // Escape quotes
            val = val.replace(/"/g, '""');
            // Wrap in quotes if contains comma or newline
            if (val.search(/("|,|\n)/g) >= 0) val = `"${val}"`;
            return val;
        }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
