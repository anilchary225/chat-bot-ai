# Zenoxi on EC2 with a Render fallback

Production browser traffic goes through Vercel. Both hosts run the same FastAPI app. EC2 can use Bedrock as its primary model provider, with OpenRouter as its fallback. Render uses OpenRouter.

The Sydney EC2 instance is the primary API and Render remains the backup. Vercel's same-origin API functions route
requests to the configured backend origins. The current GitHub production branch is `main`; pushing to it starts the
Vercel deployment. Confirm Render's own deployment policy separately. Never commit backend `.env` files, AWS keys,
proxy secrets or generated personal resume PDFs.

## Configure EC2

1. Create an EC2 Linux instance. In the security group, allow TCP 443 from the internet, TCP 80 if your certificate validation requires it, and restrict SSH to your admin IP (or use Systems Manager Session Manager). Keep port 8000 private. Point a stable DNS hostname at the instance and provision a trusted TLS certificate for it. Use that host in Vercel as `https://<EC2_API_HOST>`.
2. Install Python 3.12, Nginx, Node.js and PM2. Check out the repository, then run from its root:
   ```sh
   python3.12 -m venv backend/.venv
   backend/.venv/bin/python -m pip install -r backend/requirements.txt
   cp backend/.env.example backend/.env
   chmod 600 backend/.env
   ```
3. Configure `backend/.env` outside version control. Use the same MongoDB database, `AUTH_SECRET`, auth provider configuration and relevant integration settings as Render. Allow both hosts to reach MongoDB. Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` on EC2 and keep the existing Render OpenRouter config. Use independent OpenRouter capacity if you want the backup to survive a quota outage on EC2. Set `BACKGROUND_JOBS=false` on EC2 while Render handles scheduled jobs. Keep existing inbound webhooks on Render. Set `PUBLIC_API_URL=https://zenoxi.vercel.app` for newly generated URLs on EC2.
4. Generate a shared proxy secret with `openssl rand -hex 32`. Store it as `API_PROXY_SECRET` in the EC2 backend, Render backend and Vercel server environment. Set `REQUIRE_SIGNED_API_PROXY=true` on EC2. Keep it false on Render for legacy direct clients and existing email links. On Render, the signed IP takes precedence, then Render's public Cloudflare ingress supplies the IP for direct clients. Keep the Render service on its public ingress and check that caller-supplied `CF-Connecting-IP` is overwritten.
5. For a fresh host, the sample PM2 file can start Uvicorn. The currently running production instance is managed by its existing system service; do not run a second PM2 copy alongside it. Install the [Nginx template](deploy/ec2/nginx.conf.example) as a site, substitute the hostname and certificate paths, and run `sudo nginx -t` before reloading Nginx. Check `curl -fsS https://<EC2_API_HOST>/api/health` for a connected database. The sample binds Uvicorn to loopback and disables automatic forwarding-header trust. The proxy signature carries the visitor IP across Vercel and Nginx.
6. If you use Session Manager, attach an EC2 instance profile with the required SSM permissions. Use IMDSv2 for instance metadata.

## Enable Bedrock on EC2

1. Attach an EC2 instance role with `bedrock:InvokeModel` and `bedrock:InvokeModelWithResponseStream`. For Nova 2 Lite's global profile from Sydney, scope both actions to the Sydney inference profile, Sydney foundation model and regionless global foundation model. Follow the [AWS global inference policy example](https://docs.aws.amazon.com/bedrock/latest/userguide/global-cross-region-inference.html). The global profile can process requests in other AWS Regions. Let the SDK use the instance role for credentials.
2. Set these values in EC2's `backend/.env`. Keep `BEDROCK_MODEL_ID` empty on Render. [Nova 2 Lite model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html)
   ```dotenv
   AWS_REGION=ap-southeast-2
   BEDROCK_MODEL_ID=global.amazon.nova-2-lite-v1:0
   ```
3. Restart the backend using the process manager configured on that host (system service on the current production EC2; PM2 is shown as an alternative for a fresh setup). Test one chat and one resume completion from an isolated preview before switching production traffic. Check backend logs for `provider=bedrock`. Playground access alone does not verify the EC2 role.
4. To test fallback on the isolated preview, temporarily set an invalid model ID and restart. Both operations should succeed via OpenRouter and log `provider=openrouter`. Restore the valid ID. Clear the model ID and restart to use OpenRouter directly. A Bedrock stream that already sent text reports an interruption instead of replaying.

## Configure Vercel

Use the existing Vite project with root directory `frontend`. Remove any production `VITE_API_URL` override so browser requests use same-origin routes. Set the following server-side values in Preview first, then Production when authorized:

| Variable | Purpose |
| --- | --- |
| `EC2_API_ORIGIN` | HTTPS EC2 API origin, without `/api`. If unset, `/api` uses Render for a planned cutover or rollback. |
| `RENDER_API_ORIGIN` | HTTPS Render origin, without `/api`. The current app URL is the default. |
| `API_PROXY_SECRET` | Shared secret from the backend configuration. Keep it out of Vite variables. |

Vercel rewrites `/api/:path` and `/render-api/:path` through streaming Node handlers. These sign the platform-provided IP and forward requests to the configured HTTPS origin. Existing SPA rewrites follow the API routes. Keep Fluid compute enabled for the 120-second function setting.

On Vercel Hobby, set `VITE_EC2_UPLOAD_ORIGIN` to the EC2 HTTPS origin and set
`ALLOW_DIRECT_UPLOADS=true` on EC2 with the provided Nginx config and loopback-only
Uvicorn settings. Supported authenticated multipart uploads of files 4 MiB or
larger then go directly to EC2, preserving the 10 MiB app limit. Nginx sets
`X-Real-IP` from its connection, and the backend limits the exception to the upload
routes. For an alternate Render backend, also set `VITE_RENDER_UPLOAD_ORIGIN` to
its public HTTPS origin. Resume analysis and general tailoring can use that
direct route after Render wakes if EC2 is unavailable. The backend must allow the
frontend origin in its CORS settings for direct uploads.

The read and safe POST fallback waits up to 90 seconds for Render to wake, then submits the actual request once. The external widget also retries its public config read while Render wakes. Existing widget snippets with an explicit backend URL still use that URL.

Automatic replay excludes actions with side effects, including chat and widget messages, chat or agent creation, uploads that store documents, sign-in, code emails, lead submissions, report sends, administrative writes, and agent test chat (it can write an answer cache). Some chat reads with a linked-chat key can claim ownership, so repeat reads use the same signed-in identity. Keep production mutations single-attempt until their server-side idempotency behavior is designed and verified. A stream that has already started is never replayed.

## Verify before cutover

- In Preview, check `/api/health` and `/render-api/health`. Sign in and confirm the same session and chats work through both origins.
- Verify an EC2 reply and live NDJSON tokens, plus resume tailoring and exports. Confirm the expected provider in server logs and test a 10 MB upload.
- Point the Preview EC2 origin to an unreachable test endpoint or stop the test backend. Check that a chat list read and resume analysis retry on Render after its cold start. Check that `401`, `403`, and `429` stay on the first origin. Verify that chat writes and email sends never replay.
- Compare different client networks and send fake forwarding headers in Preview. The rate counter should distinguish genuine IPs and ignore injected IPs. Verify older widget embeds and current production webhooks before cutover.
- Confirm unrelated direct SPA links, including `/resume` and `/admin`, still load.

## Switch to Render before AWS Free plan expiry

- [ ] Check the Free plan end date and remaining credits in AWS Billing. Set a reminder before the earlier limit.
- [ ] Confirm Render's OpenRouter configuration, capacity and database health. Test sign-in, NDJSON chat, resume exports, widget config and existing webhooks.
- [ ] For a Hobby rollback, set Vercel Production `VITE_API_URL` to the direct Render origin, clear the EC2 origin variables, and redeploy. Direct Render calls preserve large uploads.
- [ ] Repeat the production smoke checks and check for any external webhook, widget or email links that still target AWS.
- [ ] After confirming the switch, stop or remove unused AWS resources as appropriate and check Billing for remaining volumes, snapshots and public IPs.

## Show AWS credits in Zenoxi Admin

Open **Admin → AWS Free Tier**. The page shows remaining credits, estimated credits used,
the plan end date, and a countdown. It warns at 14 days before expiry, at $10 or less,
and when the Free plan is reported expired or the credits reach zero.

For live data, attach a read-only instance role to EC2. The minimal policy statement is
`{"Effect":"Allow","Action":"freetier:GetAccountPlanState","Resource":"*"}`.
Set `AWS_FREE_TIER_LIVE=true` only on EC2. Boto3 uses the instance role and the
AWS billing endpoint in `us-east-1`, regardless of the EC2 region. Leave personal AWS
access keys out of the app. Successful reads are recorded in the shared database so
Render can show the last known balance if EC2 is unavailable. The screen identifies
balances over five minutes old as last known.

Set `AWS_FREE_TIER_TOTAL_CREDITS_USD` on both hosts to the total credits awarded for
the plan, including any bonus credits. AWS reports the remaining balance, so
credits used is an estimate based on that configured total. Update the total when
AWS awards more credits. For the current account, use `AWS_FREE_TIER_TOTAL_CREDITS_USD=200`.
The live balance is account-wide and reflects eligible Bedrock and EC2 charges once
AWS applies them. Use AWS Cost Explorer filtered to Amazon Bedrock for a service-level cost breakdown.

Without live access, you can set `AWS_FREE_TIER_SNAPSHOT_REMAINING_USD` and
`AWS_FREE_TIER_END_AT` on both hosts using the latest values in AWS Billing. Include
the timezone in the end timestamp. The countdown still runs, and the screen labels
the balance as a manual snapshot. The admin warnings appear in the dashboard.
