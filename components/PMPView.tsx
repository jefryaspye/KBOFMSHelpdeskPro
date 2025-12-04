
import React, { useState } from 'react';
import { PmpTask, PmpStatus } from '../types'; // Import PmpStatus type
import { useAppContext } from '../context/AppContext';
import TableSection from './TableSection';
import { CalendarCheck, Plus, Sparkles, Loader2, X, Check } from 'lucide-react';
import { optimizePmpSchedule } from '../services/geminiService';

const PMPView: React.FC = () => {
  const { pmpTasks, setPmpTasks } = useAppContext();
  
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedSchedule, setOptimizedSchedule] = useState<string | null>(null);

  // Bulk Edit State
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [bulkEditStatus, setBulkEditStatus] = useState<PmpStatus | ''>('');
  const [bulkEditAssignee, setBulkEditAssignee] = useState<string>('');

  const technicians = Array.from(new Set(pmpTasks.map(t => t.assignedTo).filter(Boolean) as string[]));

  const handleUpdate = (updatedTasks: PmpTask[]) => {
    setPmpTasks(updatedTasks);
  };

  const handleAdd = () => {
    const newId = Math.random().toString(36).substring(2, 9);
    const newTask: PmpTask = {
      id: newId,
      taskName: 'New Maintenance Task',
      assetId: 'Asset-ID',
      frequency: 'Monthly',
      nextDueDate: new Date().toISOString().split('T')[0],
      assignedTo: '',
      status: 'Scheduled',
      notes: ''
    };
    setPmpTasks([newTask, ...pmpTasks]);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
        setPmpTasks(pmpTasks.filter(task => task.id !== id));
        setSelectedTaskIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(id);
            return newSet;
        });
    }
  };
  
  const handleOptimize = async () => {
    setIsOptimizing(true);
    setOptimizedSchedule(null);
    const upcomingTasks = pmpTasks.filter(t => t.status === 'Scheduled' || t.status === 'Overdue');
    const result = await optimizePmpSchedule(upcomingTasks);
    setOptimizedSchedule(result);
    setIsOptimizing(false);
  };

  // --- Bulk Edit Handlers ---
  const handleRowSelect = (id: string, isSelected: boolean) => {
      setSelectedTaskIds(prev => {
          const newSet = new Set(prev);
          if (isSelected) {
              newSet.add(id);
          } else {
              newSet.delete(id);
          }
          return newSet;
      });
  };

  const handleSelectAll = (isChecked: boolean) => {
      if (isChecked) {
          setSelectedTaskIds(new Set(pmpTasks.map(task => task.id)));
      } else {
          setSelectedTaskIds(new Set());
      }
  };

  const handleBulkUpdate = () => {
      if (!bulkEditStatus && !bulkEditAssignee) {
          alert("Please select a new status or assignee to apply.");
          return;
      }

      const updatedTasks = pmpTasks.map(task => {
          if (selectedTaskIds.has(task.id)) {
              return {
                  ...task,
                  status: bulkEditStatus || task.status,
                  assignedTo: bulkEditAssignee || task.assignedTo,
              };
          }
          return task;
      });

      setPmpTasks(updatedTasks);
      setSelectedTaskIds(new Set()); // Clear selection
      setBulkEditStatus(''); // Reset bulk edit fields
      setBulkEditAssignee('');
  };


  return (
    <div className="max-w-[1400px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 space-y-6">
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <CalendarCheck className="text-green-500" /> Preventive Maintenance Plan
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Manage scheduled maintenance tasks for all facility assets.
          </p>
        </div>
        <button 
            onClick={handleOptimize}
            disabled={isOptimizing}
            className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-5 py-3 rounded-lg font-bold shadow-md transition-all disabled:opacity-50 text-sm"
          >
            {isOptimizing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            AI Schedule Optimization
        </button>
      </div>

      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800">
        <TableSection<PmpTask>
          title="Maintenance Schedule"
          data={pmpTasks}
          columns={[
            { key: 'taskName', header: 'Task', align: 'left', width: 'w-1/4' },
            { key: 'assetId', header: 'Asset ID', width: 'w-24' },
            { key: 'frequency', header: 'Frequency', width: 'w-24', options: ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annually'], strictSelect: true },
            { key: 'nextDueDate', header: 'Next Due', width: 'w-32' },
            { key: 'assignedTo', header: 'Assigned To', width: 'w-32', options: technicians },
            { key: 'status', header: 'Status', isStatus: true, width: 'w-32', options: ['Scheduled', 'In Progress', 'Completed', 'Overdue'], strictSelect: true },
            { key: 'notes', header: 'Notes', align: 'left' }
          ]}
          onUpdate={handleUpdate}
          onAdd={handleAdd}
          onDelete={handleDelete}
          enableRowSelection={true} // Enable row selection
          selectedRowIds={selectedTaskIds}
          onRowSelect={handleRowSelect}
          onSelectAll={handleSelectAll}
          totalRows={pmpTasks.length}
        />
      </div>

      {optimizedSchedule && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl border border-gray-200 dark:border-neutral-700">
            <div className="p-4 border-b dark:border-neutral-800 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <Sparkles size={20} className="text-green-500"/> AI Optimized Schedule
              </h3>
              <button onClick={() => setOptimizedSchedule(null)}><X size={20} className="text-gray-400" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {isOptimizing ? (
                <div className="flex items-center justify-center h-full flex-col gap-4 text-gray-500">
                  <Loader2 size={32} className="animate-spin text-green-500" />
                  <p className="font-medium">Optimizing tasks...</p>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  {optimizedSchedule.split('\n').map((line, i) => {
                    if (line.startsWith('#')) {
                      return <h4 key={i} className="font-bold mt-4">{line.replace(/#/g, '')}</h4>
                    }
                    return <p key={i}>{line}</p>;
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bulk Edit Bar */}
      {selectedTaskIds.size > 0 && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-blue-700 dark:bg-blue-900 text-white p-3 rounded-xl shadow-2xl flex flex-wrap items-center justify-center gap-3 animate-in slide-in-from-bottom-full duration-300 z-40 max-w-full">
              <span className="text-sm font-bold whitespace-nowrap">{selectedTaskIds.size} tasks selected</span>
              
              <select
                  value={bulkEditStatus}
                  onChange={(e) => setBulkEditStatus(e.target.value as PmpStatus)}
                  className="p-2 rounded text-sm bg-blue-600 dark:bg-blue-800 border border-blue-500 dark:border-blue-700 outline-none focus:ring-2 focus:ring-blue-300 text-white"
              >
                  <option value="">-- Change Status --</option>
                  {['Scheduled', 'In Progress', 'Completed', 'Overdue'].map(status => (
                      <option key={status} value={status}>{status}</option>
                  ))}
              </select>

              <select
                  value={bulkEditAssignee}
                  onChange={(e) => setBulkEditAssignee(e.target.value)}
                  className="p-2 rounded text-sm bg-blue-600 dark:bg-blue-800 border border-blue-500 dark:border-blue-700 outline-none focus:ring-2 focus:ring-blue-300 text-white"
              >
                  <option value="">-- Reassign To --</option>
                  {technicians.map(tech => (
                      <option key={tech} value={tech}>{tech}</option>
                  ))}
              </select>

              <button
                  onClick={handleBulkUpdate}
                  disabled={!bulkEditStatus && !bulkEditAssignee}
                  className="flex items-center gap-2 bg-white text-blue-700 px-4 py-2 rounded-lg font-bold hover:bg-blue-100 transition-colors disabled:opacity-50 text-sm"
              >
                  <Check size={18} /> Apply
              </button>

              <button
                  onClick={() => setSelectedTaskIds(new Set())}
                  className="p-2 text-white/80 hover:text-white rounded-full"
                  title="Clear Selection"
              >
                  <X size={20} />
              </button>
          </div>
      )}
    </div>
  );
};

export default PMPView;