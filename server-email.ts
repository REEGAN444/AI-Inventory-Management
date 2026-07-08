import nodemailer from "nodemailer";
import { Product, Supplier } from "./src/types";
import { GoogleGenAI } from "@google/genai";

// SMTP parameters from environment variables
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587", 10);
// In Nodemailer, secure: true should ONLY be used for port 465 (implicit TLS).
// Ports 587 and 25 use STARTTLS (which is secure: false, upgraded dynamically).
const SMTP_SECURE = SMTP_PORT === 465;
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASSWORD = process.env.SMTP_PASSWORD || "";
// Set default sender to SMTP_USER to prevent "Sender address rejected" / spoofing blocks
const NOTIFICATION_SENDER = process.env.NOTIFICATION_SENDER || (SMTP_USER ? `"InventoryAI Alerts" <${SMTP_USER}>` : '"InventoryAI Alerts" <alerts@inventoryai.com>');
const NOTIFICATION_RECIPIENT = process.env.NOTIFICATION_RECIPIENT || "reeganrock81@gmail.com";

// Lazy initialize Gemini API client for smart email automation
let aiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          }
        }
      });
    }
  }
  return aiClient;
}

/**
 * Uses Gemini API to draft an intelligent stock level warning & replenishment suggestion
 */
async function generateAILowStockEmail(product: Product, supplier?: Supplier): Promise<{ subject: string; plainText: string; html: string }> {
  const prompt = `You are the Lead AI Operations & Supply Chain Advisor for InventoryAI.
We have detected that a product has reached or dropped below its critical safety threshold:
- Product Name: ${product.name}
- SKU: ${product.sku}
- Current Stock: ${product.stock} ${product.unit} (Safety Threshold: ${product.minStock} ${product.unit})
- Max Stock Capacity: ${product.maxStock} ${product.unit}
- Warehouse Location Bin: ${product.warehouseLocation}
${supplier ? `- Preferred Supplier: ${supplier.name} (Contact: ${supplier.contactName}, Email: ${supplier.email}, Payment Terms: ${supplier.paymentTerms})` : "- Preferred Supplier: None"}

Please draft a high-quality, professional, predictive replenishment recommendation email to the ERP Administrator.
Include:
1. An eye-catching subject line prefixed with "🧠 [AI Smart Alert]" and the product status.
2. A brief analysis of why this item's low-stock poses a risk (e.g., impact on order fulfillment, potential revenue losses, or shipping lead time considerations).
3. A specific, recommended reorder quantity to reach its max stock capacity.
4. A pre-written, highly professional supplier restock draft message that the administrator can copy and send directly.

Format your output strictly as a JSON object with three keys:
- "subject": string (the email subject line)
- "plainText": string (a clean, plaintext version of the email)
- "html": string (a gorgeous, modern, inline-styled HTML email that fits an premium enterprise design, featuring dark-slate borders, structured metric tables, a clean layout, a clear visual callout block for the ready-to-copy supplier draft, and signature footer).

Do not wrap the JSON in markdown blocks like \`\`\`json. Return only the raw JSON.`;

  const groqKey = process.env.NGROQ_API_KEY || process.env.GROQ_API_KEY;
  if (groqKey && groqKey !== "MY_GROQ_API_KEY" && groqKey !== "MY_NGROQ_API_KEY") {
    try {
      console.log("[AI EMAIL] Generating smart email via Groq API (Llama)...");
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${groqKey}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-specdec",
          messages: [
            { role: "system", content: "You are the Lead AI Operations & Supply Chain Advisor for InventoryAI. Always output valid JSON conforming to the requested schema. Return ONLY valid raw JSON." },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" },
          temperature: 0.7
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.choices && data.choices[0] && data.choices[0].message) {
          const rawText = data.choices[0].message.content || "";
          const parsed = JSON.parse(rawText.trim());
          if (parsed.subject && parsed.html) {
            return {
              subject: parsed.subject,
              plainText: parsed.plainText || parsed.subject,
              html: parsed.html
            };
          }
        }
      } else {
        const errText = await response.text();
        console.error("[AI EMAIL] Groq API returned error status:", response.status, errText);
      }
    } catch (err: any) {
      console.error("[AI EMAIL] Groq generation error, trying Gemini...", err);
    }
  }

  const ai = getGemini();
  if (!ai) {
    throw new Error("No configured LLM API (Groq/Gemini) keys available to generate AI Email.");
  }

  const response = await ai.models.generateContent({
    model: "gemini-1.5-flash",
    contents: [prompt],
    config: {
      responseMimeType: "application/json"
    }
  });

  const rawText = response.text || "";
  const data = JSON.parse(rawText.trim());
  if (!data.subject || !data.html) {
    throw new Error("Invalid output received from AI model.");
  }
  return {
    subject: data.subject,
    plainText: data.plainText || data.subject,
    html: data.html
  };
}


export interface EmailLogEntry {
  id: string;
  timestamp: string;
  to: string;
  subject: string;
  body: string;
  html?: string;
  status: "Sent" | "Failed";
  error?: string | null;
  type: "low_stock" | "test" | "replenishment";
  triggerProduct?: string;
}

export const emailLogs: EmailLogEntry[] = [
  {
    id: "EM001",
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    to: "admin@inventoryai.com",
    subject: "⚠️ CRITICAL LOW STOCK: iPhone 15 Pro Enterprise 256GB",
    body: "The inventory level for iPhone 15 Pro Enterprise 256GB has dropped to 0 units (Safety threshold: 10 units). Please check catalog.",
    status: "Sent",
    type: "low_stock",
    triggerProduct: "PROD02"
  }
];

export interface SMTPStatus {
  enabled: boolean;
  host: string;
  port: number;
  user: string;
  recipient: string;
  isRealSMTP: boolean;
}

export const smtpStatus: SMTPStatus = {
  enabled: SMTP_USER !== "" && SMTP_PASSWORD !== "",
  host: SMTP_HOST,
  port: SMTP_PORT,
  user: SMTP_USER || "(Demo Mode - Simulating Mail)",
  recipient: NOTIFICATION_RECIPIENT,
  isRealSMTP: SMTP_USER !== "" && SMTP_PASSWORD !== ""
};

// Create NodeMailer transport if credentials exist
function getTransporter() {
  if (SMTP_USER && SMTP_PASSWORD) {
    return nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD
      },
      tls: {
        rejectUnauthorized: false
      }
    });
  }
  return null;
}

/**
 * Sends a low-stock alert email to the configured recipient and logs the transaction.
 */
export async function sendLowStockAlert(product: Product, supplier?: Supplier, recipientEmail?: string): Promise<EmailLogEntry> {
  const targetRecipient = recipientEmail || NOTIFICATION_RECIPIENT;
  // Static Backup Layouts (to be used if Gemini is unavailable or errors out)
  let subject = `⚠️ ERP LOW STOCK WARNING: ${product.name} [SKU: ${product.sku}]`;
  
  let htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
      <div style="text-align: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 20px;">
        <span style="font-size: 28px;">⚠️</span>
        <h2 style="margin: 8px 0 0; color: #e11d48; font-size: 20px; font-weight: 700; letter-spacing: -0.025em;">CRITICAL LOW STOCK ALERT</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b; font-family: monospace;">InventoryAI ERP Suite • Auto-Notification</p>
      </div>
      
      <p style="font-size: 14px; line-height: 1.5; color: #334155;">
        Our real-time replenishment scanner has detected that a product has fallen to or below its defined safety stock threshold.
      </p>
      
      <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 4px 0; color: #64748b; font-weight: 600; width: 120px;">Product Name:</td>
            <td style="padding: 4px 0; color: #0f172a; font-weight: 700;">${product.name}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b; font-weight: 600;">SKU Number:</td>
            <td style="padding: 4px 0; color: #0f172a; font-family: monospace; font-weight: 600;">${product.sku}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b; font-weight: 600;">Current Stock:</td>
            <td style="padding: 4px 0; color: #e11d48; font-weight: 700; font-size: 15px;">${product.stock} ${product.unit}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b; font-weight: 600;">Min Threshold:</td>
            <td style="padding: 4px 0; color: #334155;">${product.minStock} ${product.unit}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b; font-weight: 600;">Storage Bin:</td>
            <td style="padding: 4px 0; color: #334155; font-family: monospace;">${product.warehouseLocation}</td>
          </tr>
        </table>
      </div>

      ${supplier ? `
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <h4 style="margin: 0 0 8px 0; color: #475569; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Recommended Supplier Contact</h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <tr>
            <td style="padding: 2px 0; color: #64748b; width: 120px;">Supplier Name:</td>
            <td style="padding: 2px 0; color: #334155; font-weight: 600;">${supplier.name}</td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #64748b;">Contact Representative:</td>
            <td style="padding: 2px 0; color: #334155;">${supplier.contactName}</td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #64748b;">Email Address:</td>
            <td style="padding: 2px 0; color: #0284c7; font-family: monospace;">${supplier.email}</td>
          </tr>
        </table>
      </div>
      ` : ""}

      <div style="text-align: center; margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0;">
        <p style="font-size: 11px; color: #94a3b8; margin: 0 0 8px 0;">This is an automated notification dispatch triggered by user-initiated transaction.</p>
        <p style="font-size: 11px; color: #94a3b8; margin: 0;">© 2026 Enterprise Logistics Solutions. All systems active.</p>
      </div>
    </div>
  `;

  let plainTextBody = `
    --- ERP CRITICAL LOW STOCK ALERT ---
    Product: ${product.name}
    SKU: ${product.sku}
    Current Stock Level: ${product.stock} ${product.unit} (Safety Threshold: ${product.minStock} ${product.unit})
    Location Bin: ${product.warehouseLocation}
    
    This is an automatic notification generated by the replenishment scanner. Please replenish soon.
  `;

  // Attempt to use Gemini AI for smart, predictive replenishment recommendations
  let aiUsed = false;
  try {
    console.log(`[AI EMAIL] Attempting to generate smart replenishment recommendation for ${product.name} with Gemini...`);
    const aiResult = await generateAILowStockEmail(product, supplier);
    subject = aiResult.subject;
    plainTextBody = aiResult.plainText;
    htmlBody = aiResult.html;
    aiUsed = true;
    console.log(`[AI EMAIL] Successfully generated a customized AI alert!`);
  } catch (err: any) {
    console.warn(`[AI EMAIL WARNING] Gemini was unable to generate custom email template (falling back):`, err.message);
  }

  const logEntry: EmailLogEntry = {
    id: "EM" + String(emailLogs.length + 1).padStart(3, "0"),
    timestamp: new Date().toISOString(),
    to: targetRecipient,
    subject,
    body: plainTextBody,
    html: htmlBody,
    status: "Failed",
    type: "low_stock",
    triggerProduct: product.id
  };

  try {
    const transporter = getTransporter();
    if (transporter) {
      console.log(`[SMTP] Sending actual ${aiUsed ? "AI-generated " : ""}low stock email to ${targetRecipient} via ${SMTP_HOST}...`);
      await transporter.sendMail({
        from: NOTIFICATION_SENDER,
        to: targetRecipient,
        subject,
        text: plainTextBody,
        html: htmlBody
      });
      logEntry.status = "Sent";
      logEntry.error = null;
      console.log(`[SMTP] Low stock email successfully sent to ${targetRecipient}!`);
    } else {
      // In-memory simulation mode
      console.log(`[SMTP SIMULATED] ${aiUsed ? "AI-generated " : ""}low stock alert generated for ${product.name}. Email queued in Outbox.`);
      logEntry.status = "Sent";
      logEntry.error = null;
    }
  } catch (error: any) {
    logEntry.status = "Failed";
    logEntry.error = error.message;
    console.error("[SMTP ERROR] Failed to send actual email, logged inside Outbox history:", error.message);
  }

  emailLogs.unshift(logEntry);
  return logEntry;
}

/**
 * Sends a generic manual test email to verify SMTP connections.
 */
export async function sendTestEmail(recipient: string, messageText: string): Promise<EmailLogEntry> {
  const subject = "🧪 InventoryAI SMTP Test Diagnostic Email";
  const plainTextBody = `This is a test notification to verify your ERP email gateway.\n\nMessage Content:\n${messageText}\n\nTimestamp: ${new Date().toISOString()}`;
  
  const htmlBody = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc;">
      <h3 style="color: #312e81; margin-top: 0;">🧪 Connection Verification Successful</h3>
      <p style="font-size: 13px; color: #334155; line-height: 1.5;">
        This test email verifies that your **Spring Boot / Node.js unified email service** is fully synchronized and capable of dispatching instant low-stock alerts.
      </p>
      <div style="background-color: #ffffff; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 12px; color: #1e293b;">
        <strong>Recipient:</strong> ${recipient}<br/>
        <strong>Status:</strong> Connection Operational<br/>
        <strong>Message:</strong> ${messageText}
      </div>
    </div>
  `;

  const logEntry: EmailLogEntry = {
    id: "EM" + String(emailLogs.length + 1).padStart(3, "0"),
    timestamp: new Date().toISOString(),
    to: recipient,
    subject,
    body: plainTextBody,
    html: htmlBody,
    status: "Failed",
    type: "test"
  };

  try {
    const transporter = getTransporter();
    if (transporter) {
      await transporter.sendMail({
        from: NOTIFICATION_SENDER,
        to: recipient,
        subject,
        text: plainTextBody,
        html: htmlBody
      });
      logEntry.status = "Sent";
      logEntry.error = null;
    } else {
      logEntry.status = "Sent";
      logEntry.error = null;
    }
  } catch (error: any) {
    logEntry.status = "Failed";
    logEntry.error = error.message;
  }

  emailLogs.unshift(logEntry);
  return logEntry;
}
