# Roister — AI-Powered Lead List Qualification

Roister is an AI-powered lead qualification platform that helps businesses identify high-quality prospects using an Ideal Customer Profile (ICP).

Users can upload a prospect CSV and an ICP document, generate qualification prompts using Google Gemini, review and customize those prompts, and evaluate leads through a structured qualification pipeline.

The application performs company-fit analysis, job-title qualification, email and domain validation, data cleaning, and final lead classification. Qualified leads can be reviewed in the dashboard and exported as a CSV file.

---

## Live Application

**Hosted Application:** [https://roister-t4sx.onrender.com]

**GitHub Repository:** https://github.com/Soumadipdutta/Roister

---

## Key Features

- **Campaign Management:** Create and manage separate lead qualification campaigns.
- **CSV Lead Import:** Upload prospect datasets with validation and preprocessing.
- **ICP PDF Extraction:** Upload an Ideal Customer Profile PDF and extract its text automatically.
- **AI Prompt Generation:** Generate company-fit and title-fit qualification prompts using Google Gemini.
- **Prompt Studio:** Review, edit, and save generated qualification prompts.
- **Company-Fit Analysis:** Evaluate companies against ICP criteria such as industry, company description, employee count, and location.
- **Title-Fit Analysis:** Evaluate individual job titles for companies that pass company-fit qualification.
- **Post-Qualification Checks:** Validate personal email addresses, company-domain matches, and required contact information.
- **Data Cleaning:** Normalize contact names and company names.
- **Qualification Results:** View scores, explanations, processing statistics, and final lead statuses.
- **CSV Export:** Download the final qualified leads.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Backend | Next.js App Router API Routes |
| AI Integration | Google Gemini API, `@google/genai` |
| Database | PostgreSQL (Neon) |
| ORM | Drizzle ORM |
| CSV Processing | `csv-parse`, `csv-stringify` |
| PDF Processing | `pdf-parse` |
| Validation | Zod |
| Testing | Node.js Test Runner, `tsx` |
| Deployment | Render |

---

## Application Architecture

Roister follows a modular full-stack architecture using Next.js. The frontend and backend API routes are part of the same application, while PostgreSQL stores campaign information, lead records, qualification results, prompts, and processing errors.

### High-Level Architecture

```mermaid
flowchart TD
    U[User / Browser]

    subgraph APP[Next.js Application]
        UI[Dashboard and Campaign Workspace]
        API[Next.js API Routes]

        CSV[CSV Parser and Preprocessor]
        PDF[ICP PDF Text Extraction]
        PROMPT[Prompt Generation]
        COMPANY[Company-Fit Classification]
        TITLE[Title-Fit Classification]
        CHECKS[Post-Qualification Checks]
        EXPORT[Qualified Leads CSV Export]
    end

    GEMINI[Google Gemini API]
    DB[(Neon PostgreSQL)]

    U --> UI
    UI --> API

    API --> CSV
    API --> PDF
    API --> PROMPT
    API --> COMPANY
    API --> TITLE
    API --> CHECKS
    API --> EXPORT

    PROMPT --> GEMINI
    COMPANY --> GEMINI
    TITLE --> GEMINI

    CSV --> DB
    PDF --> DB
    PROMPT --> DB
    COMPANY --> DB
    TITLE --> DB
    CHECKS --> DB
    EXPORT --> DB

    DB --> API
    API --> UI
```

### 1. Frontend Layer

The frontend is built with Next.js App Router and React.

It provides:

- Campaign dashboard and campaign creation.
- Campaign-specific workspace.
- CSV and ICP PDF upload interfaces.
- Prompt Studio for reviewing and editing AI-generated prompts.
- Qualification pipeline controls.
- Lead results table and qualification statistics.
- Qualified lead CSV export.

The frontend communicates with backend API routes using HTTP requests.

### 2. Backend API Layer

The backend is implemented using Next.js Route Handlers.

The API layer handles:

- Campaign creation and retrieval.
- File uploads and validation.
- CSV parsing and preprocessing.
- ICP text extraction.
- Prompt generation and updates.
- Batch-based lead qualification.
- Post-qualification validation.
- Campaign reporting and CSV export.

Business logic is separated into reusable modules under `src/lib`.

### 3. AI Processing Layer

Google Gemini is integrated using the official `@google/genai` SDK.

Three major AI operations are supported:

**Prompt Generation**

The extracted ICP text is sent to Gemini to generate two qualification prompts:

- Company-fit prompt.
- Title-fit prompt.

Generated prompts are stored in PostgreSQL and can be reviewed and edited before qualification.

**Company-Fit Classification**

Each eligible lead's company information is evaluated against the active company-fit prompt.

The model returns structured JSON containing:

- Fit decision.
- Score between 0 and 100.
- Explanation for the decision.

**Title-Fit Classification**

Only leads that pass company-fit qualification are evaluated for job-title suitability.

The model returns a structured fit decision, score, and explanation.

Zod validates the AI response structure before the results are stored.

Retry handling is implemented for selected temporary Gemini API errors, including rate limits and server errors.

### 4. Database Layer

Roister uses Neon PostgreSQL with Drizzle ORM.

The database schema contains six primary tables:

| Table | Responsibility |
|---|---|
| `campaigns` | Stores campaign information and status. |
| `campaign_files` | Stores uploaded file metadata and extracted ICP text. |
| `leads` | Stores imported leads, preprocessing results, AI scores, and final statuses. |
| `campaign_prompts` | Stores generated and customized qualification prompts with versions. |
| `processing_jobs` | Stores processing job and checkpoint-related schema information. |
| `processing_errors` | Records errors encountered during CSV parsing and qualification. |

The `leads` table maintains the complete qualification lifecycle for each prospect.

Database indexes are used for campaign lookups, final statuses, and qualification-stage queries.

---

## Lead Qualification Workflow

The qualification pipeline consists of the following stages:

### Stage 1 — Campaign Creation

A user creates a campaign to organize a specific lead qualification task.

### Stage 2 — File Upload

Two files are uploaded:

1. A CSV file containing prospect information.
2. An ICP PDF defining the target customer profile.

CSV uploads are limited to 10 MB. ICP PDF uploads are also limited to 10 MB.

### Stage 3 — CSV Preprocessing

The CSV parser reads the uploaded dataset and maps the available fields into the lead schema.

Preprocessing identifies:

- Missing email addresses.
- Malformed email addresses.
- Duplicate email addresses.

Rejected records are retained with their preprocessing status and rejection reason for reporting.

Rows that cannot be parsed are skipped and their parsing errors are recorded.

### Stage 4 — ICP Extraction and Prompt Generation

The PDF text is extracted using `pdf-parse` and stored in the database.

The extracted ICP text is passed to Gemini to generate company-fit and title-fit prompts.

Users can review and edit these prompts through Prompt Studio.

### Stage 5 — Company-Fit Qualification

Eligible leads are evaluated against the active company-fit prompt.

The model considers company attributes such as:

- Industry.
- Company description.
- Employee count.
- Location.

Each evaluated lead receives a score, fit status, and explanation.

### Stage 6 — Title-Fit Qualification

Only company-fit leads proceed to title-fit evaluation.

The job title is evaluated against the active title-fit prompt to determine whether the individual is a relevant buyer or decision-maker.

### Stage 7 — Post-Qualification Checks

Leads that pass both AI qualification stages undergo deterministic validation.

This stage includes:

- Personal email detection.
- Email-domain and company-domain matching.
- Contact-name cleaning.
- Company-name cleaning.
- Required contact and company information checks.

A lead is marked as qualified only when all required checks pass.

### Stage 8 — Results and Export

The campaign report displays qualification statistics, scores, reasons, and final statuses.

Users can inspect the resulting leads and export qualified records as a CSV file.

---

## Handling Large Datasets

Roister uses database-backed batch processing to reduce the amount of work performed in a single database operation or AI request.

### 1. Batched Database Inserts

CSV records are parsed, mapped, and inserted into PostgreSQL in batches of 100 records.

This avoids inserting the entire dataset through one large database insert operation.

### 2. Batched AI Qualification

Company-fit and title-fit classification process up to 10 leads per API request.

This keeps individual AI processing requests smaller and makes it possible to continue qualification through successive batches.

### 3. Batched Post-Qualification Checks

Deterministic post-qualification checks process up to 100 eligible leads per API request.

### 4. Database-Backed Results

Qualification results are persisted in PostgreSQL after processing each lead.

The application retrieves pending records from the database, so previously completed records do not need to be re-evaluated in the next batch.

### 5. Error Handling

CSV parsing and individual qualification failures are recorded in the `processing_errors` table.

Temporary Gemini API failures are retried for supported error conditions. Other failures are recorded so they can be investigated.

### 6. Processing Statistics

The report API calculates campaign statistics directly from stored lead records.

This allows the dashboard to display imported records, preprocessing results, company-fit results, title-fit results, and final qualification counts.

**Dataset testing:** The application was tested using edge-case CSV records, malformed CSV input, and a synthetic dataset containing 1,200 leads.

**Current processing model:** Qualification is initiated through successive user-triggered batch requests. It does not currently use a separate background worker or automatic job queue. CSV parsing is performed in memory and the maximum upload size is 10 MB.

---

## Project Structure

The repository contains the Next.js application inside `roister-lead-qualification/`.

```text
Roister/
│
├── README.md
│
└── roister-lead-qualification/
    │
    ├── app/
    │   ├── api/
    │   │   └── campaigns/
    │   │       ├── route.ts
    │   │       └── [campaignId]/
    │   │           ├── upload/
    │   │           ├── icp/
    │   │           ├── prompts/
    │   │           ├── qualify/
    │   │           │   ├── company/
    │   │           │   ├── title/
    │   │           │   └── post-checks/
    │   │           ├── report/
    │   │           ├── leads/
    │   │           └── export/
    │   │
    │   ├── campaigns/
    │   ├── analytics/
    │   ├── leads/
    │   ├── dashboard.tsx
    │   ├── layout.tsx
    │   └── page.tsx
    │
    ├── src/
    │   └── lib/
    │       ├── ai/
    │       │   ├── gemini.ts
    │       │   ├── prompt-generator.ts
    │       │   ├── company-fit.ts
    │       │   └── title-fit.ts
    │       │
    │       ├── db/
    │       │   ├── index.ts
    │       │   └── schema.ts
    │       │
    │       ├── qualification/
    │       │   ├── data-checks.ts
    │       │   └── tests
    │       │
    │       └── validators/
    │
    ├── drizzle/
    │   ├── migrations
    │   └── meta/
    │
    ├── public/
    ├── .env.example
    ├── drizzle.config.ts
    ├── next.config.ts
    ├── package.json
    └── tsconfig.json
```

---

## Local Setup Instructions

### Prerequisites

Install the following:

- Node.js 22 or compatible supported Node.js version.
- npm.
- A PostgreSQL database (Neon PostgreSQL is supported).
- A Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/Soumadipdutta/Roister.git
cd Roister/roister-lead-qualification
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the `roister-lead-qualification` directory.

Use `.env.example` as a reference.

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_gemini_model
```

Keep actual credentials private. Never commit `.env.local` to GitHub.

### 4. Configure the Database

Make sure the PostgreSQL database is available and the Drizzle schema migrations have been applied.

If setting up a fresh database with the repository's existing migrations:

```bash
npx drizzle-kit migrate
```

The Drizzle configuration reads database credentials from `.env.local`.

### 5. Run the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 6. Run Unit Tests

```bash
npm run test:unit
```

### 7. Create a Production Build

```bash
npm run build
```

### 8. Run the Production Server Locally

```bash
npm start
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string for Neon. |
| `GEMINI_API_KEY` | API key used to authenticate with Google Gemini. |
| `GEMINI_MODEL` | Gemini model used for prompt generation and qualification. |

Refer to `.env.example` for the required variable names.

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/campaigns` | Create a campaign. |
| GET | `/api/campaigns` | Retrieve campaigns and statistics. |
| POST | `/api/campaigns/:campaignId/upload` | Upload and preprocess a CSV lead list. |
| POST | `/api/campaigns/:campaignId/icp` | Upload and extract ICP PDF text. |
| POST | `/api/campaigns/:campaignId/prompts/generate` | Generate qualification prompts. |
| GET | `/api/campaigns/:campaignId/prompts` | Retrieve active prompts. |
| PATCH | `/api/campaigns/:campaignId/prompts` | Update a prompt. |
| POST | `/api/campaigns/:campaignId/qualify/company` | Process the next company-fit batch. |
| POST | `/api/campaigns/:campaignId/qualify/title` | Process the next title-fit batch. |
| POST | `/api/campaigns/:campaignId/qualify/post-checks` | Process the next post-qualification batch. |
| GET | `/api/campaigns/:campaignId/report` | Retrieve campaign statistics. |
| GET | `/api/campaigns/:campaignId/leads` | Retrieve campaign leads. |
| GET | `/api/campaigns/:campaignId/export` | Export qualified leads as CSV. |

---

## Deployment

The application can be deployed as a Node.js web service on Render.

Recommended configuration:

| Setting | Value |
|---|---|
| Service Type | Web Service |
| Runtime | Node |
| Root Directory | `roister-lead-qualification` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |

Configure the following environment variables in the hosting provider:

- `DATABASE_URL`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

The deployed application connects to the existing Neon PostgreSQL database.

Uploaded ICP text, campaign information, lead records, prompts, and qualification results are stored in PostgreSQL rather than relying on the hosting provider's local filesystem.

---

## Testing

The project includes unit tests for deterministic qualification utilities.

The tests cover:

- Contact-name cleaning.
- Company-name cleaning.
- Personal email detection.
- Company-domain matching.
- Domain variations and subdomains.

Run:

```bash
npm run test:unit
```

The application was also manually tested using:

- An edge-case CSV dataset.
- A malformed CSV import test.
- A 1,200-record synthetic CSV dataset.
- A synthetic ICP PDF.

---

## Security and Configuration

- API keys are stored in server-side environment variables.
- Database access is handled through the backend.
- Uploaded files are validated for file type and size.
- AI-generated output is validated using Zod schemas.
- CSV parsing errors and qualification failures are recorded for investigation.
- `.env.local` and generated test files are excluded from version control.

---

## Future Improvements

Potential extensions include:

- Background workers for fully automated large-scale processing.
- Persistent job orchestration and automatic retry/resume.
- More granular processing observability.
- Additional CRM integrations.
- Advanced qualification analytics.

---

## Author

**Developer:** [SOUMADIP DUTTA]

**GitHub:** https://github.com/Soumadipdutta

**Project:** Roister — AI-Powered Lead List Qualification
