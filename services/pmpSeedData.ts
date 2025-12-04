
import { PmpTask } from '../types';

const generateId = () => Math.random().toString(36).substring(2, 9);

export const PMP_SEED_DATA: PmpTask[] = [
  {
    id: generateId(),
    taskName: 'HVAC Filter Cleaning & Inspection',
    assetId: 'HVAC-L7-01',
    frequency: 'Monthly',
    nextDueDate: '2025-12-01',
    assignedTo: 'Syawal Zainal',
    status: 'Scheduled',
    notes: 'Check filters for blockages, inspect coils, and verify thermostat calibration.',
    lastCompleted: '2025-11-01'
  },
  {
    id: generateId(),
    taskName: 'Fire Extinguisher Pressure Check',
    assetId: 'FE-ALL-LEVELS',
    frequency: 'Quarterly',
    nextDueDate: '2026-01-15',
    assignedTo: 'Ariff Nordin',
    status: 'Scheduled',
    notes: 'Visually inspect all fire extinguishers. Check pressure gauges and ensure tags are up to date.',
    lastCompleted: '2025-10-15'
  },
  {
    id: generateId(),
    taskName: 'UPS Battery Health Test',
    assetId: 'UPS-SRV-RACK-01',
    frequency: 'Annually',
    nextDueDate: '2026-06-30',
    assignedTo: 'Jefry',
    status: 'Scheduled',
    notes: 'Perform a full load test and check battery terminal integrity.',
    lastCompleted: '2025-06-30'
  },
    {
    id: generateId(),
    taskName: 'Elevator Maintenance & Safety Check',
    assetId: 'ELEV-LOBBY-01',
    frequency: 'Monthly',
    nextDueDate: '2025-11-25',
    assignedTo: 'Vendor',
    status: 'In Progress',
    notes: 'Scheduled service with KONE Elevator. Check call buttons and door sensors.',
    lastCompleted: '2025-10-25'
  },
  {
    id: generateId(),
    taskName: 'Emergency Lighting Test',
    assetId: 'LIGHT-EMG-ALL',
    frequency: 'Weekly',
    nextDueDate: '2025-11-24',
    assignedTo: 'Syahmi Azfar',
    status: 'Overdue',
    notes: '30-second function test for all emergency and exit lights.',
    lastCompleted: '2025-11-10'
  },
   {
    id: generateId(),
    taskName: 'Rooftop Water Tank Cleaning',
    assetId: 'WATER-TOWER-01',
    frequency: 'Annually',
    nextDueDate: '2026-03-01',
    assignedTo: 'Vendor',
    status: 'Scheduled',
    notes: 'Coordinate with external cleaning service.',
  },
];
