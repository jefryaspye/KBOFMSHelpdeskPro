# Helpdesk Daily Report Pro

A specific, high-performance facility management and helpdesk reporting application designed for offline-first environments with optional cloud synchronization. It combines Excel-like data entry with advanced AI analytics, compliance auditing, and SQL database management.

## 🚀 Key Features

### 📝 Dynamic Work Order Form (New!)
*   **PDF-like Layout:** A new "Work Orders" view that mimics a professional QWeb/PDF form.
*   **Dynamic Editing:** Edit all fields directly, including client details and line items.
*   **Excel-like Table:** Add or remove line items on the fly, with automatic calculation of totals, subtotals, and taxes.
*   **Print-Ready:** Designed for easy printing to create physical copies of work orders.

### 📊 Executive Dashboard
*   **Real-time KPIs:** Track total tickets, completion rates, work hours, and safety incidents.
*   **AI Briefings:** Generate strategic executive summaries using Google Gemini.
*   **Global Overview:** High-level status distribution and critical alerts.

### 📈 Operational Insights
*   **Dedicated Analytics:** Separate view for in-depth data analysis.
*   **4-Section Grid Layout:** View Technician Matrix, Productivity Trends, Workload Distribution, and Detailed Status Grouping simultaneously.
*   **Interactive Filtering:** Drill down by date range to identify bottlenecks and efficiency gaps.

### 👮 Compliance & Safety Center
*   **AI Audits:** Run comprehensive compliance audits against **ISO 41001** & **OSHA** standards.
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
| **Administrator** | `Admin` | `` | Full Access (Settings, Database, Edits) |
| **HR User** | `HR` | `` | View Only, Employee KPIs (No Database/Settings) |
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

## 🚀 Deployment

This application has both a web (React/Vite) and a desktop (Electron) component, each with a different deployment strategy for GitHub.

### 1. Deploying the Web Application to GitHub Pages

You can host the React frontend as a static website using GitHub Pages.

**Steps:**

1.  **Update `homepage` in `package.json`**:
    *   In `package.json`, locate the `homepage` field and replace `[YOUR_GITHUB_USERNAME]` with your actual GitHub username and `helpdesk-daily-report-pro` with your repository name.
    *   Example: ` "homepage": "https://jefrymohamadshah.github.io/helpdesk-daily-report-pro",`

2.  **Install `gh-pages`**:
    ```bash
    npm install gh-pages --save-dev
    ```

3.  **Run the deployment script**:
    ```bash
    npm run build
    npm run deploy
    ```
    This will build your React application and push the compiled static files to a new `gh-pages` branch in your repository.

4.  **Configure GitHub Pages**:
    *   Go to your GitHub repository settings.
    *   Navigate to the "Pages" section.
    *   Under "Build and deployment", select "Deploy from a branch".
    *   Choose `gh-pages` as your branch and `/ (root)` as your folder, then click "Save".
    *   Your web application should be live within a few minutes at the URL specified in your `homepage` field.

### 2. Managing the Electron Desktop Application on GitHub

The Electron application is a desktop app and cannot be hosted directly like a website. GitHub is used to store its source code and distribute compiled releases.

**Steps:**

1.  **Build the Executables Locally**:
    *   Run the distribution script:
        ```bash
        npm run dist
        ```
    *   This will create installer files (e.g., `.exe` for Windows, `.dmg` for macOS) in the `dist-electron` folder.

2.  **Create a GitHub Release**:
    *   Go to your GitHub repository.
    *   Click on "Releases" (usually on the right sidebar, or under "Code" tab).
    *   Click "Draft a new release".
    *   Choose a new tag (e.g., `v1.0.0`) and provide a title and description for your release.
    *   **Drag and drop the generated executable files (from `dist-electron`) into the "Attach binaries by dragging & dropping or selecting them" box.**
    *   Publish the release.

3.  **Users Download and Install**:
    *   Users can then go to your GitHub Releases page, download the appropriate installer for their operating system, and install the desktop application.

---

## 📄 Credits
Facilitated by Tc.JefryMohamadshah.