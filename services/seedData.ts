
import { ReportData } from '../types';

export const SEED_DATA: Record<string, ReportData> = {
  "2025-11-26": {
    "date": "27/11/2025",
    "mainTickets": [
      {
        "id": "geeuxqs",
        "no": "1",
        "item": "Printer Jam",
        "ticketNumber": "INC-1001",
        "createdBy": "System",
        "duration": "15 Minutes",
        "assignee": "Jefry",
        "status": "Closed",
        "priority": "Low",
        "team": "Helpdesk",
        "ticketAgeHours": "0.5",
        "escalation": "No",
        "remarks": "Cleared paper path."
      },
      {
        "id": "u9jlw3v",
        "no": "2",
        "item": "Access Card Failure",
        "ticketNumber": "INC-1003",
        "createdBy": "Security",
        "duration": "45 Minutes",
        "assignee": "Syawal",
        "status": "Resolved",
        "priority": "Medium",
        "team": "Facilities",
        "ticketAgeHours": "1",
        "escalation": "No",
        "remarks": "Reset controller."
      }
    ],
    "collabTickets": [
      {
        "id": "e1qzkts",
        "no": "1",
        "item": "HVAC Maintenance",
        "ticketNumber": "WO-500",
        "createdBy": "Vendor",
        "duration": "4 Hours",
        "collab": "Daikin",
        "assignee": "Syawal",
        "status": "Open",
        "priority": "Medium",
        "team": "Facilities",
        "ticketAgeHours": "4",
        "escalation": "No",
        "remarks": "Vendor on site."
      }
    ],
    "pendingTickets": [
      {
        "id": "micmcaq",
        "createdOn": "27/11/2025",
        "item": "Wifi Access Point Down",
        "ticketNumber": "INC-1002",
        "createdBy": "Admin",
        "duration": "",
        "assignee": "Ariff",
        "status": "In Progress",
        "priority": "High",
        "team": "Networking",
        "ticketAgeHours": "2",
        "escalation": "Yes",
        "remarks": "Investigating switch port."
      }
    ],
    "techTeamMetrics": [
      {
        "id": "dd80f5c",
        "name": "Ariff",
        "open": "-",
        "inProgress": "1",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "-",
        "totalTickets": "1",
        "totalWorkHours": "-",
        "avgResolutionTime": "-"
      },
      {
        "id": "mu83ohi",
        "name": "Jefry",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "0h 15m",
        "avgResolutionTime": "15m"
      },
      {
        "id": "8tlvdho",
        "name": "Syawal",
        "open": "1",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "1",
        "closed": "-",
        "totalTickets": "2",
        "totalWorkHours": "4h 45m",
        "avgResolutionTime": "45m"
      }
    ],
    "upcomingProjects": []
  },
  "2025-11-25": {
    "date": "26/11/2025",
    "mainTickets": [
      {
        "id": "chinlsj",
        "no": "1",
        "item": "Monitor Flicker",
        "ticketNumber": "INC-0998",
        "createdBy": "User",
        "duration": "30 Minutes",
        "assignee": "Syahmi",
        "status": "Closed",
        "priority": "Medium",
        "team": "Helpdesk",
        "ticketAgeHours": "1",
        "escalation": "No",
        "remarks": "Replaced HDMI cable."
      },
      {
        "id": "1bbekkb",
        "no": "2",
        "item": "Email Sync Issue",
        "ticketNumber": "INC-0999",
        "createdBy": "User",
        "duration": "1 Hour",
        "assignee": "Ariff",
        "status": "Closed",
        "priority": "Low",
        "team": "Helpdesk",
        "ticketAgeHours": "1.5",
        "escalation": "No",
        "remarks": "Reconfigured profile."
      }
    ],
    "collabTickets": [],
    "pendingTickets": [
      {
        "id": "u9ihoy9",
        "createdOn": "26/11/2025",
        "item": "Server Maintenance",
        "ticketNumber": "CHG-001",
        "createdBy": "System",
        "duration": "",
        "assignee": "Syawal",
        "status": "Scheduled",
        "priority": "Medium",
        "team": "Facilities",
        "ticketAgeHours": "24",
        "escalation": "No",
        "remarks": "Scheduled for weekend."
      }
    ],
    "techTeamMetrics": [
      {
        "id": "yujzehg",
        "name": "Syahmi",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "30m",
        "avgResolutionTime": "30m"
      },
      {
        "id": "hd809cf",
        "name": "Ariff",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "1h",
        "avgResolutionTime": "1h"
      },
      {
        "id": "j8h3apw",
        "name": "Syawal",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "1",
        "resolved": "-",
        "closed": "-",
        "totalTickets": "1",
        "totalWorkHours": "-",
        "avgResolutionTime": "-"
      }
    ],
    "upcomingProjects": []
  },
  "2025-11-24": {
    "date": "25/11/2025",
    "mainTickets": [
      {
        "id": "shghoqa",
        "no": "1",
        "item": "Leaking Pipe L4",
        "ticketNumber": "INC-0990",
        "createdBy": "Cleaner",
        "duration": "2 Hours",
        "assignee": "Syawal",
        "status": "Closed",
        "priority": "Critical",
        "team": "Facilities",
        "ticketAgeHours": "2",
        "escalation": "Yes",
        "remarks": "Fixed leak and cleaned area."
      }
    ],
    "collabTickets": [],
    "pendingTickets": [],
    "techTeamMetrics": [
      {
        "id": "pdfd0le",
        "name": "Syawal",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "2h",
        "avgResolutionTime": "2h"
      }
    ],
    "upcomingProjects": [
      {
        "id": "ml9d0yz",
        "date": "25/11/2025",
        "item": "Office Renovation",
        "ticketNumber": "PRJ-2025",
        "duration": "",
        "assignee": "Jefry",
        "status": "Planning",
        "team": "Management",
        "ticketAgeHours": "-",
        "escalation": "-",
        "deadline": "01/12/2025",
        "dueDate": "15/12/2025",
        "remarks": "Initial meeting."
      }
    ]
  },
  "2025-10-23": {
    "date": "23/10/2025",
    "mainTickets": [
      {
        "id": "cxequav",
        "item": "L7-Prod1-Light",
        "ticketNumber": "2295",
        "createdBy": "Jefry",
        "duration": "0.17",
        "assignee": "Jefry",
        "status": "Closed",
        "priority": "Low",
        "team": "KBO Facility Management Services Sdn Bhd",
        "remarks": "",
        "ticketAgeHours": "",
        "escalation": "",
        "no": "1"
      },
      {
        "id": "t614zls",
        "item": "L6-MainEntrance-Door",
        "ticketNumber": "2296",
        "createdBy": "Jefry",
        "duration": "0.63",
        "assignee": "Jefry",
        "status": "Closed",
        "priority": "Medium",
        "team": "KBO Facility Management Services Sdn Bhd",
        "remarks": "",
        "ticketAgeHours": "",
        "escalation": "",
        "no": "2"
      }
    ],
    "collabTickets": [],
    "pendingTickets": [],
    "techTeamMetrics": [
      {
        "id": "to0f8e8",
        "name": "Jefry",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "2",
        "totalTickets": "2",
        "totalWorkHours": "-",
        "avgResolutionTime": "-"
      }
    ],
    "upcomingProjects": []
  },
  "2025-10-01": {
    "date": "01/10/2025",
    "mainTickets": [
      {
        "id": "mh4a284",
        "item": "L7 - Prod 1 - Light Faulty",
        "ticketNumber": "2250",
        "createdBy": "Ariff Nordin",
        "duration": "0.63",
        "assignee": "Jefry",
        "status": "Closed",
        "priority": "Low",
        "team": "KBO Facility Management Services Sdn Bhd",
        "remarks": "",
        "ticketAgeHours": "",
        "escalation": "",
        "no": "1"
      }
    ],
    "collabTickets": [],
    "pendingTickets": [],
    "techTeamMetrics": [
      {
        "id": "fiijt61",
        "name": "Jefry",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "-",
        "avgResolutionTime": "-"
      }
    ],
    "upcomingProjects": []
  },
  "2025-09-29": {
    "date": "29/09/2025",
    "mainTickets": [
      {
        "id": "a65q148",
        "item": "L6 - Prod 1 - Chair Leg Broken",
        "ticketNumber": "2248",
        "createdBy": "Ariff Nordin",
        "duration": "0.17",
        "assignee": "Ariff Nordin",
        "status": "Closed",
        "priority": "Low",
        "team": "KBO Facility Management Services Sdn Bhd",
        "remarks": "",
        "ticketAgeHours": "",
        "escalation": "",
        "no": "2"
      }
    ],
    "collabTickets": [],
    "pendingTickets": [],
    "techTeamMetrics": [
      {
        "id": "vg9rlgu",
        "name": "Ariff Nordin",
        "open": "-",
        "inProgress": "-",
        "onHold": "-",
        "scheduled": "-",
        "resolved": "-",
        "closed": "1",
        "totalTickets": "1",
        "totalWorkHours": "-",
        "avgResolutionTime": "-"
      }
    ],
    "upcomingProjects": []
  },
  "2025-09-01": {
    "date": "01/09/2025",
    "mainTickets": [],
    "collabTickets": [],
    "pendingTickets": [
      {
        "id": "483njgv",
        "createdOn": "01/09/2025",
        "item": "L5 - Common Area - Walkaway Floor Crack",
        "ticketNumber": "2182",
        "createdBy": "Ariff Nordin",
        "duration": "0",
        "assignee": "Ariff Nordin",
        "status": "",
        "priority": "Low priority",
        "team": "Vendor & Purchasing",
        "ticketAgeHours": "1826",
        "escalation": "",
        "remarks": ""
      }
    ],
    "techTeamMetrics": [],
    "upcomingProjects": []
  }
};
