
import { createClient } from '@supabase/supabase-js';
import { ReportData } from '../types';
import { decryptData, encryptData } from '../utils/security';

// These keys should be entered in the Settings menu by the user
// or loaded from environment variables if building for specific internal use.
const getSupabaseConfig = async () => {
  const storedUrl = localStorage.getItem('supabase_url') || 'https://uqqtffachnhwsazopjed.supabase.co';
  const storedKey = localStorage.getItem('supabase_key');
  
  if (storedUrl && storedKey) {
    const decryptedKey = await decryptData(storedKey);
    return { url: storedUrl, key: decryptedKey };
  }
  return null;
};

export const checkSupabaseConnection = async (): Promise<boolean> => {
  const config = await getSupabaseConfig();
  if (!config) return false;
  try {
    const supabase = createClient(config.url, config.key);
    const { error } = await supabase.from('daily_reports').select('count', { count: 'exact', head: true });
    return !error;
  } catch (e) {
    return false;
  }
};

export const syncReportsToSupabase = async (reports: Record<string, ReportData>): Promise<{ success: boolean; message: string }> => {
  const config = await getSupabaseConfig();
  if (!config) return { success: false, message: "Supabase not configured." };

  const supabase = createClient(config.url, config.key);
  const dates = Object.keys(reports);

  try {
    let successCount = 0;
    let errorCount = 0;

    for (const date of dates) {
      const report = reports[date];
      
      // 1. Upsert Daily Report Entry
      const { error: reportError } = await supabase
        .from('daily_reports')
        .upsert({ report_date: date }, { onConflict: 'report_date' });

      if (reportError) {
        console.error(`Error syncing report for ${date}:`, reportError);
        errorCount++;
        continue;
      }

      // 2. Upsert Main Tickets
      // We delete existing for this date first to ensure clean slate sync (simple approach)
      await supabase.from('main_tickets').delete().eq('report_date', date);
      if (report.mainTickets.length > 0) {
        const { error: mainError } = await supabase.from('main_tickets').insert(
          report.mainTickets.map(t => ({
            report_date: date,
            item: t.item || '',
            ticket_number: t.ticketNumber || '',
            created_by: t.createdBy || '',
            duration: t.duration || '',
            assignee: t.assignee || '',
            status: t.status || '',
            priority: t.priority || 'Medium',
            team: t.team || 'Helpdesk',
            ticket_age_hours: t.ticketAgeHours || '',
            escalation: t.escalation || '',
            remarks: t.remarks || ''
          }))
        );
        if (mainError) console.error("Main Ticket Sync Error", mainError);
      }

      // 3. Upsert Collab Tickets
      await supabase.from('collab_tickets').delete().eq('report_date', date);
      if (report.collabTickets.length > 0) {
        await supabase.from('collab_tickets').insert(
          report.collabTickets.map(t => ({
            report_date: date,
            item: t.item || '',
            ticket_number: t.ticketNumber || '',
            created_by: t.createdBy || '',
            duration: t.duration || '',
            collab_partner: t.collab || '',
            assignee: t.assignee || '',
            status: t.status || '',
            priority: t.priority || 'Medium',
            team: t.team || 'Helpdesk',
            ticket_age_hours: t.ticketAgeHours || '',
            escalation: t.escalation || '',
            remarks: t.remarks || ''
          }))
        );
      }

      // 4. Upsert Pending Tickets
      await supabase.from('pending_tickets').delete().eq('report_date', date);
      if (report.pendingTickets.length > 0) {
        await supabase.from('pending_tickets').insert(
          report.pendingTickets.map(t => ({
            report_date: date,
            created_on: t.createdOn || date,
            item: t.item || '',
            ticket_number: t.ticketNumber || '',
            created_by: t.createdBy || '',
            duration: t.duration || '',
            assignee: t.assignee || '',
            status: t.status || '',
            priority: t.priority || 'Medium',
            team: t.team || 'Helpdesk',
            ticket_age_hours: t.ticketAgeHours || '',
            escalation: t.escalation || '',
            remarks: t.remarks || ''
          }))
        );
      }

      // 5. Upsert Tech Metrics
      await supabase.from('tech_metrics').delete().eq('report_date', date);
      if (report.techTeamMetrics.length > 0) {
        await supabase.from('tech_metrics').insert(
          report.techTeamMetrics.map(t => ({
            report_date: date,
            technician_name: t.name || 'Unknown',
            open_count: t.open || '-',
            in_progress_count: t.inProgress || '-',
            on_hold_count: t.onHold || '-',
            scheduled_count: t.scheduled || '-',
            resolved_count: t.resolved || '-',
            closed_count: t.closed || '-',
            total_tickets: t.totalTickets || '0',
            total_work_hours: t.totalWorkHours || '-',
            avg_resolution_time: t.avgResolutionTime || '-'
          }))
        );
      }
      
      // 6. Upsert Projects
      await supabase.from('upcoming_projects').delete().eq('report_date', date);
      if (report.upcomingProjects.length > 0) {
        await supabase.from('upcoming_projects').insert(
          report.upcomingProjects.map(t => ({
            report_date: date,
            project_date: t.date || '',
            item: t.item || '',
            ticket_number: t.ticketNumber || '',
            duration: t.duration || '',
            assignee: t.assignee || '',
            status: t.status || '',
            team: t.team || 'Helpdesk',
            ticket_age_hours: t.ticketAgeHours || '',
            escalation: t.escalation || '',
            deadline: t.deadline || '',
            due_date: t.dueDate || '',
            remarks: t.remarks || ''
          }))
        );
      }

      successCount++;
    }

    return { success: true, message: `Synced ${successCount} reports. ${errorCount} errors.` };

  } catch (error: any) {
    console.error("Full Sync Error:", error);
    return { success: false, message: error.message || "Sync failed." };
  }
};

// Pull Reports from Supabase (Cloud to Local)
export const pullReportsFromSupabase = async (): Promise<Record<string, ReportData> | null> => {
    const config = await getSupabaseConfig();
    if (!config) return null;
    const supabase = createClient(config.url, config.key);

    // 1. Get all dates
    const { data: dates, error } = await supabase.from('daily_reports').select('report_date');
    if (error || !dates) return null;

    const newReports: Record<string, ReportData> = {};

    for (const d of dates) {
        const date = d.report_date;
        
        // Helper to generate random ID for frontend React keys
        const gid = () => Math.random().toString(36).substring(2, 9);

        // Fetch all related data for this date
        const { data: main } = await supabase.from('main_tickets').select('*').eq('report_date', date);
        const { data: collab } = await supabase.from('collab_tickets').select('*').eq('report_date', date);
        const { data: pending } = await supabase.from('pending_tickets').select('*').eq('report_date', date);
        const { data: tech } = await supabase.from('tech_metrics').select('*').eq('report_date', date);
        const { data: projects } = await supabase.from('upcoming_projects').select('*').eq('report_date', date);

        // Map back to interface
        // Note: We convert snake_case DB columns to camelCase JS properties
        newReports[date] = {
            date: toDisplayDate(date),
            mainTickets: (main || []).map((t: any, i: number) => ({
                id: gid(),
                no: (i + 1).toString(),
                item: t.item,
                ticketNumber: t.ticket_number,
                createdBy: t.created_by || '',
                duration: t.duration,
                assignee: t.assignee,
                status: t.status,
                priority: t.priority,
                team: t.team,
                ticketAgeHours: t.ticket_age_hours || '',
                escalation: t.escalation,
                remarks: t.remarks
            })),
            collabTickets: (collab || []).map((t: any, i: number) => ({
                id: gid(),
                no: (i + 1).toString(),
                item: t.item,
                ticketNumber: t.ticket_number,
                createdBy: t.created_by || '',
                duration: t.duration,
                collab: t.collab_partner, // DB: collab_partner -> Local: collab
                assignee: t.assignee,
                status: t.status,
                priority: t.priority,
                team: t.team,
                ticketAgeHours: t.ticket_age_hours || '',
                escalation: t.escalation,
                remarks: t.remarks
            })),
            pendingTickets: (pending || []).map((t: any) => ({
                id: gid(),
                createdOn: t.created_on,
                item: t.item,
                ticketNumber: t.ticket_number,
                createdBy: t.created_by || '',
                duration: t.duration,
                assignee: t.assignee,
                status: t.status,
                priority: t.priority,
                team: t.team,
                ticketAgeHours: t.ticket_age_hours || '',
                escalation: t.escalation,
                remarks: t.remarks
            })),
            techTeamMetrics: (tech || []).map((t: any) => ({
                id: gid(),
                name: t.technician_name,
                open: t.open_count,
                inProgress: t.in_progress_count,
                onHold: t.on_hold_count,
                scheduled: t.scheduled_count,
                resolved: t.resolved_count,
                closed: t.closed_count,
                totalTickets: t.total_tickets,
                totalWorkHours: t.total_work_hours,
                avgResolutionTime: t.avg_resolution_time || '-'
            })),
            upcomingProjects: (projects || []).map((t: any) => ({
                id: gid(),
                date: t.project_date,
                item: t.item,
                ticketNumber: t.ticket_number,
                duration: t.duration,
                assignee: t.assignee,
                status: t.status,
                team: t.team,
                ticketAgeHours: t.ticket_age_hours || '',
                escalation: t.escalation,
                deadline: t.deadline,
                dueDate: t.due_date || '',
                remarks: t.remarks
            }))
        };
    }
    return newReports;
};

const toDisplayDate = (isoDate: string) => {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return isoDate;
};
