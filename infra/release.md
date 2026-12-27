# First public release · Mumbai

Use a separate portfolio database and synthetic data. Keep the public release on hold until the checks at the end pass. Record the account plan, remaining credits, end date and selected region in the release notes. Check access to private ECR, IAM, CloudFormation, Lambda, HTTP API, CloudWatch Logs and Amplify Hosting Basic in Mumbai. Stop at any upgrade or paid add-on prompt. Image storage, builds, traffic, invocation duration and logs consume allowances or credits. Review Billing after each release.

AWS Settings assigns this project to Mumbai (ap-south-1). Verify the private ECR repository URI contains `dkr.ecr.ap-south-1.amazonaws.com` before pushing. Lambda and ECR must share the region. The existing Neon project is in Singapore. Check latency on cold starts and after idle. For another project, set AWS_REGION to its assigned region when running the helper.

## 1. Prepare the revision and database

Use a clean reviewed local commit on `deploy/amplify-neon`. Run commands from the repository root in Bash with Docker, Node 24 and the pinned pnpm. The release can be completed from a local branch with a browser and Docker.

```bash
git rev-parse HEAD
git diff --exit-code HEAD
```

The existing Neon Free project uses AWS Singapore, PostgreSQL 18. Check that the target branch and database are empty in the Neon Tables view. For a populated database inspect `_prisma_migrations` and compare it with `backend/prisma/migrations` before continuing. Keep TLS enabled. Enter the direct (pooling off) URI at the hidden prompt. The Lambda uses the pooled URI only.

```bash
pnpm install --frozen-lockfile
(
  set -e
  read -rsp 'Direct Neon URL for this migration: ' DATABASE_URL
  echo
  export DATABASE_URL
  [[ "$DATABASE_URL" == postgresql://*@*.neon.tech/* && "$DATABASE_URL" != *-pooler.* && "$DATABASE_URL" == *sslmode=* ]]
  pnpm --filter backend db:deploy
  pnpm --filter backend db:status
)
```

Run migrations once per release. A failed migration blocks the API update. Never set TEST_DATABASE_URL to Neon.

## 2. Push a single image

In ECR create one private immutable repository named `keepitbalance-api` using default AES-256 encryption. Run the following locally. Supply the repository name as the first argument if you used another name.

```bash
bash infra/push-image.sh keepitbalance-api
```

The helper builds a single Linux amd64 image, uses the official AWS CLI Docker image for browser sign-in, resolves the private URI in ap-south-1, and shows the destination before pushing. Paste the one-time code only into the waiting terminal. Confirm the target account and type `push`. The script uses a temporary login and prints the digest-pinned ImageUri. Check that ECR shows the full Git SHA as the tag. If the immutable tag already exists, reuse its digest. Record the previous working digest before updating the stack. Count unique compressed layers across retained releases against the 500 MB portfolio target.

## 3. Connect the web origin

For a local release, build the frontend from the same revision. Leave VITE_API_BASE_URL unset or use /api/v1 so the API client and Better Auth share one origin. Keep credentials out of Vite.

```bash
pnpm --filter @keepitbalance/shared build
VITE_API_BASE_URL=/api/v1 pnpm --filter frontend build
python3 -m zipfile -c /tmp/keepitbalance-web.zip frontend/dist/*
```

In Amplify Hosting Basic, choose the manual deployment option. Create a staging branch with the provided HTTPS domain. Reserve the origin with a temporary zip containing just an index.html while setting up the API. Copy the origin without a trailing slash. Upload the tested web zip only after the rewrites are ready. Ensure index.html sits at the archive root. Keep the staging URL private for verification.

For the GitHub deployment, authorize the Amplify GitHub app for this repository only and select `deploy/amplify-neon`. Use the repository root (`./`) and the Vite framework preset. The current Amplify console reads `amplify.jsonc`. Amplify Hosting's YAML build system reads `amplify.yml`. Both build the shared package and the frontend and publish `frontend/dist`. The workspace-wide `pnpm build` also compiles the API, which needs Prisma generation. If the console shows that command, use the deploy settings in `amplify.jsonc` and select the latest commit before retrying. Leave Amplify database and authentication provisioning unchecked. When changing hostnames update PublicOrigin and any Google callback before testing again.

## 4. Deploy the API

Validate `sam validate --lint --template-file infra/template.yaml`. Use CloudFormation → Create stack → With new resources → Upload a template file → `infra/template.yaml`. This is a SAM template. If uploading needs a new template bucket, review the CLI alternative below before continuing. Check the stack region, IAM role and change set. Name the stack `keepitbalance-api` and acknowledge IAM creation.

| Stack input | Source |
| --- | --- |
| ImageUri | Regional private ECR URI with @sha256 digest from step 2 |
| PublicOrigin | Amplify HTTPS origin for WEB_URL and BETTER_AUTH_URL |
| DatabaseUrl | Pooled Neon TLS URI for DATABASE_URL |
| AuthSecret | Stable BETTER_AUTH_SECRET, at least 32 random characters, kept in a password manager |
| GoogleClientId / GoogleClientSecret | Both blank by default. If enabled, register the exact public origin plus /api/v1/auth/callback/google |
| VoiceProvider / VoiceLanguage | browser and my-MM. en-US and th-TH are also available |
| VoiceApiKey | Empty by default. Use gemini only with an API-only key and synthetic recordings |

The secret inputs are masked. Restrict who can read Lambda configuration. For manual SAM CLI deployment in an authenticated terminal use `sam deploy --template-file infra/template.yaml --region ap-south-1 --stack-name keepitbalance-api --guided`. Use the same values in the interactive prompts and decline saving parameters to a configuration file. Use the pinned ECR image without an additional image build. Keep the existing auth secret for subsequent releases.

Get `ApiOrigin` from Outputs. Verify `curl -fsS "$API_ORIGIN/api/v1/health"` returns status ok. Check Lambda's resolved digest against ECR and confirm the function and log group in Mumbai. Browser voice uses the existing authenticated endpoint. Receipts stay readable with new processing paused. Email registration and password login work with auto-login. Email delivery, verification and password recovery are unavailable.

## 5. Connect the proxy and verify

In Amplify → Hosting → Rewrites and redirects, replace API_ORIGIN with the HTTPS ApiOrigin from the stack. Use status 200 for both rewrites. Put the API rule first. Preserve static assets and forward nested routes to index.html.

```json
[
  {"source":"/api/v1/<*>","target":"API_ORIGIN/api/v1/<*>","status":"200"},
  {"source":"</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|json|map|png|svg|txt|webp|woff|woff2|webmanifest|xml)$)([^.]+$)/>","target":"/index.html","status":"200"}
]
```

Deploy the verified GitHub revision or upload the matching web zip for manual hosting. Use Node 24 and the Amplify origin without a trailing slash:

```sh
node infra/smoke.mjs "$PUBLIC_ORIGIN" --check-ip
```

This creates two synthetic users and one transaction and budget. It checks the SPA, API paths, an auth error redirect, private responses, secure cookies, session renewal, POST and PUT, query filtering, ownership, the upload gate, disabled email flows, multiple sign-out cookies and session invalidation. It sends forged IP headers. In a separate browser sign in with a synthetic account, refresh, navigate directly to a nested page, and compare the session address in Neon with the real browser egress address. Inspect only the relevant session's ip_address via the users and sessions tables. Repeat with forged forwarded and internal client-IP headers. API Gateway can report the address of the Amplify edge. Keep TRUSTED_PROXIES empty until the trusted chain has been established. Block launch if the address is spoofable, if users share an edge identity for throttling, or if any authenticated method, redirect, cookie, query or isolation check fails.

Test two browser profiles. Save a manual transaction and a budget update, allow Neon to suspend, then repeat reads after Lambda cold-starts. Check sign-out, a nested reload, and Google callback if enabled. Use browser dictation in quick entry and the full form with microphone allowed, denied and unsupported. Review the draft before submitting. Some browsers process speech remotely. Confirm typed fields survive and no transaction is created on dictation alone. The optional Gemini test uses synthetic WebM only. Check the 1 MiB limit, 30-second recording cap, local calendar date, 25-second timeout and next-tap browser fallback. Keep recordings and transcripts out of logs. Record the HTTPS origin, commit, digest, checks, auth limitations and actual Free plan expiration before release.

## Rollback

Restore the last verified Amplify build and update ImageUri to the previous digest with the same origin and secrets. Verify health, login and saved data. For a failed first launch, disable Amplify access and remove the API stack to close the direct endpoint too. Leave the Neon database intact. Revert application code with compatible migrations.
