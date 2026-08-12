# RecruitAI — Enterprise Recruitment Automation Platform
## Complete Technical Handover Document & System Specification

---

## 1. Executive Summary & Vision

**RecruitAI** is an enterprise-grade, end-to-end recruitment automation platform designed to solve candidate application processing at scale. 

When recruiters post job openings across various channels, hundreds of candidates email their applications with resume attachments. **RecruitAI** automates the entire funnel using **n8n workflows**, **AI parsing**, a **MongoDB database**, and an **Executive Champagne Gold & Pearl Luxury Dashboard**.

---

## 2. Comprehensive Business Requirements

| ID | Requirement Area | Business Specification |
|---|---|---|
| **REQ-01** | **Email Ingestion** | Automatically monitor recruiter inbox for incoming emails from job candidates. Parse sender name, sender email, recipient, CC list, subject line, and full email body text. |
| **REQ-02** | **Resume Extraction** | Identify and extract attached resumes (PDF, DOCX, TXT) from incoming emails and store them for resume scoring. |
| **REQ-03** | **AI Text & Skill Parsing** | Extract candidate details: Full Name, Email, Phone Number, Total Years of Experience, Current Company, Matched Skills, and Qualifications. |
| **REQ-04** | **Technology Categorization** | Automatically classify candidates into primary technology tracks (**Pega, Java, React, AI & ML, Spring Boot, DevOps, QA, Cloud**, etc.) based on resume content and email body text. |
| **REQ-05** | **JD Match Scoring & AI Recs**| Compute a Job Description Match percentage score (0-100%) and assign an automated recommendation (`SHORTLIST`, `REVIEW_LATER`, `REJECT`). |
| **REQ-06** | **MongoDB Persistence** | Store all parsed records directly into MongoDB collections (`candidates`, `emails`, `attachments`, `activitylogs`) for real-time querying. |
| **REQ-07** | **Executive Dashboard** | Display an ultra-luxurious, high-contrast dashboard with real-time KPI metrics, velocity charts, technology mix donut, and candidate pipeline. |
| **REQ-08** | **Dynamic Technology Tabs** | Automatically generate interactive technology pill tabs (`All`, `Pega`, `Java`, `React`, `AI & ML`, etc.) based on real data in MongoDB with real-time candidate counts. |
| **REQ-09** | **Superhuman Email Inbox** | Provide a two-pane email viewer to review incoming candidate emails, view attachments, and link directly to candidate profiles. |

---

## 3. System Architecture & Component Flow

```
                               ┌───────────────────────────┐
                               │     Candidate Email       │
                               │  (Subject, Body, Resume)  │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │   n8n Automation Engine   │
                               │    (Gmail/Email Trigger)   │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │  AI Parser & Categorizer  │
                               │  (Pega, Java, React, AI)  │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │      MongoDB Database     │
                               │  (Atlas Remote Cluster)   │
                               └─────────────┬─────────────┘
                                             │
                                             ▼
                               ┌───────────────────────────┐
                               │   RecruitAI Dashboard     │
                               │ (Champagne Gold Pearl UI) │
                               └───────────────────────────┘
```

---

## 4. n8n Automation Workflow Specification

The workflow file is located at: `n8n/workflow.json`.

### Pipeline Nodes Breakdown:

```
[ 1. New Resume Email Trigger ] ──► [ 2. Has Attachment? ]
                                            │
                                            ▼
                                   [ 3. Text & AI Parser ]
                                            │
                                            ▼
                           [ 4. Technology Categorizer (Pega/Java/React/AI) ]
                                            │
                                            ▼
                           [ 5. MongoDB Insert Candidate Node ]
                                            │
                                            ▼
                           [ 6. Platform API Sync Webhook ]
```

1. **Gmail / IMAP Trigger (`New Resume Email`)**: Polls inbox every minute for emails matching candidate applications (`has:attachment`).
2. **If Filter (`Has Attachment?`)**: Validates presence of candidate resume file attachments.
3. **AI Text Parser (`AI Resume & Email Text Parser`)**: Extracts candidate name, email, experience, skills, and email body text.
4. **Technology Categorizer**: Classifies the candidate into primary tech tracks:
   - `Pega`
   - `Java`
   - `React`
   - `AI & ML`
   - `Spring Boot`
   - `DevOps / Cloud`
   - `Other`
5. **MongoDB Node (`Insert Candidate Record`)**: Writes the structured candidate object into the `candidates` collection in MongoDB Atlas.
6. **API Sync Webhook**: Notifies the Next.js platform to trigger live dashboard updates via React Query.

---

## 5. MongoDB Database Schemas

### Candidate Model (`src/models/Candidate.ts`)

```typescript
{
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  currentCompany: { type: String },
  totalExperience: { type: Number, default: 0 },
  skills: [{ type: String }],
  primaryTechnology: { type: String, required: true }, // e.g., Pega, Java, React
  technologyCategory: { type: String, required: true },
  jdMatchScore: { type: Number, default: 0 },
  recommendation: { 
    type: String, 
    enum: ['SHORTLIST', 'REVIEW_LATER', 'REJECT', 'PENDING'], 
    default: 'PENDING' 
  },
  status: { 
    type: String, 
    enum: ['NEW', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'OFFER_SENT', 'HIRED', 'REJECTED', 'ON_HOLD'], 
    default: 'NEW' 
  },
  resumePath: { type: String },
  emailBody: { type: String },
  avatarColor: { type: String, default: '#C5A059' },
  isActive: { type: Boolean, default: true },
  isDuplicate: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}
```

---

## 6. UI Architecture & Design System

### Palette: Champagne Gold & Pearl Luxury Theme

- **Background Canvas**: `#F9F8F3` (Warm Linen Pearl)
- **Sidebar**: `#F2EFE7` (Champagne Sand) with Royal Gold Crown branding (`#C5A059`)
- **Card Surfaces**: `#FFFFFF` (Porcelain White) with `#E6E0D4` hairline borders and soft shadow elevation
- **Primary Typography**: `#1C1917` (Deep Imperial Charcoal) for high contrast and readability
- **Secondary Typography**: `#57534E` (Warm Taupe) for subtitles and labels
- **Brand Accent**: `#C5A059` / `#B38E46` (Royal Warm Gold)

### Dynamic Technology Pill Tabs

The dashboard dynamically generates interactive technology tabs directly from MongoDB data:
- **`👑 All Technologies`** (Total count)
- **`Pega`** (Count of Pega candidates)
- **`Java`** (Count of Java candidates)
- **`React`** (Count of React candidates)
- **`AI & ML`** (Count of AI & ML candidates)
- **`Other`** (Count of other technology candidates)

Clicking any tab immediately filters the MongoDB candidate table using `/api/candidates?technology={Category}`.

---

## 7. Next.js API Routes Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | `POST` | Registers an admin recruiter user and returns JWT token. |
| `/api/auth/login` | `POST` | Authenticates recruiter and sets session context. |
| `/api/dashboard` | `GET` | Aggregates real-time KPIs, technology mix, monthly trends, and candidate records. |
| `/api/candidates` | `GET` | Fetches candidates from MongoDB with pagination, search, and technology tab filter. |
| `/api/candidates/:id` | `PATCH` | Updates candidate status (`SHORTLISTED`, `INTERVIEW_SCHEDULED`, `REJECTED`, etc.). |
| `/api/emails` | `GET` | Fetches candidate email stream with attachment metadata. |
| `/api/n8n/webhook` | `POST` | Webhook receiver for n8n automation payload ingestion. |

---

## 8. Local Setup & Execution Instructions

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **MongoDB**: Atlas Remote URI configured in `.env.local`
- **n8n**: Desktop or Cloud instance

### Step 1: Clone & Install Dependencies
```bash
cd c:\Candidates\recruitment-platform
npm install
```

### Step 2: Environment Configuration (`.env.local`)
```env
PORT=3001
MONGODB_URI=mongodb+slate_atlas_uri_string_here
JWT_SECRET=your_jwt_secret_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

### Step 3: Run the Development Server
```bash
npm run dev
```
Open **[http://localhost:3001](http://localhost:3001)** in your browser.

### Step 4: Import & Activate n8n Workflow
1. Open n8n (`http://localhost:5678` or Cloud).
2. Go to **Workflows → Import from File**.
3. Select `c:\Candidates\recruitment-platform\n8n\workflow.json`.
4. Connect your Gmail/IMAP credentials and set status to **Active**.

---

## 9. Verification & Acceptance Criteria

- [x] Recruiter authentication (`/login` and `/register`) works with session context.
- [x] Candidate emails parsed by n8n save automatically into MongoDB.
- [x] Dashboard aggregates real-time candidates, KPIs, and technology distributions.
- [x] Technology tabs (`Pega`, `Java`, `React`, `AI & ML`, etc.) generate dynamically from MongoDB data.
- [x] Clicking a technology tab filters candidates instantly.
- [x] UI uses Champagne Gold & Pearl Luxury theme with high-contrast text and clean alignment.

---
*Document Version: 1.0.0 — RecruitAI Platform Handover Specification*
