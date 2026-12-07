# STRIKE — Online Coding Practice & DSA Platform

STRIKE is a full-stack Data Structures & Algorithms (DSA) coding practice, online code execution, and developer profile platform. Users can browse curated coding challenges, write and execute code in C++, Java, and JavaScript inside an integrated Monaco editor, get contextual hints from an AI tutor powered by Google Gemini, watch video editorials, and track their progress via developer analytics profiles. Administrators can create, update, delete, and attach Cloudinary video editorials to problems through a role-protected Admin Workspace.

- **Live Frontend (Vercel):** https://strike-beryl.vercel.app
- **Live Backend API (Render):** https://strike-backend-m7zz.onrender.com
- **Repository:** https://github.com/55-prince/Strike_

---

## Table of Contents

- [Core Features](#core-features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema Overview](#database-schema-overview)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Local Development Setup](#local-development-setup)
- [Deployment Architecture (Vercel + Render)](#deployment-architecture-vercel--render)

---

## Core Features

### Learner Experience
- **Authentication & Session Security:** Registration and login with `bcrypt` password hashing, `validator` checks, and 7-day JWT sessions (`jsonwebtoken`). Auth supports both `httpOnly` cookies (auto-switching between `SameSite=Lax` locally and `SameSite=None; Secure` over HTTPS in production) and `Authorization: Bearer <token>` headers stored in `localStorage` via Axios interceptors for cross-origin reliability. Logout invalidates tokens in a Redis blocklist (`token:<jwt>`).
- **Problem Discovery & Filtering:** Search problems by title and filter by difficulty (`easy`, `medium`, `hard`), topic tags (`Array`, `LinkedList`, `Graph`, `Dp`, `Tree`, `Binary Search`, `Sliding Window`, `Depth-First Search`, `Breadth-First Search`, `Union Find (DSU)`, `String`, `Hash Table`), solved/unsolved status, and company track.
- **Multi-Language Code Execution (Judge0 CE):** Split-pane workspace (`ProblemPage.jsx`) featuring Monaco Editor (`@monaco-editor/react`), built-in stopwatch, and standalone `stdin`/`stdout` runner templates for:
  - **C++** (Judge0 Language ID `54`)
  - **Java** (Judge0 Language ID `62`)
  - **JavaScript (Node.js)** (Judge0 Language ID `63`)
  - **Run Code** executes against `visibleTestCases` and returns Base64-decoded stdout/stderr/compile details; **Submit Code** evaluates against `hiddenTestCases`, records runtime/memory metrics in MongoDB, and marks solved problems on the user record.
- **STRIKE AI Doubt Assistant:** Slide-over resizable AI chat drawer (`ChatAi.jsx` + `solveDoubt.js`) powered by Google Gemini (`gemini-2.5-flash`). Automatically injects the active problem title, description, visible test cases, starter code, and the student's current editor code into the system prompt.
- **Editorial Video Player:** Embedded video walkthroughs (`Editorial.jsx`) served via Cloudinary URLs when available for a problem.
- **Developer Profiles & Analytics:** Public/private profile views (`/profile`, `/profile/:username`, `/settings`) featuring solved-difficulty breakdowns, topic skill stats, submission activity heatmap, recent activity tabs, follow/unfollow relationships, and editable profile metadata (bio, headline, company, school, social links, preferred language).

### Admin Workspace
Role-gated routes (`role === 'admin'`) accessible at `/admin`:
- **Create Problem (`/admin/create`):** Zod + React Hook Form multi-section builder (`AdminPanel.jsx`). Before saving a new problem to MongoDB, `createProblem` compiles and runs every language's `referenceSolution` against all `visibleTestCases` via Judge0 CE (`status_id === 3` required).
- **Update Problem (`/admin/update` & `/admin/update/:problemId`):** Searchable problem table (`AdminUpdate.jsx`) and pre-populated editor that re-verifies reference solutions on Judge0 when visible test cases or solutions change.
- **Delete Problem (`/admin/delete`):** Safely inspect and remove problems from the catalog.
- **Editorial Video Management (`/admin/video` & `/admin/upload/:problemId`):** Server-signed direct browser-to-Cloudinary video uploads (`generateUploadSignature` -> direct Cloudinary upload -> `saveVideoMetadata`) and video deletion.

---

## System Architecture

```mermaid
flowchart LR
    User["User Browser<br/>React 19 + Vite SPA<br/>(Vercel)"] -->|HTTPS REST + Cookies/Bearer| API["Express 5 API Server<br/>Node.js<br/>(Render)"]

    subgraph DataLayer["Data & Cache Layer"]
        Mongo[("MongoDB Atlas<br/>Mongoose Models:<br/>User, Problem, Submission,<br/>SolutionVideo, UserProfile")]
        Redis[("Redis Cloud<br/>JWT Logout Blocklist")]
    end

    subgraph ExternalServices["External Execution & Media Services"]
        Judge0["Judge0 CE (RapidAPI)<br/>C++ / Java / JS Sandbox"]
        Gemini["Google Gemini API<br/>gemini-2.5-flash"]
        Cloudinary["Cloudinary<br/>Signed Video Uploads & CDN"]
    end

    API --> Mongo
    API --> Redis
    API -->|Base64 Batch Submit & Poll| Judge0
    API -->|Contextual Doubt Chat| Gemini
    API -->|Upload Signature & Resource Check| Cloudinary
    User -->|Direct Signed Video Upload| Cloudinary
```

### Request & Execution Flow
1. **Authentication:** On app load, `App.jsx` dispatches `checkAuth` (`GET /user/check`). `axiosClient.js` sends both `withCredentials: true` cookies and an `Authorization: Bearer <token>` header (aligned for loopback dev hosts or cross-origin production deployments). `authToken.js` verifies the JWT signature, confirms the user exists in MongoDB, and checks Redis for logout revocation.
2. **Code Run / Submit:** `POST /submission/run/:id` or `POST /submission/submit/:id` Base64-encodes `source_code`, `stdin`, and `expected_output`, sends a batch to Judge0 CE (`base64_encoded=true`), polls `submitToken` until all results complete (`status_id > 2`), decodes output fields (`decodeJudge0Submission`), and persists submission metrics on `/submission/submit/:id`.
3. **Admin Problem Verification:** Creating or updating a problem triggers server-side execution of all 3 reference solutions (`C++`, `Java`, `JavaScript`) against `visibleTestCases` on Judge0 before writing to MongoDB.

---

## Tech Stack

### Frontend
| Category | Technology |
|---|---|
| Framework | React `^19.1.0`, Vite `^6.3.5` |
| Routing | React Router DOM `^7.18.1` (`react-router` `^7.6.0`) |
| State Management | Redux Toolkit `^2.8.2`, React Redux `^9.2.0` |
| Styling & UI | Tailwind CSS `^4.3.2` (`@tailwindcss/vite`), DaisyUI `^5.6.17`, Framer Motion `^12.42.2`, Lucide React `^0.511.0` |
| Code Editor | Monaco Editor (`@monaco-editor/react` `^4.7.0`) |
| Forms & Validation | React Hook Form `^7.56.4`, Zod `^3.25.7`, `@hookform/resolvers` `^5.0.1`, React Select `^5.10.2` |
| HTTP Client | Axios `^1.9.0` |

### Backend
| Category | Technology |
|---|---|
| Runtime & Server | Node.js, Express `^5.1.0` |
| Databases | MongoDB (`mongoose` `^8.14.0`), Redis (`redis` `^5.0.0`) |
| Auth & Security | `jsonwebtoken` `^9.0.2`, `bcrypt` `^5.1.1`, `cookie-parser` `^1.4.7`, `cors` `^2.8.5`, `validator` `^13.15.0` |
| Integrations | Judge0 CE via RapidAPI (`axios` `^1.9.0`), Google Gemini (`@google/genai` `^1.3.0`), Cloudinary (`cloudinary` `^2.6.1`) |
| Config | `dotenv` `^16.5.0`, `nodemon` `^3.1.14` (dev) |

### Hosting
- **Frontend:** Vercel (SPA routing configured via `frontend/vercel.json`)
- **Backend:** Render Web Service (`node src/index.js`)

---

## Project Structure

```text
Strike/
├── README.md
├── backend/
│   ├── package.json
│   └── src/
│       ├── index.js                      # Express app setup, CORS, middleware, DB/Redis startup
│       ├── migrate.js                    # Database migration helper script
│       ├── config/
│       │   ├── db.js                     # MongoDB Atlas connection via Mongoose
│       │   └── redis.js                  # Redis Cloud client with reconnect strategy
│       ├── middleware/
│       │   ├── userMiddleware.js         # Authenticated user guard
│       │   └── adminMiddleware.js        # Authenticated admin role guard
│       ├── models/
│       │   ├── problem.js                # Problem statements, test cases, starter & reference code
│       │   ├── solutionVideo.js          # Cloudinary video metadata per problem
│       │   ├── submission.js             # User submission verdicts, runtime, memory
│       │   ├── user.js                   # User accounts, solved problem refs, profile basics
│       │   └── userProfile.js            # Extended profile stats, social graph, badges, rating
│       ├── routes/
│       │   ├── aiChatting.js             # /ai/*
│       │   ├── problemCreator.js         # /problem/*
│       │   ├── submit.js                 # /submission/*
│       │   ├── userAuth.js               # /user/*
│       │   ├── userProfile.js            # /profile/*
│       │   └── videoCreator.js           # /video/*
│       ├── controllers/
│       │   ├── solveDoubt.js             # Gemini AI DSA tutor controller
│       │   ├── userAuthent.js            # Register, login, logout, adminRegister, deleteProfile
│       │   ├── userProblem.js            # Problem CRUD, tags, solved & submission queries
│       │   ├── userProfile.js            # Profile read/update and follow toggling
│       │   ├── userSubmission.js         # Judge0 runCode and submitCode handlers
│       │   └── videoSection.js           # Cloudinary upload signature, save, and delete
│       └── utils/
│           ├── authToken.js              # JWT sign/extract/verify + Redis blocklist check
│           ├── cookieOptions.js          # Local vs production HTTPS cookie configuration
│           ├── problemUtility.js         # Judge0 language mapping, batch submit & polling
│           └── validator.js              # Input validation helper
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── vercel.json                       # SPA fallback rewrite to /index.html
    └── src/
        ├── App.jsx                       # Route definitions + ProtectedRoute & AdminRoute guards
        ├── main.jsx                      # React root & Redux Provider
        ├── authSlice.js                  # Auth Redux slice (register, login, checkAuth, logout)
        ├── store/
        │   ├── store.js                  # Redux store configuration
        │   └── problemSlice.js           # Problem catalog & solved list caching
        ├── utils/
        │   └── axiosClient.js            # Base URL resolver, credentials, Bearer token interceptor
        ├── pages/
        │   ├── Homepage.jsx              # Landing page layout
        │   ├── Login.jsx                 # Login form
        │   ├── Signup.jsx                # Registration form
        │   ├── PracticePage.jsx          # Problem list, filters, calendar, navigation
        │   ├── ProblemPage.jsx           # Split IDE workspace, Judge0 runner, AI drawer, editorial
        │   ├── ProfilePage.jsx           # User profile, heatmap, stats, settings modal
        │   └── Admin.jsx                 # Admin Workspace hub
        ├── components/
        │   ├── AdminPanel.jsx            # Create & update problem form with Zod validation
        │   ├── AdminUpdate.jsx           # Searchable problem table for editing
        │   ├── AdminDelete.jsx           # Problem deletion interface
        │   ├── AdminVideo.jsx            # Editorial video list & management
        │   ├── AdminUpload.jsx           # Signed Cloudinary video upload UI
        │   ├── ChatAi.jsx                # STRIKE AI chat assistant component
        │   ├── Editorial.jsx             # Video editorial player
        │   ├── SubmissionHistory.jsx     # Per-problem user submission history
        │   └── profile/                  # OverviewStatsCard, ProfileEditModal, RecentActivityTabs,
        │                                 # SkillsCard, SolvedProgressCard, SubmissionHeatmap
        └── new_components/               # Landing page sections (Navbar, Hero, Courses, Articles,
                                          # Features, FAANGSection, Mentors, Testimonials, Footer)
```

---

## Database Schema Overview

| Model | Collection | Key Fields |
|---|---|---|
| `User` | `users` | `firstName`, `lastName`, `emailId` (unique), `username` (unique sparse), `password` (bcrypt), `role` (`user` \| `admin`), `problemSolved` (`ObjectId[]` ref `problem`), `avatarUrl`, `bio`, `location`, `githubUrl`, `websiteUrl`, `profileVisibility` |
| `Problem` | `problems` | `title`, `description`, `difficulty` (`easy` \| `medium` \| `hard`), `tags` (enum of 12 DSA topics), `visibleTestCases` (`input`, `output`, `explanation`), `hiddenTestCases` (`input`, `output`), `startCode` (`language`, `initialCode`), `referenceSolution` (`language`, `completeCode`), `problemCreator` (ref `user`) |
| `Submission` | `submissions` | `userId`, `problemId`, `code`, `language` (`javascript` \| `c++` \| `java`), `status` (`pending` \| `accepted` \| `wrong` \| `error`), `runtime`, `memory`, `errorMessage`, `testCasesPassed`, `testCasesTotal` (indexed by `{ userId, problemId }`) |
| `SolutionVideo` | `solutionvideos` | `problemId`, `userId`, `cloudinaryPublicId` (unique), `secureUrl`, `thumbnailUrl`, `duration` |
| `UserProfile` | `userprofiles` | `userId` (unique ref `user`), `headline`, `company`, `school`, `socialLinks`, `followers`, `following`, `communityStats`, `contestStats`, `badges`, `preferredLanguage` |

---

## API Reference

### Health Check
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Returns `{ success: true, message: "Strike backend is running" }` |

### Authentication (`/user`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/user/register` | Public | Register a new user account, set auth cookie, and return `{ user, token }` |
| `POST` | `/user/login` | Public | Authenticate credentials, set auth cookie, and return `{ user, token }` |
| `POST` | `/user/logout` | User | Blocklist current JWT in Redis and clear cookie |
| `GET` | `/user/check` | User | Validate current session and return user details |
| `POST` | `/user/admin/register` | Admin | Register a privileged account |
| `DELETE` | `/user/deleteProfile` | User | Delete the authenticated user and cascade-delete submissions & extended profile |

### Problems (`/problem`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/problem/tags` | Public | Return allowed problem tag enum values |
| `GET` | `/problem/getAllProblem` | User | List all problems (`_id`, `title`, `difficulty`, `tags`) |
| `GET` | `/problem/problemById/:id` | User | Fetch problem details, starter code, reference solutions, and editorial video metadata |
| `GET` | `/problem/problemSolvedByUser` | User | List problems solved by the authenticated user |
| `GET` | `/problem/submittedProblem/:pid` | User | Fetch user's submission history for a specific problem |
| `POST` | `/problem/create` | Admin | Validate reference solutions on Judge0 against visible test cases and create problem |
| `GET` | `/problem/admin/:id` | Admin | Load full problem document (including hidden test cases) for editing |
| `PUT` / `PATCH` | `/problem/update/:id` | Admin | Update problem and re-verify reference solutions if visible cases/solutions changed |
| `DELETE` | `/problem/delete/:id` | Admin | Delete a problem by ID |

### Code Execution (`/submission`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/submission/run/:id` | User | Execute code on Judge0 against `visibleTestCases` and return decoded test results |
| `POST` | `/submission/submit/:id` | User | Grade code on Judge0 against `hiddenTestCases`, store `Submission`, and update `problemSolved` |

### AI Tutor, Video Editorials & Profiles
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/ai/chat` | User | Send conversation history + active problem/editor context to Gemini AI |
| `GET` | `/video/create/:problemId` | Admin | Generate signed Cloudinary upload parameters |
| `POST` | `/video/save` | Admin | Verify uploaded Cloudinary resource and save `SolutionVideo` metadata |
| `DELETE` | `/video/delete/:problemId` | Admin | Remove video from Cloudinary and MongoDB |
| `GET` | `/profile/me` | User | Retrieve authenticated user's profile and analytics |
| `PUT` | `/profile/me` | User | Update authenticated user's profile fields |
| `GET` | `/profile/:identifier` | User | Retrieve a user profile by username or user ID |
| `POST` | `/profile/:identifier/follow` | User | Follow or unfollow a user |

---

## Environment Variables

Create `.env` files inside `backend/` and `frontend/` (both are ignored by `.gitignore`).

### `backend/.env`
| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port (Render assigns this automatically) | `3000` |
| `NODE_ENV` | Set to `production` in deployed environments for secure cookies | `production` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `https://strike-beryl.vercel.app,http://localhost:5173` |
| `DB_CONNECT_STRING` | MongoDB Atlas connection string | `mongodb+srv://<user>:<password>@cluster.mongodb.net/strike` |
| `REDIS_PASS` | Redis Cloud password | `<your-redis-password>` |
| `JWT_KEY` | Secret key used to sign/verify JWTs | `<your-jwt-secret>` |
| `JUDGE0_KEY` | RapidAPI key for `judge0-ce.p.rapidapi.com` | `<your-rapidapi-key>` |
| `GEMINI_KEY` | Google Gemini API key for `@google/genai` | `<your-gemini-api-key>` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `<your-cloud-name>` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `<your-cloudinary-api-key>` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `<your-cloudinary-api-secret>` |

### `frontend/.env`
| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the Strike backend API | `http://localhost:3000` (local) / `https://strike-backend-m7zz.onrender.com` (prod) |

---

## Local Development Setup

### Prerequisites
- Node.js (v18+ recommended) & npm
- MongoDB Atlas URI + Redis Cloud instance
- API keys for RapidAPI Judge0 CE, Google Gemini, and Cloudinary

### 1. Clone the Repository
```bash
git clone https://github.com/55-prince/Strike_.git
cd Strike_
```

### 2. Start the Backend
```bash
cd backend
npm install
# Create backend/.env using the variables listed above
npm run dev   # or: npm start
```
Once connected to MongoDB and Redis, verify the server at `http://localhost:3000/health` (or `5000` if `PORT` is unset).

### 3. Start the Frontend
```bash
cd frontend
npm install
# Create frontend/.env with VITE_API_URL=http://localhost:3000
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Deployment Architecture (Vercel + Render)

### Backend on Render
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `node src/index.js`
- **Important Environment Settings:**
  - Do **not** hardcode `PORT` (Render injects `PORT` dynamically).
  - Set `NODE_ENV=production` so `cookieOptions.js` configures `SameSite=None; Secure` cookies across domains.
  - Set `CORS_ORIGINS` to your deployed Vercel origin (e.g., `https://strike-beryl.vercel.app`).
  - Ensure MongoDB Atlas Network Access allows connections from Render.

### Frontend on Vercel
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite` (`npm run build`, output directory `dist`)
- **SPA Routing:** `frontend/vercel.json` rewrites all paths (`/(.*)`) to `/index.html` so direct visits and refreshes on routes like `/practice`, `/profile`, and `/admin` resolve properly.
- **Environment Variable:** Set `VITE_API_URL` to your deployed Render backend URL (no trailing slash).
