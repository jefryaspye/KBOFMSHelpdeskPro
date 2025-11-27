
# Helpdesk Daily Report Pro

A specific, high-performance facility management and helpdesk reporting application designed for offline-first environments with optional cloud synchronization. It combines Excel-like data entry with advanced AI analytics, compliance auditing, and SQL database management.

## 🚀 Key Features

### 📊 Executive Dashboard
*   **Real-time KPIs:** Track total tickets, completion rates, work hours, and safety incidents.
*   **AI Briefings:** Generate strategic executive summaries using Google Gemini Pro.
*   **Global Overview:** High-level status distribution and critical alerts.

### 📈 Operational Insights
*   **Dedicated Analytics:** Separate view for in-depth data analysis.
*   **4-Section Grid Layout:** View Technician Matrix, Productivity Trends, Workload Distribution, and Detailed Status Grouping simultaneously.
*   **Interactive Filtering:** Drill down by date range to identify bottlenecks and efficiency gaps.

### 👮 Compliance & Safety Center
*   **AI Audits:** Automated auditing against **ISO 41001** (Facility Management) and **OSHA** standards.
*   **Safety Learning:** AI-generated "Toolbox Talks" based on identified daily hazards.
*   **Strategic Advice:** Systemic process improvement recommendations.

### 👥 Employee Performance (KPIs)
*   **Individual Tracking:** Detailed breakdown of tickets closed, pending, and hours logged per technician.
*   **AI Reviews:** Automated performance evaluations highlighting strengths and training needs.

### 🤖 AI Data Analyst
*   **Chat Interface:** Query your entire helpdesk history using natural language (e.g., "Who resolved the most critical tickets last month?").

### 📝 Report Editor
*   **Excel-like Interface:** Fast data entry with status auto-formatting.
*   **PDF Export:** Pixel-perfect generation of the official "Helpdesk Daily Report" format.
*   **Ticket Lookup:** Instantly cross-reference ticket IDs across different sections with a double-click or search icon.

### 💾 Database Studio
*   **SQL Query Runner:** Run local SQL `SELECT` queries against your data.
*   **Table Browser:** Visual interface to browse internal tables (`main_tickets`, `collab_tickets`, etc.).
*   **Excel Import:** Intelligent mapping engine to import legacy CSV/XLSX data with duplicate detection.
*   **Cloud Sync:** Optional synchronization with Supabase for multi-device access.
*   **Backup/Restore:** Full JSON state management and SQL dump export.

---

## 🔐 Security & Access Control

The application features a secure login system with role-based access control:

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Administrator** | `Admin` | `KboFM@2025` | Full Access (Settings, Database, Edits) |
| **HR User** | `HR` | `HR@2025` | View Only, Employee KPIs (No Database/Settings) |
| **Demo User** | `Demo` | `Demo` | Read Only (No Saving/API usage) |

*   **Encryption:** API Keys and Cloud Credentials are encrypted using **AES-256 (GCM)** in the browser before storage.
*   **Watermarking:** Every session includes an invisible, encrypted digital signature for authenticity verification.
*   **Security Gate:** Sensitive areas like the Database require re-authentication.

---

## 🛠️ Installation & Setup

This project is built with **React**, **TypeScript**, **Vite**, and **Electron**.

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Development Mode
Starts the web server and the Electron desktop window.
```bash
npm run electron:dev
```

### 3. Build for Windows (.exe)
Generates a portable executable installer.
```bash
npm run dist
```
*Check the `dist-electron` folder for the output file.*

---

## ☁️ Cloud Configuration (Optional)

To enable cloud sync:
1.  Triple-click the **"Helpdesk Pro"** logo in the top-left corner to open the **Secret Settings**.
2.  Enter your **Google Gemini API Key** (Required for AI features).
3.  Enter your **Supabase URL** and **Anon Key** (Required for Cloud Sync).

---

## 📄 Credits
Facilitated by Tc.JefryMohamadshah.
