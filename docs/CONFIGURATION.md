# Configuration

All settings come from environment variables. Locally they're read from `backend/.env` and `frontend/.env` (copy
the `.env.example` files). In production set backend values separately in **EC2** and **Render**; set frontend and
server-side proxy values in **Vercel → Settings → Environment Variables**. EC2 is the primary backend and Render is
the retained backup.

> Never commit `.env` files or put secrets in the frontend. Everything starting with `VITE_` is bundled into public
> JavaScript.

## Backend (`backend/.env`, EC2 and Render)

### Core

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | ✅ | | MongoDB connection string (`mongodb+srv://…`). |
| `MONGODB_DATABASE` | | `vac_ai_chat` | Database name. |
| `OPENROUTER_API_KEY` | ✅ | | OpenRouter API key (`sk-or-…`). |
| `OPENROUTER_API_KEY_2` | | | Optional second OpenRouter key, used when the primary key is rate-limited or unavailable. |
| `OPENROUTER_API_KEY_3` | | | Optional third OpenRouter key, tried after the first two. |
| `OPENROUTER_MODEL` | | `openrouter/free` | Model ID; the default picks an available free model. |
| `OPENROUTER_BASE_URL` | | `https://openrouter.ai/api/v1` | OpenAI-compatible API base. |
| `BEDROCK_MODEL_ID` | | empty | Optional Bedrock model or inference profile ID. When set on EC2, the AWS SDK uses the attached instance role; do not add static AWS keys. |
| `AWS_REGION` | | | AWS region for Bedrock, for example `ap-southeast-2`. |
| `FRONTEND_ORIGIN` | ✅ prod | `http://localhost:5173` | Extra allowed CORS origin, e.g. `https://zenoxi.vercel.app`. |
| `PUBLIC_FRONTEND_URL` | ✅ prod | `https://zenoxi.vercel.app` | Website address used in `/web` links and emails. |

### OpenRouter key failover

Set the keys in Render → Environment and in `backend/.env` locally. Zenoxi tries the primary key, then key 2, then
key 3 for chat, website agents, resume tailoring and agent setup. Empty and duplicate keys are ignored.
On quota errors, temporary failures or rejected keys, it tries the next key before any reply text is sent.
Once streaming has begun, it reports an error instead of combining answers from different requests.
Rate-limited keys are temporarily skipped, using OpenRouter's reset time when supplied; otherwise the cooldown is
60 seconds. Cooldowns are local to each server worker and clear on restart. If all keys fail, the request fails.
An agent owner's private key remains separate and does not use the shared platform backups.

Keep `OPENROUTER_MODEL=openrouter/free` to request the free router. Every account's limits still apply;
keys from the same account share its quota. Additional accounts or keys do not guarantee additional capacity.
See [OpenRouter limits](https://openrouter.ai/docs/api_reference/limits).

### Accounts and email

| Variable | Required | Default | Description |
|---|---|---|---|
| `AUTH_SECRET` | ✅ prod | dev value | Long random string used to hash codes and session tokens. Generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Changing it signs everyone out. |
| `GOOGLE_CLIENT_ID` | | | OAuth Web client ID; enables "Continue with Google". Must equal `VITE_GOOGLE_CLIENT_ID`. |
| `BREVO_API_KEY` | one of the email options | | Brevo **API** key (`xkeysib-…`, not the SMTP key). Preferred: works on hosts that block SMTP. |
| `MAIL_FROM` | with email | | Sender address; must be verified in Brevo (or be the SMTP account). |
| `MAIL_FROM_NAME` | | `Zenoxi` | Sender display name. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USERNAME` / `SMTP_PASSWORD` | alternative | `587` | Plain SMTP, e.g. Gmail with an app password. **Blocked on Render's free plan.** |

With no email option set, codes are written to the server log (development only).

### Website Agents and admin

| Variable | Default | Description |
|---|---|---|
| `ADMIN_EMAILS` | | Comma-separated emails that get the Admin dashboard (`/admin`) and `/api/admin/*`, e.g. your own. There's no separate admin password: sign in with that email. |
| `AGENT_DAILY_MESSAGES` | `100` | Maximum visitor messages per agent per day, protecting the shared AI quota. |
| `AGENT_DAILY_MESSAGES_OWN_KEY` | `2000` | The daily limit for agents whose owner added their own OpenRouter key. |
| `AGENT_DAILY_EMAILS` | `50` | Maximum emails per agent per day (owner alerts, visitor confirmations, follow-ups, reports). |
| `PUBLIC_API_URL` | Render URL | This API's public address, used for unsubscribe links in emails; set to the active public backend on each host. |
| `CRON_SECRET` | | Optional. Lets an external scheduler call `POST /api/cron/run` with header `X-Cron-Secret` (setup: [Deployment](DEPLOYMENT.md#5c-scheduled-jobs-lead-reports-and-follow-ups)). |
| `BACKGROUND_JOBS` | `true` | Runs reports and follow-ups inside the server every 30 minutes. A MongoDB lock makes each run happen once, even with several copies. |
| `API_PROXY_SECRET` | | Shared secret used to verify signed requests from the Vercel proxy. Configure the same value in Vercel and the backend. |
| `REQUIRE_SIGNED_API_PROXY` | `false` | Require Vercel proxy signatures on the EC2 primary. Leave disabled on Render if direct backup clients still need to work. |
| `ALLOW_DIRECT_UPLOADS` | `false` | Enables the authenticated large-file upload route for the configured direct upload origin. Use only with the supplied Nginx settings and loopback-bound Uvicorn. |
| `AWS_FREE_TIER_LIVE` | `false` | Enables live read-only AWS Free Tier usage in the admin view when an appropriately restricted AWS role is attached. |
| `AWS_FREE_TIER_TOTAL_CREDITS_USD` | | Credit total used for estimate display; include any promotional credits only when verified in Billing. |
| `AWS_FREE_TIER_SNAPSHOT_REMAINING_USD` | | Optional manual remaining-credit snapshot for accounts without live billing data. |
| `AWS_FREE_TIER_END_AT` | | Optional credit expiration timestamp. |

Owners' own OpenRouter keys are encrypted (Fernet) with a key derived from `AUTH_SECRET`. **Changing `AUTH_SECRET`
signs everyone out and makes saved owner keys unreadable** (owners must re-enter them).

**Brevo IP allow-list:** if Brevo has "Authorised IPs" turned on, it rejects emails from Render (whose IPs change).
Turn it off in Brevo → Security → Authorised IPs, or emails show as `failed` in the agent's email log.

### Web search and documents

| Variable | Default | Description |
|---|---|---|
| `TAVILY_API_KEY` | | Tavily key (`tvly-…`). Without it, or when its quota runs out, free engines are used. |
| `WEB_SEARCH_MAX_RESULTS` | `5` | Results added to the prompt. |
| `DOC_CONTEXT_CHARS` | `24000` | Maximum document text per prompt, shared across a chat's files. |

### WhatsApp and Instagram (see [Messaging setup](MESSAGING_SETUP.md))

| Variable | Description |
|---|---|
| `META_VERIFY_TOKEN` | Any random text; must match the verify token entered in Meta's webhook settings. |
| `META_APP_SECRET` | Meta app secret (**App settings → Basic**); verifies webhook signatures. |
| `GRAPH_API_VERSION` | Graph API version, default `v23.0`. |
| `WHATSAPP_ACCESS_TOKEN` | Permanent system-user token with `whatsapp_business_messaging`. |
| `WHATSAPP_PHONE_NUMBER_ID` | From WhatsApp **API Setup** (an ID, not the phone number). |
| `WHATSAPP_DISPLAY_NUMBER` | The phone number with country code, for the wa.me button (spaces and `+` are ignored). |
| `INSTAGRAM_ACCESS_TOKEN` | Unified-login (`EAA…`) or Instagram-login (`IG…`) token with `instagram_manage_messages`. |
| `INSTAGRAM_USERNAME` | Bot username without `@`. |
| `INSTAGRAM_ACCOUNT_ID` | Instagram account ID (Unified login). Optional: learned from incoming webhooks. |
| `INSTAGRAM_APP_SECRET` | Only for Instagram-login apps; Unified-login apps use `META_APP_SECRET`. |

In `/api/channels`, WhatsApp shows as enabled when the access token, phone number ID and display number are all set; Instagram when the access token and username are set.

## Frontend (`frontend/.env`, Vercel)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | | Local backend URL, usually `http://127.0.0.1:8000`. Leave unset in production so requests use Vercel's same-origin API proxy. |
| `VITE_GOOGLE_CLIENT_ID` | | Same value as the backend's `GOOGLE_CLIENT_ID`. Without it the Google button is hidden. |
| `VITE_EC2_UPLOAD_ORIGIN` | | EC2 HTTPS origin used for authenticated large uploads that exceed Vercel Hobby's request-body limit. |
| `VITE_RENDER_UPLOAD_ORIGIN` | | Optional Render HTTPS origin for direct large uploads when using the Render backup. |

Vercel server-side variables (never prefix these with `VITE_`):

| Variable | Description |
|---|---|
| `EC2_API_ORIGIN` | Primary EC2 HTTPS API origin without `/api`. |
| `RENDER_API_ORIGIN` | Render backup HTTPS API origin without `/api`. |
| `API_PROXY_SECRET` | Same proxy-signing secret configured on the backend. |

Vite reads these **at build time**: after changing them on Vercel, redeploy.

## `render.yaml`

The Render Blueprint declares every backend variable. Secrets use `sync: false`, so Render asks for their values and
they never live in Git.

## Zenoxi landing assistant

The public landing pages use the built-in **Zenoxi Assistant**. It shares the Website Agents rate limits and model configuration. Its public knowledge is maintained in `backend/app/site_assistant_knowledge.md`; update that guide and deploy the backend when public features or policies change. Use visitor-facing information only. Anonymous site visit and successful-resume counts are stored in `site_events`; these are aggregate event totals, not unique visitors.

Set `SITE_ASSISTANT_ENABLED=false` to turn it off. The widget accepts requests from the configured frontend origins and does not offer an inquiry form.

### Account model encryption

Set a stable private `MODEL_ENCRYPTION_SECRET` of at least 32 characters on every backend sharing the database. If omitted, account keys use `AUTH_SECRET` with the same minimum length. Changing the effective secret requires migrating encrypted records or having users enter their keys again. Keep the separate per-agent OpenRouter encryption secret (`AUTH_SECRET`) stable as well.
