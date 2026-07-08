# 📦 Enterprise ERP Suite & Automated Logistics Gateway

An enterprise-grade, high-throughput Operations & ERP workspace engineered with a multi-tier decoupled architecture: a premium **React & Tailwind CSS Frontend**, a **Node.js Proxy & API Engine**, a robust **Java 17 Spring Boot Middle-Tier Service**, and a relational **MySQL Storage Layer**.

This system features **Role-Based Access Control (RBAC)**, an **AI Copilot Business Advisor** backed by Gemini, a real-time **Outbox Email Gateway** for automated low-stock SMTP alerts, and an **Interactive Slide Pitch Deck** to present and simulate system state.

---

## 🏗️ Decoupled Architecture Blueprint

```
                      +-----------------------------+
                      |     React Core UI           |
                      |  - Vite, Tailwind, Lucide   |
                      |  - Pitch Deck Presentation  |
                      +--------------+--------------+
                                     |
                                     v [HTTP / JSON]
                      +--------------+--------------+
                      |     Node.js Proxy Server    |
                      |  - Express Middleware API   |
                      |  - Secure Gemini AI Advisor |
                      |  - SMTP Low-Stock Dispatch  |
                      +--------------+--------------+
                                     |
             +-----------------------+-----------------------+
             |                                               |
             v [JDBC / Hibernate]                            v [JPA / MySQL Driver]
+------------+----------------+               +--------------+--------------+
|   Spring Boot Backend       |               |     MySQL Database (3306)   |
|   - Java 17 Microservice    |-------------->|   - Schema: `inventory_erp` |
|   - Hibernate Schema Mgmt   |               |   - Relational Tables       |
|   - Auth & User Endpoints   |               |   - High-throughput Indices |
+-----------------------------+               +-----------------------------+
```

---

## 🌟 Core Modules & Features

### 1. 🛡️ Multi-Profile RBAC & Access Matrix
Tailored, dynamic workspaces dynamically swapping dashboards and functional permission trees based on authenticated MySQL profile parameters:
*   **Administrator (ADMIN)**: Full configurations, global parameter management, system settings, and complete ledger control.
*   **Warehouse Manager (WAREHOUSE_MANAGER)**: Bin-location allocations, multi-bin inventory parameters, and physical stock count sweeps.
*   **Sales Clerk (SALES_CLERK)**: Barcode-style checkout terminal and direct POS ledger processing.
*   **Supply Chain Specialist (SUPPLY_CHAIN_SPECIALIST)**: Supplier matrix directories, purchase order drafting, and replenishment request flows.
*   **Auditor (AUDITOR)**: Immutable chronological transaction tracking and audit ledger inspection.

### 2. 📧 Automated SMTP Low-Stock Email Gateway
An automated alert framework built to eliminate operational stockouts:
*   **Instant Trigger**: Scans inventory upon transaction completion. If stock falls below the `Min Stock` threshold, the server generates a responsive HTML alert.
*   **Supplier Integrations**: Resolves associated supplier contacts and automatically maps key reps, email addresses, and phone numbers directly into the notification.
*   **Outbox Audit Ledger**: Full in-app ledger to review, analyze, and test SMTP connections with live HTML mail pre-views rendered inside iframe containers.

### 3. 🧠 AI Copilot & Automation Suite (Gemini API)
A secure server-side suite powering active operational intelligence:

*   **Pre-Existing AI Features**:
    *   **BI Business Advisor**: Aggregates catalog trends, warnings, and transaction logs to output contextual analytics and forecasts.
    *   **Replenishment Correspondence**: Automatically composes formal, customized restock draft emails to supply chain partners on demand.
    *   **Slow-Moving Inventory Markdowns**: Auto-evaluates low turnover rate items and suggests custom marketing campaigns or corporate discount models.
*   **Newly Added / Upgraded AI Features**:
    *   **Automated Unattended Super Admin Alerts**: Background controller automatically scans user roles inside the database, resolves the `Super Admin` contact, and triggers a target alert to them whenever stock drops below thresholds or reaches zero, requiring no manual UI action.
    *   **Google GenAI Native Module Guard**: Upgraded the `@google/genai` dependency layout to guarantee perfect ESM wrapper compatibility (`ws/wrapper.mjs` resolution bug pre-emption) and clean rate-limit failovers.

### 4. 🎛️ Interactive Presentation Deck & Tour
Built-in **Interactive Pitch Deck & Demo Controller** allowing engineers to review architecture, test real MySQL credentials, and simulate live RBAC swaps with instant feedback.

---

## 📖 Deep-Dive Step-by-Step Working Guide
For an exhaustive, step-by-step description of the data paths, boot operations, transaction decrement models, and diagnostic processes, please reference the **`PROJECT_WORKING_GUIDE.txt`** file in the project's root folder.

---

## 🛠️ Tech Stack Specification

### Frontend
*   **React 18** (Vite SPA)
*   **Tailwind CSS** (Premium UI, Card-based, Glassmorphic styling)
*   **Lucide React** (Vector iconography)

### Proxy / Server-Side Logic
*   **Node.js & Express**
*   **Nodemailer** (Robust SMTP Relay Gateway)
*   **Google GenAI SDK** (Server-side Gemini 2.5 / 1.5 flash interface)

### Backend Service (Middle-Tier)
*   **Spring Boot 3.2.4** (Java 17)
*   **Spring Data JPA / Hibernate** (Automatic DDL schema-update)
*   **Project Lombok** (Ultra-clean, boilerplate-free entities and repositories)

### Database Storage
*   **MySQL Server** (Port `3306`)
*   **Pre-seeded Data**: Automated seed injection on startup for users, including the main Super Admin account **Sarah Jenkins** and the newly provisioned Admin **REEGAN** (`reeganrock81@gmail.com` with password `12341234`) mapped to relational roles.

---

## ⚙️ Key Bug Fixes & Refinements
The application has been thoroughly debugged and optimized with the following fixes:
1.  **Resolved Key Duplication in Presets**: Fixed the React list rendering issue (`Encountered two children with the same key`) by shifting the `key` attribute on the profile presets from `preset.role` to `preset.email`. This ensures full list stability and uniqueness even when multiple administrative profiles are registered.
2.  **Graceful Database Seeding & Fallback**: Updated the initialization scripts in `server-mysql.ts` to seamlessly seed the **REEGAN** administrator credentials directly into the relational MySQL database with clear status checking, alongside full Express session credential fallbacks.
3.  **Enhanced SMTP Dispatch Feedback**: Added immediate status mapping inside `EmailGateway.tsx` so that users get live visual alerts if an outbound email dispatch is blocked due to credentials or network limits.

---

## 🚀 Installation & Local Environment Setup

Follow these steps to configure and boot the full-stack system on your local machine.

### Prerequisites
*   **Node.js** (v18 or higher)
*   **Java Development Kit (JDK) 17**
*   **Apache Maven** (v3.8+)
*   **MySQL Server** (Running on port `3306`)

---

### Step 1: Configure Environment Variables
Create a `.env` file in the root directory (based on `.env.example`):

```env
# Server Port (Required by Nginx / Docker routing)
PORT=3000

# Server-Side Gemini API Key (Optional for AI advisor features)
GEMINI_API_KEY=your_gemini_api_key_here

# MySQL Direct Setup
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=inventory_erp

# SMTP Email Gateway Configurations
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=true
SMTP_USER=your_sender_email@gmail.com
SMTP_PASSWORD=your_sender_app_password
NOTIFICATION_SENDER="InventoryAI Alerts" <your_sender_email@gmail.com>
NOTIFICATION_RECIPIENT=reeganrock81@gmail.com
```

---

### Step 2: Set Up and Boot the Spring Boot Service
Navigate into the Spring Boot directory, compile, and execute using Maven:

```bash
cd springboot-backend

# Package the application
mvn clean package

# Run the Spring Boot server (Default: http://localhost:8080)
mvn spring-boot:run
```

*The application will automatically check if the MySQL database `inventory_erp` exists, initialize tables, compile the User entities, and seed default roles on startup.*

---

### Step 3: Install Dependencies and Boot Frontend/Proxy
From the main project root directory, run:

```bash
# Install core dependencies
npm install

# Start the dev server (Vite + Express Proxy running on Port 3000)
npm run dev
```

Open your browser and navigate to **`http://localhost:3000`** to begin.

---

## 📂 Project Structure Directory Map

```
├── .env.example                # Declarative environment blueprint
├── server.ts                   # Express server routing & Gemini API entry point
├── server-db.ts                # In-memory durable state controller
├── server-mysql.ts             # Direct database connector 
├── server-email.ts             # Nodemailer SMTP low-stock engine
├── springboot-backend/         # Java 17 Microservice Subsystem
│   ├── pom.xml                 # Maven dependency & plugin definition
│   └── src/main/
│       ├── java/com/inventory/erp/
│       │   ├── ErpBackendApplication.java # Spring Boot entry point
│       │   ├── model/                     # User & UserRole JPA Entities
│       │   ├── repository/                # Spring Data JPA Repository
│       │   ├── controller/                # RBAC Authentication API routes
│       │   └── config/                    # Mvc CORS config & DataInitializer
│       └── resources/
│           └── application.properties     # Hibernate dialect & credentials
├── src/                        # React Frontend Workspace
│   ├── App.tsx                 # Core UI routing & layout controller
│   ├── types.ts                # System-wide static Type declarations
│   └── components/             # Modular dashboard portal components
│       ├── PresentationView.tsx # Interactive Pitch Deck
│       ├── EmailGateway.tsx    # Live Outbox & Connection tester
│       ├── AIAdvisor.tsx       # AI Analytics Reporting Engine
│       └── ...
```

---

## 🧪 Testing the SMTP Alert Gateway

1.  Log into the dashboard as **Administrator** or **Warehouse Manager**.
2.  Click the **Email Gateway** tab on the sidebar.
3.  Fill out the **Gateway Diagnostic Trigger** form with your target email.
4.  Click **Trigger Diagnostic Mail**. You will see the email logged instantly in the **Dispatched Outbox Log** ledger.
5.  Select the email log to open the **Live HTML Mail Preview** frame and inspect its responsive styling.
6.  To test active low-stock loops: Go to **Product Catalog**, click on any item, and edit its stock so it drops below the safety `Min Stock`. An automated email alert will be dispatched instantly.

---

Developed and optimized for **Enterprise Logistics & High-Throughput Warehouse Operations**.
 All systems operational. 🚀
