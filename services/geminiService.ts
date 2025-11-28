
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ReportData, ComplianceAuditResult } from "../types";
import { decryptData } from "../utils/security";

const getApiKey = async (): Promise<string | undefined> => {
  // Prioritize the key set in the UI (LocalStorage), fallback to env var
  const storedKey = localStorage.getItem('gemini_api_key');
  if (storedKey) {
    const decrypted = await decryptData(storedKey);
    if (decrypted) return decrypted;
  }
  return process.env.API_KEY;
};

// --- Helper: Format Grounding Sources ---
const appendGroundingSources = (response: any): string => {
  let text = response.text || "";
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  
  if (chunks && chunks.length > 0) {
    const uniqueLinks = new Map();
    chunks.forEach((c: any) => {
      if (c.web?.uri && c.web?.title) {
        uniqueLinks.set(c.web.uri, c.web.title);
      }
    });

    if (uniqueLinks.size > 0) {
      text += "\n\n---\n**Online References & Sources:**\n";
      uniqueLinks.forEach((title, uri) => {
        text += `- [${title}](${uri})\n`;
      });
    }
  }
  return text;
};

// --- APP KNOWLEDGE BASE (The Manual) ---
const APP_MANUAL = `
**Application Name:** Helpdesk Daily Report Pro
**Core Features:**
1. **Dashboard:** View real-time KPIs (Completion Rate, Pending, Safety Incidents). Features an "AI Briefing" button.
2. **Employees:** Track technician performance. Features "AI Performance Review".
3. **Compliance:** ISO 41001 & OSHA auditing. Features "Run New Audit" and "Generate Safety Lesson".
4. **Report Editor:** Excel-like grid for entering Daily Tickets (Main, Collab, Pending, Projects).
   - *Shortcuts:* Double-click a "Ticket Number" cell to see details.
   - *Status Colors:* Green (Closed), Blue (Scheduled), Yellow (On Hold), Red (Critical).
   - *Printing:* Click "Export PDF" or "Preview" to generate the daily report.
5. **Database Studio:** Advanced SQL management.
   - *Restricted Access:* Requires "Admin" authentication.
   - *Features:* SQL Runner, Excel Import, JSON Backup.
   - *AI Agent:* Can write SQL to DELETE or UPDATE rows.
6. **Settings (Hidden):** Triple-click the "Helpdesk Pro" logo in the top-left to open.
   - Configure: Gemini API Key, Supabase Cloud Sync.

**Common Troubleshooting:**
- *Sync Issues:* Check Supabase URL/Key in Settings. Ensure internet connection.
- *AI Errors:* Check Gemini API Key. Ensure it is a valid paid/free tier key from Google AI Studio.
- *Printing:* Use Landscape mode for wide tables.
- *Importing:* Use the CSV Template provided in the Database view.
`;

export const validateGeminiApiKey = async (key: string): Promise<boolean> => {
  try {
    if (!key) return false;
    const ai = new GoogleGenAI({ apiKey: key });
    // Minimal token request to verify connectivity
    await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "ping",
    });
    return true;
  } catch (error) {
    console.error("Gemini Validation Failed:", error);
    return false;
  }
};

export const analyzeReport = async (data: ReportData): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) {
      return "Error: API Key is missing. Please configure it in the hidden AI Settings menu (Triple click the logo).";
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are a Senior IT Manager reviewing the daily helpdesk report.
      
      **Report Context:**
      - Date: ${data.date}
      - Timeframe: Daily Report
      
      **Report Data (JSON):**
      ${JSON.stringify(data, null, 2)}
      
      **Online Intelligence Instructions:**
      You have access to Google Search.
      1. If there are "Network", "ISP", or "Vendor" related tickets (e.g. Microsoft, AWS, Unifi), SEARCH ONLINE to see if there were reported outages in the region on ${data.date}. Mention this context if found.
      2. If there are specific error codes or security threats mentioned, briefly verify their severity online.

      Please provide a professional summary report in Markdown format that includes:
      1. **Executive Summary**: A brief overview of the performance on ${data.date}.
      2. **External Context**: (Only if relevant) Mention if external outages (verified via Search) impacted the helpdesk today.
      3. **Key Metrics**: Total tickets closed, pending, and total work hours logged.
      4. **Technician Performance**: Highlight who has the highest workload or completed the most tasks.
      5. **Critical Issues**: Identify any tickets with 'Critical' or 'High' priority, long "Ticket Age Hours", or high priority (Escalation).
      6. **Recommendations**: Suggest actions for the "Pending" or "On-Hold" tickets.

      Keep it concise, professional, and formatted for easy reading.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // Enable Auto Learn / Grounding
      }
    });

    return appendGroundingSources(response);
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "An error occurred while analyzing the report with Gemini.";
  }
};

export const generateDashboardInsights = async (metrics: any, chartData: any[], technicianData: any[], timeframeDescription: string): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing. Please configure it in the AI Settings menu.";

    const ai = new GoogleGenAI({ apiKey });
    
    const prompt = `
      You are a Chief Operations Officer (COO) analyzing the Helpdesk Executive Dashboard.
      
      Timeframe Analysis: ${timeframeDescription.toUpperCase()}
      
      Key Performance Indicators (KPIs):
      ${JSON.stringify(metrics, null, 2)}
      
      Trend/Breakdown Data (Time Series):
      ${JSON.stringify(chartData, null, 2)}

      Technician Performance Data (Pivot):
      ${JSON.stringify(technicianData, null, 2)}
      
      Please provide a high-level strategic executive briefing in Markdown format. 
      Focus on business impact, efficiency, resource allocation, and risk.
      
      Structure:
      1. **Executive Summary**: One paragraph summary of performance for the period ${timeframeDescription}.
      2. **Trend Analysis**: Interpret the chart data. Is workload increasing or decreasing? Are we resolving tickets faster than they come in?
      3. **Resource & Team Performance**: Analyze the technician data. Who is over-performing or overburdened? Are there specific skills bottlenecks?
      4. **Risk Assessment**: Analyze the Safety Incidents count (${metrics.totalIncidents}) and Critical issues.
      5. **Strategic Action Plan**: 3 concrete, actionable recommendations for the management team regarding process improvements or staffing adjustments.
    `;

    // Using gemini-3-pro-preview for complex reasoning tasks
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
    });

    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Gemini Dashboard Error:", error);
    return "Error generating dashboard insights.";
  }
};

export const performComplianceAudit = async (data: any, timeframe: string): Promise<ComplianceAuditResult | null> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) {
      alert("API Key is missing. Configure in AI Settings.");
      return null;
    }

    const ai = new GoogleGenAI({ apiKey });

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        overallScore: { type: Type.INTEGER, description: "Compliance score from 0 to 100 based on findings." },
        riskLevel: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
        summary: { type: Type.STRING, description: "A brief executive summary of the audit findings." },
        matrix: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              standard: { type: Type.STRING, description: "e.g., ISO 41001, OSHA 1910, SMART" },
              clause: { type: Type.STRING, description: "Specific clause or requirement name" },
              status: { type: Type.STRING, enum: ["Pass", "Fail", "Warn"] },
              findings: { type: Type.STRING, description: "Brief explanation of the status" }
            },
            required: ["standard", "clause", "status", "findings"]
          }
        },
        hazards: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of specific safety hazards identified in the tickets"
        },
        actions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, enum: ["Process", "Prevention", "Training"] },
              action: { type: Type.STRING, description: "Concrete recommended action" },
              priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
            },
            required: ["category", "action", "priority"]
          }
        }
      },
      required: ["overallScore", "riskLevel", "summary", "matrix", "hazards", "actions"]
    };

    const prompt = `
      You are a Lead Compliance Auditor (ISO 41001 & OSHA Certified).
      Perform a comprehensive compliance audit on the provided Helpdesk Ticket Data for: ${timeframe}.
      
      Data Sample:
      ${JSON.stringify(data, null, 2)}

      Evaluate against:
      1. ISO 41001 (Facility Management) - Ops control, contractor coordination.
      2. OSHA 1910 (General Safety) - Hazards, slip/trip, fire safety.
      3. SMART Goals - Are ticket descriptions specific and durations measurable?

      Return the result in the specified JSON format. 
      Be strict with scoring. If safety hazards (fire, leak, electrical) are pending > 24 hours, score is below 70 and Risk is High.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      // Augment actions with IDs for React state
      parsed.actions = parsed.actions.map((a: any) => ({ ...a, id: Math.random().toString(36).substring(7), completed: false }));
      return {
        id: Math.random().toString(36).substring(7),
        auditDate: new Date().toISOString(),
        timeframe,
        ...parsed
      };
    }
    return null;

  } catch (error) {
    console.error("Gemini Compliance Error:", error);
    return null;
  }
};

export const generateSafetyLesson = async (hazards: string[]): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing.";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are a Safety Training Officer.
      Based on the following identified hazards in our facility: ${JSON.stringify(hazards)},
      
      Create a "Safety Toolbox Talk" lesson in Markdown format.
      
      Structure:
      1. **Topic Title**: Catchy title related to the main hazard (or General Safety if none).
      2. **The Risk**: Briefly explain why this is dangerous.
      3. **Key Safety Tips**: 3-5 bullet points on how to prevent this.
      4. **Discussion Question**: A question to ask the team to ensure understanding.
      5. **Quick Quiz**: A single multiple choice question with the answer hidden at the bottom.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "No lesson generated.";
  } catch (error) {
    console.error("Gemini Safety Lesson Error:", error);
    return "Error generating safety lesson.";
  }
};

export const generateStrategicAdvice = async (auditSummary: any): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing.";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are a Senior Facility Management Consultant.
      Review this recent Compliance Audit summary:
      
      Score: ${auditSummary.overallScore}
      Risk: ${auditSummary.riskLevel}
      Hazards: ${JSON.stringify(auditSummary.hazards)}
      Summary: ${auditSummary.summary}

      Provide "Strategic Improvements" for the Compliance Audit Manager page/process itself or the facility management system.
      Focus on **Process Optimization**, **Systemic Changes**, and **Training Needs**, not just fixing individual tickets.
      
      Format as Markdown.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Using Pro for better strategic advice
      contents: prompt,
    });

    return response.text || "No advice generated.";
  } catch (error) {
    console.error("Gemini Strategy Error:", error);
    return "Error generating strategic advice.";
  }
};

export const analyzeEmployeePerformance = async (employeeName: string, metrics: any, ticketSample: any[]): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing.";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are an HR & Operations Performance Analyst.
      Conduct a performance review for the employee: **${employeeName}**.

      **Performance Metrics:**
      ${JSON.stringify(metrics, null, 2)}

      **Recent Work History (Sample Tickets):**
      ${JSON.stringify(ticketSample.slice(0, 15), null, 2)}

      Provide a structured evaluation in Markdown:
      
      ### Performance Summary
      A brief paragraph evaluating ${employeeName}'s overall contribution and efficiency.
      
      ### Strengths
      *   [Point 1]
      *   [Point 2]
      
      ### Areas for Improvement
      *   [Point 1]
      *   [Point 2]
      
      ### Training & Development
      Suggest specific technical or soft skills training based on the ticket types handled.

      ### Rating
      Give a score out of 10 based on volume, completion rate, and complexity.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "No evaluation generated.";
  } catch (error) {
    console.error("Gemini Employee Analysis Error:", error);
    return "Error analyzing employee performance.";
  }
};

export const queryHelpdeskData = async (query: string, dataContext: any): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing. Please check settings.";

    const ai = new GoogleGenAI({ apiKey });

    // Using gemini-2.5-flash for high throughput and large context window
    const prompt = `
      You are the AI Data Analyst for Helpdesk Pro.
      
      **Capabilities:**
      1. **Internal Data:** Analyze the provided Helpdesk Reports JSON below.
      2. **Auto Learn Online:** You have access to Google Search. Use it to find technical solutions, latest industry standards (ISO/OSHA), or verify vendor outages if the user's question requires external knowledge not found in the JSON.

      **Data Context (Helpdesk Reports):**
      ${JSON.stringify(dataContext)}

      **User Question:** "${query}"

      **Instructions:**
      1. If the user asks about ticket stats (counts, names, dates), primarily use the Internal Data.
      2. If the user asks a technical question (e.g. "How to fix error X", "Latest standard for electrical safety"), use Google Search.
      3. If the answer requires calculation, perform it accurately.
      4. Format your response with Markdown (bold, lists, tables).
      5. If you use Google Search to find a solution, mention it in the response.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // Enable Search Grounding
      }
    });

    return appendGroundingSources(response);

  } catch (error) {
    console.error("Gemini Query Error:", error);
    return "Error processing your query.";
  }
};

export const suggestTicketAssignment = async (
  ticket: { item: string; category: string; priority: string; description: string },
  technicians: { name: string; load: number; }[]
): Promise<{ assignee: string; reasoning: string } | null> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return null;

    const ai = new GoogleGenAI({ apiKey });

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        assignee: { type: Type.STRING, description: "The exact name of the selected technician." },
        reasoning: { type: Type.STRING, description: "A short explanation (1 sentence) for this assignment." },
      },
      required: ["assignee", "reasoning"]
    };

    const prompt = `
      You are a Helpdesk Dispatcher. Assign this ticket to the most suitable technician.
      
      **New Ticket:**
      - Subject: ${ticket.item}
      - Category: ${ticket.category}
      - Priority: ${ticket.priority}
      - Details: ${ticket.description}

      **Current Team Workload (Active Tickets):**
      ${JSON.stringify(technicians)}

      **Rules:**
      1. Prefer technicians with lower workload (load).
      2. If the ticket mentions specific keywords (e.g. "Network", "Wifi"), try to assign to a technician who handles that if inferred from context (or just load balance if unknown).
      3. If Priority is Critical, assign to the person with the lowest load immediately.
      
      Return the assignee name exactly as listed.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;

  } catch (error) {
    console.error("AI Assignment Error:", error);
    return null;
  }
};

// --- WHATSAPP BUSINESS AI PARSER ---
export const parseWhatsAppMessage = async (message: string, technicians: string[] = []): Promise<any | null> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return null;

    const ai = new GoogleGenAI({ apiKey });

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        item: { type: Type.STRING, description: "Brief summary of the issue (e.g., 'Leaking AC in Room 202')" },
        requester: { type: Type.STRING, description: "Name of the person reporting the issue, if available. Otherwise 'WhatsApp User'." },
        priority: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"], description: "Urgency based on keywords like 'emergency', 'fire', 'spark', 'flood'." },
        category: { type: Type.STRING, enum: ["Helpdesk", "Networking", "Facilities", "Vendor"], description: "Best fit team based on the issue type." },
        assignee: { type: Type.STRING, description: "The technician assigned to this task, if mentioned or inferred." },
        description: { type: Type.STRING, description: "The full original message plus any inferred details." }
      },
      required: ["item", "priority", "category", "description"]
    };

    const techListString = technicians.length > 0 ? `Available Technicians: ${technicians.join(', ')}.` : "";

    const prompt = `
      You are an AI Helpdesk Agent integration for WhatsApp Business.
      
      Analyze the following incoming WhatsApp message and extract the ticket details.
      ${techListString}
      
      **Incoming Message:** "${message}"
      
      **Rules:**
      - If it mentions water, fire, electricity, or 'urgent', Priority is High or Critical.
      - If it mentions wifi, internet, or server, Category is Networking.
      - If it mentions AC, lights, plumbing, or furniture, Category is Facilities.
      - Infer a concise 'item' subject line.
      - If a technician from the available list is mentioned or requested, set 'assignee'. Otherwise leave empty.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;

  } catch (error) {
    console.error("WhatsApp AI Error:", error);
    return null;
  }
};

// --- CUSTOMER SERVICE (SYSTEM SUPPORT) AGENT ---
export const askSystemSupport = async (query: string): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing.";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are the **Helpdesk Pro Customer Service Agent**.
      Your job is to help the user navigate the application, troubleshoot issues, and explain features.
      
      **APP MANUAL (Internal Knowledge Base):**
      ${APP_MANUAL}

      **User Question:** "${query}"

      **Instructions:**
      1. Answer the user's question specifically based on the App Manual.
      2. If they ask "How do I...", give step-by-step instructions.
      3. If they ask about specific data (e.g., "How many tickets?"), politely tell them to switch to "Data Analyst" mode or check the Dashboard.
      4. Be friendly, helpful, and concise.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "I couldn't find an answer in the manual.";

  } catch (error) {
    return "Support system currently unavailable.";
  }
};

export const askDatabaseManager = async (query: string, schemaSummary: string): Promise<string> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) return "Error: API Key is missing.";

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      You are the AI Database Manager (DBA) for Helpdesk Pro.
      Your role is to help the user manage their data efficiently through SQL.

      **Database Schema:**
      ${schemaSummary}

      **User Request:** "${query}"

      **Supported SQL Commands (Strict Custom Parser):**
      The internal SQL engine is simplified. You MUST follow these formats exactly. Do not use aliases (AS), joins, or complex subqueries.

      1. **SELECT**: 
         \`SELECT * FROM [table] WHERE [col] [op] '[val]' ORDER BY [col] [ASC|DESC] LIMIT [n]\`
         - Supported operators: =, !=, LIKE
         - LIKE supports % wildcards.
         - You can omit WHERE, ORDER BY, or LIMIT.
      
      2. **DELETE**:
         \`DELETE FROM [table] WHERE id = '[uuid]'\`
         - **CRITICAL**: You can ONLY delete by 'id'. 
         - If the user asks to delete by Ticket Number (e.g. "Delete ticket INC-1001"), do NOT write a DELETE statement immediately. Instead, write a SELECT statement to find the ID for that ticket number, and tell the user to run the DELETE command with the specific ID found.

      3. **UPDATE**:
         \`UPDATE [table] SET [col] = '[val]' WHERE id = '[uuid]'\`
         - You can only update one column at a time.
         - You must use 'id' for the WHERE clause.
         - Value must be in single quotes.

      **Instructions:**
      1. Analyze the schema to find the correct table and column names.
      2. If the user asks for information, write a valid SELECT statement.
      3. If the user wants to modify data, provide the appropriate UPDATE or DELETE statement *if the ID is explicitly provided*. If not, provide a SELECT statement to help them find the ID first.
      4. Wrap the SQL in a code block like \`\`\`sql ... \`\`\`.
      5. Provide a helpful text explanation before or after the code block.

      **Example Responses:**
      User: "Find the ticket INC-2025."
      Response: "Here is the query to find that ticket: \`\`\`sql SELECT * FROM main_tickets WHERE ticketNumber = 'INC-2025' \`\`\`"

      User: "Update ticket status to Closed for ID abc-123."
      Response: "I have generated the update command. \`\`\`sql UPDATE main_tickets SET status = 'Closed' WHERE id = 'abc-123' \`\`\`"
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return response.text || "I couldn't generate a response.";

  } catch (error) {
    console.error("Gemini DBA Error:", error);
    return "Error contacting AI Database Manager.";
  }
};

export const validateDataMerge = async (diffSummary: string): Promise<string> => {
    try {
        const apiKey = await getApiKey();
        if (!apiKey) return "Error: API Key missing.";

        const ai = new GoogleGenAI({ apiKey });

        const prompt = `
          You are a Data Integrity Officer. We are about to merge imported data into our historical database.
          Review the following summary of changes:

          ${diffSummary}

          **Instructions:**
          1. Analyze if there are any risky overwrites (e.g., 'Closed' tickets becoming 'Pending' again).
          2. Check for potential data loss or duplication anomalies.
          3. Verdict: Start with "Status: GREEN" (Safe), "Status: YELLOW" (Warning), or "Status: RED" (Critical Risk).
          4. Provide a 1-sentence explanation.
        `;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
        });

        return response.text || "Analysis failed.";

    } catch (e) {
        return "AI Validation unavailable.";
    }
}

const generateId = () => Math.random().toString(36).substring(2, 9);

export const parseImageToReport = async (base64Image: string): Promise<ReportData | null> => {
  try {
    const apiKey = await getApiKey();
    if (!apiKey) {
      console.error("API Key is missing");
      alert("Please configure your API Key in AI Settings first.");
      return null;
    }

    const ai = new GoogleGenAI({ apiKey });

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        date: { type: Type.STRING, description: "The date of the report found in the header." },
        mainTickets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              no: { type: Type.STRING },
              item: { type: Type.STRING },
              ticketNumber: { type: Type.STRING },
              createdBy: { type: Type.STRING },
              duration: { type: Type.STRING },
              assignee: { type: Type.STRING },
              status: { type: Type.STRING },
              priority: { type: Type.STRING },
              team: { type: Type.STRING },
              ticketAgeHours: { type: Type.STRING },
              escalation: { type: Type.STRING },
              remarks: { type: Type.STRING },
            },
          },
        },
        collabTickets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              no: { type: Type.STRING },
              item: { type: Type.STRING },
              ticketNumber: { type: Type.STRING },
              createdBy: { type: Type.STRING },
              duration: { type: Type.STRING },
              collab: { type: Type.STRING },
              status: { type: Type.STRING },
              priority: { type: Type.STRING },
              team: { type: Type.STRING },
              ticketAgeHours: { type: Type.STRING },
              assignee: { type: Type.STRING },
              escalation: { type: Type.STRING },
              remarks: { type: Type.STRING },
            },
          },
        },
        pendingTickets: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              createdOn: { type: Type.STRING },
              item: { type: Type.STRING },
              ticketNumber: { type: Type.STRING },
              createdBy: { type: Type.STRING },
              duration: { type: Type.STRING },
              assignee: { type: Type.STRING },
              status: { type: Type.STRING },
              priority: { type: Type.STRING },
              team: { type: Type.STRING },
              ticketAgeHours: { type: Type.STRING },
              escalation: { type: Type.STRING },
              remarks: { type: Type.STRING },
            },
          },
        },
        techTeamMetrics: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              open: { type: Type.STRING },
              inProgress: { type: Type.STRING },
              onHold: { type: Type.STRING },
              scheduled: { type: Type.STRING },
              resolved: { type: Type.STRING },
              closed: { type: Type.STRING },
              totalTickets: { type: Type.STRING },
              totalWorkHours: { type: Type.STRING },
            },
          },
        },
        upcomingProjects: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              item: { type: Type.STRING },
              ticketNumber: { type: Type.STRING },
              duration: { type: Type.STRING },
              assignee: { type: Type.STRING },
              status: { type: Type.STRING },
              team: { type: Type.STRING },
              ticketAgeHours: { type: Type.STRING },
              escalation: { type: Type.STRING },
              deadline: { type: Type.STRING },
              dueDate: { type: Type.STRING },
              remarks: { type: Type.STRING },
            },
          },
        },
      },
      required: ["mainTickets", "collabTickets", "pendingTickets", "techTeamMetrics", "upcomingProjects"]
    };

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: "Extract data from this Helpdesk Daily Report image into the specified JSON structure. Be precise with text and numbers. If a field is empty, use an empty string. Maintain the exact order of rows from the image." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      const parsed = JSON.parse(response.text) as Partial<ReportData>;
      
      // Post-process to ensure IDs exist for React keys
      return {
        date: parsed.date || "",
        mainTickets: (parsed.mainTickets || []).map(t => ({ ...t, id: generateId() })) as any,
        collabTickets: (parsed.collabTickets || []).map(t => ({ ...t, id: generateId() })) as any,
        pendingTickets: (parsed.pendingTickets || []).map(t => ({ ...t, id: generateId() })) as any,
        techTeamMetrics: (parsed.techTeamMetrics || []).map(t => ({ ...t, id: generateId() })) as any,
        upcomingProjects: (parsed.upcomingProjects || []).map(t => ({ ...t, id: generateId() })) as any,
      };
    }
    
    return null;

  } catch (error) {
    console.error("Gemini OCR Error:", error);
    return null;
  }
};
