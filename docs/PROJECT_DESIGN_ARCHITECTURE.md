# Zenoxi Project Design and Architecture

**Document type:** Project Design and Architecture (PDA)
**Status:** Describes the implemented product and current production topology
**Last reviewed:** 2026-12-01

This document is the project-level design overview. For how to operate or use a feature, see the linked guides at the
end. It distinguishes shipped behavior from possible future work; it is not a promise that every listed integration
is enabled in every environment.

## 1. Project summary

Zenoxi is a web-based AI workspace. It combines conversational AI, web search and document Q&A; resume analysis and
source-grounded resume creation; and website agents that answer from business-provided information. Signed-in users
can continue linked conversations through supported Instagram and WhatsApp integrations.

The production frontend is hosted on Vercel. The EC2 instance in Sydney serves as the primary API, and Render is kept
as a backup API. Both backends use MongoDB Atlas. EC2 can access Amazon Bedrock through its instance role; OpenRouter
is also supported by the backend and is used by the Render configuration.

## 2. Goals and boundaries

### Product goals

- Provide one place for chat, search and document questions.
- Help users compare a resume with a job description, improve wording without inventing experience, and export a
  readable one-page resume.
- Let a user create a resume with either an imported source resume or manual entry, with a target role entered
  independently of whether a resume was uploaded.
- Turn verified project notes into editable, concise resume bullets and prompt for missing details.
- Let businesses create and manage website assistants grounded in their own approved content.
- Keep review and user control in the loop for AI-generated resume content.

### Current scope

- Web frontend with sign-in, chat, file Q&A, ATS checks, tailoring, guided resume building and Project Coach.
- Website agent builder, embedded public widget, lead management and admin tools.
- Optional Meta messaging integrations for Instagram and WhatsApp.
- PDF and Word resume export; A4 preview and one-page fit information.
- Aggregate landing-page visit and successful-generation counters.

### Explicit boundaries

- ATS match scores are estimates and do not predict a specific employer's screening result.
- Unsupported skills, metrics, duties or project impact should not be represented as verified experience.
- The app does not promise interviews, employment outcomes or that an AI-generated document is error-free.
- Integrations and capacity depend on the configured provider, account permissions and current provider limits.

## 3. Users and primary workflows

| User | Main workflow |
|---|---|
| Visitor | Learn about Zenoxi, review public feature pages, view aggregate usage counts, and sign in to use workspace tools. |
| Signed-in user | Chat, search the web, ask questions about uploaded documents, analyze/tailor/export resumes, save a guided-builder draft, or use Project Coach. |
| Website-agent owner | Configure a business assistant and knowledge, test and install the widget, then manage leads, messages and analytics. |
| Platform admin | Review system activity, users, agent status, email logs, service configuration and AWS credit usage. |
| Instagram or WhatsApp user | Message the connected bot and, where configured, link a conversation to the web app. |

### Resume workflow

1. The user imports a PDF, DOCX or text resume, or enters resume details manually.
2. The user may enter a target job title and job description whether or not a resume file was uploaded.
3. If no title is supplied, the system may suggest roles from the submitted resume evidence.
4. The user reviews the editable Professional Summary, skills, experience, education and project details.
5. The system can analyze keyword/evidence coverage against the job description and show an A4 preview.
6. The user reviews and exports the resume as PDF or DOCX.

### Project Coach workflow

The user describes the project's problem, personal work and outcome. The tool drafts bullet options from those notes
and asks for missing evidence. The user checks and edits each bullet before adding it to a resume.

## 4. Functional design

### Chat and documents

- Signed-in chat history is stored in MongoDB and isolated by account.
- Replies stream to the browser as newline-delimited JSON.
- Optional web search adds numbered sources to the response.
- Supported uploaded documents are parsed for text so the model can answer questions; chat attachments are associated
  with the chat, while the original upload is not retained as a file by the document parser.
- A linked messaging conversation can be continued in the web app using a short-lived code or private link.

### Resume analysis and generation

- The ATS analyzer extracts skill mentions from both lists and prose, groups explicit alternatives such as
  “MySQL, PostgreSQL or MongoDB,” and reports keyword plus formatting checks.
- Tailoring uses the job description and supplied resume evidence. Unsupported skills are suggestions for the user to
  confirm, not facts that should be inserted automatically.
- Resume summaries use the target role, evidence of what the candidate built, and fit to the role. Education is
  represented in its own section rather than repeated as filler in the summary.
- Generated resume sections place Projects before Skills. Project bullets should describe the problem, the candidate's
  work and the outcome when those details are present and verifiable.
- Export uses a measured layout to fit one A4 page where possible; the preview indicates page size and fit.
- Guided-builder drafts are saved per signed-in user with a revision number. Analysis/tailoring source files and
  generated text are not persisted by those requests; saved builder drafts are persisted until cleared or replaced.

### Website agents

- Owners add profile information and knowledge sources such as pages, text and files.
- The public widget checks allowed origins and only answers from configured agent information.
- Inquiries are stored as leads; owners can review conversations, update lead status, export data and configure
  supported email workflows.

## 5. System architecture

```mermaid
flowchart LR
  U[Browser] --> V[Vercel frontend and API proxy]
  V -->|primary| E[EC2 FastAPI API]
  V -->|fallback route| R[Render FastAPI API]
  E --> M[(MongoDB Atlas)]
  R --> M
  E --> B[Amazon Bedrock, when configured]
  E --> O[OpenRouter, when configured]
  R --> O
  E --> S[Tavily or fallback search]
  R --> S
  X --> R
  E --> G[Google, Brevo, Meta APIs]
  R --> G
```

| Layer | Technology and role |
|---|---|
| Frontend | React 18 and Vite; user interface, client-side navigation, A4 preview and authenticated API calls. |
| API | Python 3.12, FastAPI and Pydantic settings; authentication, streaming, file processing, ATS, resume export, agents and admin routes. |
| Database | MongoDB Atlas; accounts, sessions, chats, agent data, saved resume-builder drafts and aggregate site events. |
| Model providers | Bedrock and OpenRouter according to backend configuration; use the EC2 instance role for Bedrock rather than static credentials. |
| Search and integrations | Tavily with fallback search providers, Google identity verification, Brevo/SMTP mail, Meta Graph API. |
| Hosting | Vercel frontend/proxy, Sydney EC2 primary API and Render backup API. |

See [Architecture](ARCHITECTURE.md) for module-level details and collection definitions.

## 6. Data and privacy design

- Authentication uses expiring email codes or Google sign-in. The database stores session-token hashes, not raw
  session tokens.
- Chat, agent and lead data persist according to the user's account and product workflow.
- Guided-builder drafts persist in `resume_builder_drafts`, keyed to the signed-in account and updated by revision.
- Resume analysis and tailoring requests do not store the uploaded source file or generated text. Users can choose to
  save a guided-builder draft; later saves replace the user's prior draft.
- The `site_events` collection stores anonymous event IDs, event type and date for visit and successful-generation
  counts. These figures are aggregate event counts, not counts of unique people.
- Website-agent owners' uploaded brochure files are retained for the agent's email feature and removed with the
  agent.
- Secrets belong in host environment settings, never in the frontend bundle or source control.

Refer to [Security](../SECURITY.md) and the public Privacy Policy for policy and limitations.

## 7. Quality attributes and constraints

| Attribute | Design approach / constraint |
|---|---|
| Privacy | Per-user ownership checks, short-lived codes, hashed sessions, and evidence review for generated resumes. |
| Security | HTTPS, signed Vercel-to-EC2 proxy requests, instance-role AWS access, upload validation, website-reader SSRF protection, and agent origin/rate checks. |
| Availability | EC2 is primary and Render is retained as backup; Vercel API routes support primary and fallback origins. Provider free-tier sleep, quotas and account limits still apply. |
| Streaming | Chat responses stream through FastAPI and Vercel functions; proxy buffering is disabled in the EC2 Nginx configuration. |
| Resume readability | Standard sections, single-column output, A4 preview and measured one-page PDF layout. User review remains required. |
| Analytics | Anonymous event counters are deduplicated by event ID; they do not identify or count unique people. |
| Scalability | API logic is mostly stateless with shared MongoDB state; scheduled jobs use a database lock. Current EC2/Render sizing and third-party quotas limit throughput. |

## 8. Deployment and release design

- Pushes to the `main` branch trigger the Vercel production deployment for the `frontend` root directory.
- Vercel proxies ordinary API requests through server-side functions using `EC2_API_ORIGIN`, `RENDER_API_ORIGIN` and
  `API_PROXY_SECRET`. `/api` targets the configured primary; `/render-api` is a separate Render route. The proxy does
  not automatically retry a failed EC2 request against Render.
- Large authenticated uploads can use a configured direct-upload origin to avoid Vercel Hobby's request-body cap.
- EC2 serves as the primary backend and may use Bedrock through its attached IAM role. Render remains available as a
  separate backup and uses its independently configured model provider.
- Keep MongoDB Atlas network access limited to required backend egress addresses where practical.
- Confirm health and database connectivity for each backend and verify public feature URLs after a release.
- Keep Render settings and deployment available for rollback; do not assume a Vercel push changes the Render service.

See [Deployment](DEPLOYMENT.md), [EC2 and Bedrock deployment](../DEPLOY.md) and [Configuration](CONFIGURATION.md).

## 9. Testing and acceptance

Before a product release, run the backend unit tests and production frontend build. Then check the core workflows:

- Auth and private chat ownership; streaming reply; web search citations; PDF/DOCX question answering.
- ATS skills found in sentences and explicit OR alternatives counted as one requirement group.
- Resume tailoring uses source-backed content and exports a readable A4 PDF/DOCX.
- Guided builder accepts manual and imported resumes, target role with or without a resume, optional job description,
  saved draft, role suggestions, editable summary, A4 preview and export.
- Project Coach returns editable bullets and asks for missing evidence without inventing metrics.
- `/guided-resume-builder` and `/project-coach` load directly; links, metadata and sitemap entries are present.
- Site counters update as anonymous aggregate events.
- Check EC2 and Render health endpoints and verify Render fallback remains available.

The detailed checklist is in [Development](DEVELOPMENT.md).

## 10. Current limitations and future decisions

- ATS scoring is a heuristic. Different applicant-tracking systems parse and rank resumes differently.
- Resume import and AI suggestions can make mistakes; the user must compare them with the source and correct them.
- A one-page fit is not guaranteed for content that exceeds the supported page layout.
- Public model/search quotas, cloud credits and free-plan limits can change and may interrupt requests.
- Meta messaging availability depends on app review, account roles, tokens and webhook configuration.
- Kubernetes is not required for the current single-primary plus backup deployment. Revisit orchestration only if
  measured scale or availability needs justify its operational cost.

## Related documents

- [README](../README.md) — project overview and local startup
- [User guide](USER_GUIDE.md) — user-facing workflows
- [API reference](API.md) — routes and payloads
- [Architecture](ARCHITECTURE.md) — implementation details and data collections
- [Configuration](CONFIGURATION.md) — environment settings
- [Deployment](DEPLOYMENT.md) — production operations and rollback
- [Security](../SECURITY.md) — security design and reporting
- [Changelog](../CHANGELOG.md) — product changes
