
import { ReportData } from '../types';
export * from './Data';

const generateId = () => Math.random().toString(36).substring(2, 9);

export const getSampleCSV = () => {
    const header = "Ticket IDs Sequence,Priority,Subject,Assigned to,Customer,Activities,SLA Deadline,Kanban State,Stage,Duration,Created By,Ticket Age Hours";
    const row1 = "1001,Medium,Printer Issue,Jefry,Helpdesk,Replaced toner,10/10/2025 14:00,In progress,Closed,30 Minutes,System,0.5";
    const row2 = "1002,High,Server Down,Ariff Nordin,IT,Check logs,10/10/2025 15:00,New,Open,2 Hours,Admin,2";
    const row3 = "1003,Medium,Hardware Check,Syawal,Facilities,Check stock,10/10/2025 16:00,On Hold,Open,1 Hour,Admin,1.5";
    return `${header}\n${row1}\n${row2}\n${row3}`;
};

export const getMockReports = (): Record<string, ReportData> => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    
    const formatDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const formatISO = (d: Date) => d.toISOString().split('T')[0];

    const todayISO = formatISO(today);
    const yesterdayISO = formatISO(yesterday);
    const twoDaysAgoISO = formatISO(twoDaysAgo);

    return {
        [todayISO]: {
            date: formatDate(today),
            mainTickets: [
                { id: generateId(), no: '1', item: 'Printer Jam', ticketNumber: 'INC-1001', createdBy: 'System', duration: '15 Minutes', assignee: 'Jefry', status: 'Closed', priority: 'Low', team: 'Helpdesk', ticketAgeHours: '0.5', escalation: 'No', remarks: 'Cleared paper path.' },
                { id: generateId(), no: '2', item: 'Wifi Access Point Down', ticketNumber: 'INC-1002', createdBy: 'Admin', duration: '', assignee: 'Ariff', status: 'In Progress', priority: 'High', team: 'Networking', ticketAgeHours: '2', escalation: 'Yes', remarks: 'Investigating switch port.' },
                { id: generateId(), no: '3', item: 'Access Card Failure', ticketNumber: 'INC-1003', createdBy: 'Security', duration: '45 Minutes', assignee: 'Syawal', status: 'Resolved', priority: 'Medium', team: 'Facilities', ticketAgeHours: '1', escalation: 'No', remarks: 'Reset controller.' }
            ],
            collabTickets: [
                { id: generateId(), no: '1', item: 'HVAC Maintenance', ticketNumber: 'WO-500', createdBy: 'Vendor', duration: '4 Hours', collab: 'Daikin', assignee: 'Syawal', status: 'Open', priority: 'Medium', team: 'Facilities', ticketAgeHours: '4', escalation: 'No', remarks: 'Vendor on site.' }
            ],
            pendingTickets: [],
            techTeamMetrics: [
                { id: generateId(), name: 'Ariff', open: '-', inProgress: '1', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '1', totalWorkHours: '-', avgResolutionTime: '-' },
                { id: generateId(), name: 'Jefry', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '1', totalTickets: '1', totalWorkHours: '15m', avgResolutionTime: '15m' },
                { id: generateId(), name: 'Syawal', open: '1', inProgress: '-', onHold: '-', scheduled: '-', resolved: '1', closed: '-', totalTickets: '2', totalWorkHours: '45m', avgResolutionTime: '45m' },
                { id: generateId(), name: 'Syahmi', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '-', totalTickets: '0', totalWorkHours: '-', avgResolutionTime: '-' }
            ],
            upcomingProjects: []
        },
        [yesterdayISO]: {
            date: formatDate(yesterday),
            mainTickets: [
                 { id: generateId(), no: '1', item: 'Monitor Flicker', ticketNumber: 'INC-0998', createdBy: 'User', duration: '30 Minutes', assignee: 'Syahmi', status: 'Closed', priority: 'Medium', team: 'Helpdesk', ticketAgeHours: '1', escalation: 'No', remarks: 'Replaced HDMI cable.' },
                 { id: generateId(), no: '2', item: 'Email Sync Issue', ticketNumber: 'INC-0999', createdBy: 'User', duration: '1 Hour', assignee: 'Ariff', status: 'Closed', priority: 'Low', team: 'Helpdesk', ticketAgeHours: '1.5', escalation: 'No', remarks: 'Reconfigured profile.' }
            ],
            collabTickets: [],
            pendingTickets: [
                 { id: generateId(), createdOn: formatDate(yesterday), item: 'Server Maintenance', ticketNumber: 'CHG-001', createdBy: 'System', duration: '', assignee: 'Syawal', status: 'Scheduled', priority: 'Medium', team: 'Facilities', ticketAgeHours: '24', escalation: 'No', remarks: 'Scheduled for weekend.' }
            ],
            techTeamMetrics: [
                 { id: generateId(), name: 'Syahmi', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '1', totalTickets: '1', totalWorkHours: '30m', avgResolutionTime: '30m' },
                 { id: generateId(), name: 'Ariff', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '1', totalTickets: '1', totalWorkHours: '1h', avgResolutionTime: '1h' },
                 { id: generateId(), name: 'Syawal', open: '-', inProgress: '-', onHold: '-', scheduled: '1', resolved: '-', closed: '-', totalTickets: '1', totalWorkHours: '-', avgResolutionTime: '-' }
            ],
            upcomingProjects: []
        },
        [twoDaysAgoISO]: {
            date: formatDate(twoDaysAgo),
            mainTickets: [
                { id: generateId(), no: '1', item: 'Leaking Pipe L4', ticketNumber: 'INC-0990', createdBy: 'Cleaner', duration: '2 Hours', assignee: 'Syawal', status: 'Closed', priority: 'Critical', team: 'Facilities', ticketAgeHours: '2', escalation: 'Yes', remarks: 'Fixed leak and cleaned area.' }
            ],
            collabTickets: [],
            pendingTickets: [],
            techTeamMetrics: [
                { id: generateId(), name: 'Syawal', open: '-', inProgress: '-', onHold: '-', scheduled: '-', resolved: '-', closed: '1', totalTickets: '1', totalWorkHours: '2h', avgResolutionTime: '2h' }
            ],
            upcomingProjects: [
                { id: generateId(), date: formatDate(twoDaysAgo), item: 'Office Renovation', ticketNumber: 'PRJ-2025', duration: '', assignee: 'Jefry', status: 'Planning', team: 'Management', ticketAgeHours: '-', escalation: '-', deadline: '01/12/2025', dueDate: '15/12/2025', remarks: 'Initial meeting.' }
            ]
        }
    };
};
