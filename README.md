# AssessIQ — AI Marking System (v2.0)

> **Every Mark Explained. Every Mistake Identified. Smarter Assessment.**

AssessIQ is an agentic AI examination evaluation platform designed for teachers and academic institutions to grade handwritten answer scripts consistently, transparently, and at scale.

**Core Promise:** Every mark awarded or deducted traces to:
1. A **locked marking-scheme criterion**
2. A **quoted statement** from the student's own handwriting
3. A **visual highlight** directly on the original scanned answer sheet

AI produces **draft evaluations only**. Teachers remain in full control of final marks through synchronized document review, explicit mark overrides, and an append-only audit trail.

---

## Key Capabilities

- **Guided 6-Step Exam Setup:** Examination metadata, concrete checking mode (`Easy`, `Moderate`, `Hard`), question paper upload (`PDF`, `JPG`, `JPEG`, `PNG`), question extraction, editable model answers & marking scheme, and mandatory teacher approval before grading.
- **Visual Answer-Sheet Evaluation:** Synchronized two-panel reviewer displaying the original handwritten answer sheet with interactive colour-coded highlights (**Red** factual errors, **Yellow** incomplete/missing concepts, **Orange** calculation slips, **Green** credited concepts) alongside structured deduction cards.
- **Review Pending Queue:** Automatically surfaces low-confidence handwriting, diagrams, calculation issues, and approximate locations for human inspection.
- **Strict Role Separation (Administrator vs. Teacher):**
  - Public registration creates **Teacher** accounts only.
  - Only an existing **Administrator** can access `/admin` (`/api/admin/*`) to add new Administrators, promote Teachers, or suspend/activate accounts.
- **Security & Safe Exports:** Password-locked authentication (`bcryptjs` + JWT + rotating `httpOnly` refresh cookies), auth rate limiting, brute-force lockout, upload validation, `<student_answer>` prompt-injection isolation, and formula-safe CSV exports (`=`, `+`, `-`, `@` escaping).
- **Light & Dark Mode UI:** Responsive EdTech SaaS interface with persistent Light/Dark switching.

---

## Concrete Checking Modes

| Parameter | Easy Check | Moderate Check | Hard Check |
| :--- | :--- | :--- | :--- |
| **Concept match** | Accept any wording showing the idea | Accept synonyms; core terms expected | Require exact technical terms |
| **Partial credit** | Up to `75%` of criterion | Up to `50%` of criterion | Clearly correct sub-points only (`<= 25%`) |
| **Alternative methods** | Accepted | Accepted if valid | Accepted only if fully justified |
| **Calculation slips** | Follow-through marks; small penalty | Follow-through marks; moderate penalty | Method marks only; answer marks lost |
| **Missing units / notation** | No penalty | Minor penalty if listed | Penalised per rubric |
| **Mark granularity** | `0.5` steps | `0.5` steps | `0.25` steps |
| **Borderline handling** | Round in student's favour | Round to nearest | Round down & flag for review |

---

## Monorepo Architecture

```text
ai-marking-system/
├── apps/
│   ├── web/                # React + Vite + TypeScript + Tailwind teacher & admin SaaS UI
│   ├── api/                # Node.js + Express + Mongoose REST API (MongoDB Atlas, RBAC, Auth)
│   └── worker/             # Node.js background worker & schema-validated Gemini client wrapper
├── packages/
│   ├── shared/             # Zod schemas, mode policy snapshots, CSV/XSS/injection security helpers
│   └── prompts/            # Versioned prompt templates & <student_answer> isolation builders
├── tests/
│   ├── unit/               # Shared helpers, Gemini retry wrapper, Auth & RBAC middleware tests
│   └── contract/           # Agent I/O schema contract tests
├── .github/workflows/ci.yml
├── docker-compose.yml      # Local Redis & MinIO (S3-compatible) containers
├── .env.example            # Environment variable template
├── package.json            # npm workspaces root
└── vitest.config.ts
```

### Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **Backend API:** Node.js, Express, TypeScript, Mongoose (MongoDB Atlas), Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, Zod
- **Worker & AI:** BullMQ + ioredis, Google Gemini API (`GEMINI_MODEL_FAST`, `GEMINI_MODEL_STRONG`) with Zod validation and automatic single retry on schema error
- **Infrastructure:** MongoDB Atlas, Redis & MinIO via Docker Compose, GitHub Actions CI
- **Testing:** Vitest

---

## Getting Started (Windows / Node.js)

### Prerequisites
- **Node.js** `22+` (verified with `v24.21.0`) and **npm** `10+`
- **MongoDB Atlas** cluster URI
- **Google Gemini API key**
- **Docker Desktop** (for local Redis & MinIO object storage in background processing phases)

### 1. Install Dependencies
```powershell
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the repository root and fill in your credentials:
```powershell
Copy-Item .env.example .env
```

Key variables in `.env`:
- `MONGODB_URI` — Your MongoDB Atlas connection string (with `/assessiq` database name)
- `GEMINI_API_KEY` — Your Google Gemini API key
- `GEMINI_MODEL_FAST` — Fast model tier (e.g. `gemini-2.5-flash`)
- `GEMINI_MODEL_STRONG` — Strong model tier (e.g. `gemini-3-flash-preview` or paid Pro model)
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong 32–64+ char random strings
- `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` — Initial Primary Administrator bootstrap credentials

### 3. Start Local Support Services (Optional for Phase 0 UI/API)
```powershell
docker compose up -d
```
Starts **Redis** (`localhost:6379`) and **MinIO** (`localhost:9000`, console `:9001`).

### 4. Run Applications
```powershell
# Frontend (http://localhost:5173, proxies /api -> http://localhost:4000)
npm run dev

# Backend API Server (http://localhost:4000)
npm run dev:api

# Background Worker
npm run dev:worker
```

### 5. Verify Typecheck, Build & Tests
```powershell
npm run typecheck
npm run test
npm run build
```

---

## API Endpoints (Current Phase 0)

| Method & Path | Access | Purpose |
| :--- | :--- | :--- |
| `GET /api/health` | Public | API & MongoDB Atlas connection health check |
| `POST /api/auth/register` | Public | Creates a `teacher` account only & sets session tokens |
| `POST /api/auth/login` | Public | Password-locked login returning access JWT + rotating `httpOnly` refresh cookie |
| `POST /api/auth/refresh` | Cookie | Rotates refresh token and issues new access token |
| `POST /api/auth/logout` | Cookie | Revokes refresh token and clears cookie |
| `GET /api/auth/me` | Authenticated | Returns current user profile |
| `GET /api/admin/users` | Admin only | Lists all Administrators and Teachers |
| `POST /api/admin/users` | Admin only | Adds a new Administrator or Teacher |
| `PATCH /api/admin/users/:id/role` | Admin only | Promotes a Teacher or revokes secondary Admin role |
| `PATCH /api/admin/users/:id/status` | Admin only | Activates or suspends non-primary accounts |

---

## Delivery Roadmap

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Website UI** | Complete multipage Teacher & Admin SaaS interface, Visual Reviewer, Light/Dark mode | Completed |
| **Phase 0: Foundations** | Monorepo, Docker Compose, CI, Auth/RBAC, Atlas schemas, Gemini schema-retry client, Unit & Contract tests | Completed & Verified |
| **Phase 1: Exam & Rubric** | Exam CRUD, question paper upload & parsing, Rubric Editor, criteria-sum lock & versioning | Next |
| **Phase 2: Transcription** | Pre-processing (200–300 DPI), line-level transcription + bounding boxes, Answer Mapper | Planned |
| **Phase 3: Evaluation & Scoring** | Evaluation Agent, evidence verification rules, deterministic scoring engine | Planned |
| **Phase 4: Highlights & Review** | Localization resolver, interactive PDF/Konva highlight viewer, audit edits | Planned |
| **Phase 5: Batch & Reports** | BullMQ stage queues, SSE progress monitor, budget caps, CSV/XLSX/PDF exports | Planned |
| **Phase 6: Hardening & Launch** | Security audit, load/adversarial tests, gold-dataset benchmarking | Planned |

---

## License

Private academic & product development repository.
