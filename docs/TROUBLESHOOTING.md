# Troubleshooting

Problems seen while building and running Zenoxi, with their causes and fixes.

## Website and API

| Symptom | Cause | Fix |
|---|---|---|
| "Couldn't connect to Zenoxi" banner | Primary backend, proxy or database unavailable | Check Vercel deployment and `/api/health`. If EC2 is down, verify Vercel's configured Render fallback and check Render health before switching traffic. |
| Browser console shows a CORS error | Frontend origin not allowed, often on a direct upload | Set `FRONTEND_ORIGIN` on the backend serving the request to the exact site origin (scheme + host, no trailing slash). |
| New feature pages are missing after a push | Vercel build not complete or route rewrite missing | Check the Vercel production deployment commit and `frontend/vercel.json`; verify `/guided-resume-builder` and `/project-coach` return the app. |
| API requests return proxy errors | `EC2_API_ORIGIN`, `RENDER_API_ORIGIN`, or proxy signing secret mismatch | Verify the Vercel server-side values match the active backend configuration, then redeploy Vercel. Do not put the shared secret in a `VITE_` variable. |
| Blank white page after an action | A component crashed, or an exit animation stalled | Check the browser console; see the `AnimatePresence` note in [Development](DEVELOPMENT.md#conventions). |
| "OpenRouter's free usage limit was reached" | About 50 free requests a day | Wait for the reset, or add credit to OpenRouter. |
| Signed out unexpectedly | Session expired (30 days) or `AUTH_SECRET` changed | Sign in again. |
| `/admin`, `/agents`, `/resume`, `/guided-resume-builder` or `/project-coach` shows Vercel's 404 | Rewrite missing or points to `/index.html`, which clean URLs redirect | In `frontend/vercel.json`, route the SPA path to `/` and redeploy Vercel. |
| **Admin** missing from the sidebar | Email not in `ADMIN_EMAILS` on the backend serving requests, or stale frontend | Set `ADMIN_EMAILS` on the active backend, deploy that service, then reload. |

## Sign-in

| Symptom | Cause | Fix |
|---|---|---|
| "Couldn't send the email right now" | Brevo refused the email; the Render log shows the reason | Search the Render log for `Brevo rejected`. |
| Log: `Brevo rejected the email: 401 … unrecognised IP address` | Brevo's **Authorised IPs** blocking is on and Render's IP changes | Brevo → Security → Authorised IPs → **Deactivate for API keys**. |
| Log shows `200 OK` for `request-code` but no email arrived | Delivered to spam, or the sender isn't verified | Check Spam/Promotions; check Brevo → Transactional → Logs; verify `MAIL_FROM` in Brevo → Senders. |
| Emails always land in spam | Sending from a free address (Gmail) through Brevo | Authenticate your own domain in Brevo and send from it (see [Deployment](DEPLOYMENT.md#5-email-for-sign-in-codes)). |
| Sign-in says "No account with this email yet" (`404`) | That email never signed up | Use **Sign up**, or **Continue with Google** with the same address. |
| "This account has been blocked" (`403`) | An admin blocked the account | An admin can unblock it in **Admin → Users**. |
| No code email | No email provider configured, wrong sender, or spam folder | Check spam; set `BREVO_API_KEY` + `MAIL_FROM`; locally, read the code in the backend log. |
| Brevo rejects mail | `MAIL_FROM` not a verified sender, or it's set to `smtp-relay.brevo.com` | Verify the sender in Brevo and set `MAIL_FROM` to that **email address**. |
| SMTP times out on Render | Render's free plan blocks ports 25/465/587 | Use Brevo's HTTP API instead. |
| Google: "origin is not allowed" | Site origin missing from the OAuth client | Add the exact origin under Authorized JavaScript origins; wait 5 minutes to a few hours. |
| Google button missing | `VITE_GOOGLE_CLIENT_ID` unset or the frontend not rebuilt | Set it on Vercel and redeploy. |
| "Google sign-in isn't set up on the server yet" | `GOOGLE_CLIENT_ID` missing on the backend | Add it on Render (same value as the frontend). |
| Google sign-in fails with a valid account | Client IDs differ between frontend and backend | Make both values identical (watch for a missing `-`). |

## Documents and resume

| Symptom | Cause | Fix |
|---|---|---|
| "This PDF has no selectable text" | Scanned or image-only PDF | Export a text PDF, or paste the text. |
| "Couldn't read this Word file" | Old `.doc` format | Save as `.docx`. |
| Resume tailoring fails | The free model returned invalid JSON twice, or the quota ran out | Try again later; check the OpenRouter limit. |
| Resume PDF says "longer than 1 page" | Very long resume even at the smallest scale | Shorten bullets or project descriptions. |
| Guided builder won't save a draft | Sign-in expired or another tab saved a newer revision | Sign in again; reload the saved draft before editing in multiple tabs. |
| Summary suggestions look generic | Target role/job description is empty or resume evidence is sparse | Add a target role, paste the job description, and include concrete source-backed projects or experience. Review all wording. |
| Project Coach asks for more details | Problem or outcome evidence wasn't included | Add what problem the project addressed and what changed; use numbers only if measured. |
| Landing usage counts do not change | Visit event was already counted for this tab, browser storage is unavailable, or analytics write failed | Reload in a new session and check `/api/site-stats`; counts are best-effort anonymous event totals, not live unique-user analytics. |

## Website Agents and scheduled jobs

| Symptom | Cause | Fix |
|---|---|---|
| Widget doesn't appear on the owner's site | The site's domain isn't in the agent's allowed domains, or the agent is still a draft | Add the domain in **Install** and tap **Go live**. |
| Widget says the assistant is unavailable | Agent disabled by an admin, or its owner is blocked | Check **Admin → Agents**. |
| Lead emails show `failed` in the email log | Brevo IP blocking or an unverified sender | See the Sign-in rows above; the admin **Emails** tab shows the exact error. |
| Reports or follow-ups never arrive | The server sleeps on Render's free plan, so the 30-minute loop doesn't run | Set up cron-job.org (see [Deployment](DEPLOYMENT.md#5c-scheduled-jobs-lead-reports-and-follow-ups)); check **Admin → System → Last run**. |
| cron-job.org test returns `403` | The `X-Cron-Secret` header doesn't match `CRON_SECRET` | Paste the same value in both, with no spaces. |
| cron-job.org test returns `405` | Request method left as GET | Set **POST** in the Advanced tab. |
| Agent replies in English to a Telugu question | Very short mixed messages can be ambiguous to the free model | Ask in a full sentence; the prompt tells the agent to reply in the visitor's language. |

## WhatsApp and Instagram

| Symptom | Cause | Fix |
|---|---|---|
| Webhook "Verify and save" fails | Backend asleep, old code deployed (route returns 404), or verify token mismatch | Wake `/api/health`; confirm `/webhooks/...` returns 403 (not 404) for a wrong token; copy `META_VERIFY_TOKEN` exactly. |
| `POST /webhooks/... 403` in logs | Signature mismatch | `META_APP_SECRET` must equal **App settings → Basic → App secret**. |
| Dashboard "Test" works, real DMs don't arrive | The Instagram account isn't subscribed to the app | `POST https://graph.facebook.com/v23.0/<IG_ACCOUNT_ID>/subscribed_apps` with `subscribed_fields=messages` (see [Messaging setup](MESSAGING_SETUP.md)). |
| Real messages still don't arrive | App is unpublished; only testers' messages (Instagram) or none (WhatsApp) are delivered | Add people as Instagram testers; publish the app after Meta business verification. |
| Messages arrive, but replies fail (`Graph API … 400/401/403` in logs) | Token expired or missing permission | Regenerate the token with `instagram_manage_messages` / `whatsapp_business_messaging`. |
| Instagram account missing when creating a token | Not connected to the business portfolio | Business settings → Accounts → Instagram accounts → Add; assign it to the app and system user. |
| "Select a configuration in Step 1" | Unified login needs a configuration | Instagram API → API setup with Unified login → **Create new configuration** first. |
| Tester invite not visible | Instagram app doesn't show invites | On the web: instagram.com/accounts/manage_access → **Tester invites**. |
| `link CODE` says invalid or expired | Codes last 15 minutes and work once | Get a new code from **Continue on…**. |
| WhatsApp test token stops working after a day | The API Setup token expires in 24 hours | Create a permanent system-user token. |

## Getting logs

- **Render:** service → **Logs** (live). Look for lines with `/webhooks/`, `Graph API`, `OpenRouter`,
  `Tavily` or `Traceback`.
- **Browser:** DevTools → Console and Network (filter by the API domain).
