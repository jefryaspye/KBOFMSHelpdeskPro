
import React, { useMemo } from 'react';
import { Ticket, Calendar, User, Clock, AlertTriangle, Info } from 'lucide-react';
import { MainTicket, CollabTicket, PendingTicket, UpcomingProject } from '../types';

interface TicketLookupModalProps {
  ticketNumber: string;
  date: string;
  data: {
    main: MainTicket[];
    collab: CollabTicket[];
    pending: PendingTicket[];
    projects: UpcomingProject[];
  };
  onClose: () => void;
}

const Badge = ({ type, value }: { type: 'status' | 'priority', value: string }) => {
    if (!value) return <span className="text-gray-400 text-xs italic">N/A</span>;
    
    let colorClass = 'bg-gray-100 text-gray-800';
    const lower = value.toLowerCase();
    
    if (type === 'status') {
        if (lower.includes('closed') || lower.includes('resolved') || lower.includes('completed')) colorClass = 'bg-emerald-100 text-emerald-800';
        else if (lower.includes('scheduled') || lower.includes('open')) colorClass = 'bg-blue-100 text-blue-800';
        else if (lower.includes('hold') || lower.includes('pending')) colorClass = 'bg-amber-100 text-amber-800';
        else if (lower.includes('progress')) colorClass = 'bg-indigo-100 text-indigo-800';
    } else {
        if (lower.includes('critical') || lower.includes('urgent')) colorClass = 'bg-red-100 text-red-800 border border-red-200';
        else if (lower.includes('high')) colorClass = 'bg-orange-100 text-orange-800';
        else if (lower.includes('medium')) colorClass = 'bg-cyan-100 text-cyan-800';
        else if (lower.includes('low')) colorClass = 'bg-slate-100 text-slate-700';
    }

    return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${colorClass}`}>{value}</span>;
};

const DetailRow = ({ label, value, fullWidth = false }: { label: string, value: React.ReactNode, fullWidth?: boolean }) => (
    <div className={`${fullWidth ? 'col-span-2 md:col-span-3' : ''}`}>
        <span className="block text-[10px] uppercase font-bold text-gray-500 dark:text-gray-400 mb-0.5">{label}</span>
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{value || '-'}</span>
    </div>
);

const TicketLookupModal: React.FC<TicketLookupModalProps> = ({ ticketNumber, date, data, onClose }) => {
  
  // Filter data to match the requested ticket number
  const filteredData = useMemo(() => {
      const normalize = (s: string) => s?.toLowerCase().trim() || '';
      const target = normalize(ticketNumber);
      
      return {
          main: data.main.filter(t => normalize(t.ticketNumber) === target),
          collab: data.collab.filter(t => normalize(t.ticketNumber) === target),
          pending: data.pending.filter(t => normalize(t.ticketNumber) === target),
          projects: data.projects.filter(t => normalize(t.ticketNumber) === target)
      };
  }, [data, ticketNumber]);

  const { main, collab, pending, projects } = filteredData;
  const hasRecords = main.length > 0 || collab.length > 0 || pending.length > 0 || projects.length > 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
      <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-800 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-start bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-neutral-800 dark:to-neutral-900 rounded-t-xl">
          <div>
            <div className="flex items-center gap-2 mb-1">
                <div className="bg-blue-600 text-white p-2 rounded-lg shadow-sm">
                    <Ticket size={20} />
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Ticket #{ticketNumber}
                </h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 ml-11">
              <Calendar size={14} /> Date: {date}
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-white dark:bg-neutral-800 p-2 rounded-full shadow-sm border border-gray-200 dark:border-neutral-700 transition-colors"
          >
              &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto bg-gray-50 dark:bg-black/20">
          
          {/* Main Tickets Section */}
          {main.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                  <Info size={16} className="text-blue-600" />
                  <h3 className="text-sm font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider">Main Tickets</h3>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{main.length}</span>
              </div>
              {main.map(ticket => (
                <div key={ticket.id} className="bg-white dark:bg-neutral-800 p-5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm mb-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                      <DetailRow label="Item / Description" value={ticket.item} fullWidth />
                      <DetailRow label="Status" value={<Badge type="status" value={ticket.status} />} />
                      <DetailRow label="Priority" value={<Badge type="priority" value={ticket.priority} />} />
                      <DetailRow label="Assignee" value={ticket.assignee} />
                      <DetailRow label="Created By" value={ticket.createdBy} />
                      <DetailRow label="Team" value={ticket.team} />
                      <DetailRow label="Duration" value={ticket.duration} />
                      <DetailRow label="Ticket Age" value={ticket.ticketAgeHours} />
                      <DetailRow label="Escalation" value={ticket.escalation} />
                      <DetailRow label="Remarks" value={<span className="italic text-gray-600 dark:text-gray-400">{ticket.remarks}</span>} fullWidth />
                    </div>
                </div>
              ))}
            </div>
          )}

          {/* Collab Tickets Section */}
          {collab.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                  <User size={16} className="text-purple-600" />
                  <h3 className="text-sm font-bold text-purple-900 dark:text-purple-300 uppercase tracking-wider">Collab Tickets</h3>
                  <span className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">{collab.length}</span>
              </div>
              {collab.map(ticket => (
                <div key={ticket.id} className="bg-white dark:bg-neutral-800 p-5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm mb-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                      <DetailRow label="Item / Description" value={ticket.item} fullWidth />
                      <DetailRow label="Status" value={<Badge type="status" value={ticket.status} />} />
                      <DetailRow label="Priority" value={<Badge type="priority" value={ticket.priority} />} />
                      <DetailRow label="Collaborator" value={ticket.collab} />
                      <DetailRow label="Lead Assignee" value={ticket.assignee} />
                      <DetailRow label="Duration" value={ticket.duration} />
                      <DetailRow label="Remarks" value={<span className="italic text-gray-600 dark:text-gray-400">{ticket.remarks}</span>} fullWidth />
                    </div>
                </div>
              ))}
            </div>
          )}

          {/* Pending Tickets Section */}
          {pending.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                  <Clock size={16} className="text-orange-600" />
                  <h3 className="text-sm font-bold text-orange-900 dark:text-orange-300 uppercase tracking-wider">Pending Tickets</h3>
                  <span className="text-xs bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full">{pending.length}</span>
              </div>
              {pending.map(ticket => (
                <div key={ticket.id} className="bg-white dark:bg-neutral-800 p-5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm mb-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                      <DetailRow label="Item / Description" value={ticket.item} fullWidth />
                      <DetailRow label="Status" value={<Badge type="status" value={ticket.status} />} />
                      <DetailRow label="Priority" value={<Badge type="priority" value={ticket.priority} />} />
                      <DetailRow label="Original Date" value={ticket.createdOn} />
                      <DetailRow label="Assignee" value={ticket.assignee} />
                      <DetailRow label="Created By" value={ticket.createdBy} />
                      <DetailRow label="Age (Hours)" value={ticket.ticketAgeHours} />
                      <DetailRow label="Escalation" value={ticket.escalation} />
                      <DetailRow label="Remarks" value={<span className="italic text-gray-600 dark:text-gray-400">{ticket.remarks}</span>} fullWidth />
                    </div>
                </div>
              ))}
            </div>
          )}

          {/* Projects Section */}
          {projects.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle size={16} className="text-teal-600" />
                  <h3 className="text-sm font-bold text-teal-900 dark:text-teal-300 uppercase tracking-wider">Upcoming Projects</h3>
                  <span className="text-xs bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full">{projects.length}</span>
              </div>
              {projects.map(ticket => (
                <div key={ticket.id} className="bg-white dark:bg-neutral-800 p-5 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm mb-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                      <DetailRow label="Project Name" value={ticket.item} fullWidth />
                      <DetailRow label="Status" value={<Badge type="status" value={ticket.status} />} />
                      <DetailRow label="Deadline" value={ticket.deadline} />
                      <DetailRow label="Assignee" value={ticket.assignee} />
                      <DetailRow label="Date" value={ticket.date} />
                      <DetailRow label="Remarks" value={<span className="italic text-gray-600 dark:text-gray-400">{ticket.remarks}</span>} fullWidth />
                    </div>
                </div>
              ))}
            </div>
          )}

          {!hasRecords && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="bg-gray-100 dark:bg-neutral-800 p-4 rounded-full mb-4">
                  <Ticket size={32} className="text-gray-400 dark:text-gray-500"/>
              </div>
              <h3 className="text-lg font-bold text-gray-700 dark:text-gray-200">No Exact Matches Found</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1 max-w-xs">
                  Ticket #{ticketNumber} does not appear in the active report for this date.
              </p>
            </div>
          )}

        </div>
        
        <div className="p-4 border-t border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-b-xl flex justify-end">
            <button 
            onClick={onClose}
            className="px-6 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-black rounded-lg hover:bg-gray-800 dark:hover:bg-gray-200 font-bold transition-colors shadow-sm"
            >
              Close Details
            </button>
          </div>
      </div>
    </div>
  );
};

export default TicketLookupModal;
