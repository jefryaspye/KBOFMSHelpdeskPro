
import { SiemLog } from '../types';

const generateId = () => Math.random().toString(36).substring(2, 9);

// Helper to get a date shifted by hours from now
const getDate = (hoursAgo: number): Date => {
  const date = new Date();
  date.setHours(date.getHours() - hoursAgo);
  return date;
};

export const SIEM_SEED_DATA: SiemLog[] = [
  {
    id: generateId(),
    timestamp: getDate(0.1),
    severity: 'Critical',
    sourceIp: '103.22.11.5',
    eventType: 'Malware Detected',
    description: 'Ransomware signature "WannaCry.v2" detected on host SRV-DB-01. File encryption activity initiated.',
  },
  {
    id: generateId(),
    timestamp: getDate(0.2),
    severity: 'High',
    sourceIp: '192.168.1.105',
    eventType: 'Anomalous Activity',
    description: 'Unusual outbound traffic to C2 server detected from workstation JEF-PC.',
  },
  {
    id: generateId(),
    timestamp: getDate(0.3),
    severity: 'High',
    sourceIp: '45.12.5.112',
    eventType: 'Login Failure',
    description: 'Multiple failed login attempts (x15) for user "admin" from same IP.',
  },
    {
    id: generateId(),
    timestamp: getDate(0.4),
    severity: 'Medium',
    sourceIp: '172.16.0.5',
    eventType: 'Permission Change',
    description: 'User "Syawal" granted elevated privileges on file server FS-02.',
  },
  {
    id: generateId(),
    timestamp: getDate(0.5),
    severity: 'Info',
    sourceIp: '192.168.1.201',
    eventType: 'Login Success',
    description: 'User "Ariff" successfully logged in to VPN.',
  },
  {
    id: generateId(),
    timestamp: getDate(1),
    severity: 'Low',
    sourceIp: '203.11.22.5',
    eventType: 'Firewall Block',
    description: 'Blocked inbound port scan from external IP.',
  },
    {
    id: generateId(),
    timestamp: getDate(1.2),
    severity: 'Medium',
    sourceIp: '192.168.1.105',
    eventType: 'Policy Violation',
    description: 'USB device from an unapproved vendor was connected to workstation JEF-PC.',
  },
  {
    id: generateId(),
    timestamp: getDate(2),
    severity: 'High',
    sourceIp: '45.12.5.112',
    eventType: 'Login Failure',
    description: 'Multiple failed login attempts (x10) for user "admin" from same IP.',
  },
  {
    id: generateId(),
    timestamp: getDate(2.5),
    severity: 'Info',
    sourceIp: '192.168.1.203',
    eventType: 'Login Success',
    description: 'User "Syahmi" successfully logged in to VPN.',
  },
    {
    id: generateId(),
    timestamp: getDate(3),
    severity: 'Low',
    sourceIp: '8.8.8.8',
    eventType: 'System Update',
    description: 'Firewall firmware updated to v2.3.1 successfully.',
  },
];
