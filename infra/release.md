# First public release · Mumbai

Use a separate portfolio database and synthetic data. Keep the public release on hold until the checks at the end pass. Record the account plan, remaining credits, end date and selected region in the release notes. Check access to private ECR, IAM, CloudFormation, Lambda, HTTP API, CloudWatch Logs, S3 and CloudFront in Mumbai. Stop at any upgrade or paid add-on prompt. Image storage, builds, traffic, invocation duration and logs consume allowances or credits. Review Billing after each release.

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

Use the existing private immutable ECR repository `monelance-api` using default AES-256 encryption. Run the following locally. Supply the repository name as the first argument if you used another name.

```bash
bash infra/push-image.sh monelance-api
```

The helper builds a single Linux amd64 image, uses the official AWS CLI Docker image for browser sign-in, resolves the private URI in ap-south-1, and shows the destination before pushing. Paste the one-time code only into the waiting terminal. Confirm the target account and type `push`. The script uses a temporary login and prints the digest-pinned ImageUri. Check that ECR shows the full Git SHA as the tag. If the immutable tag already exists, reuse its digest. Record the previous working digest before updating the stack. Count unique compressed layers across retained releases against the 500 MB portfolio target.

## 3. Create the hosting stack

For the existing API, copy the first label of the ApiOrigin hostname from CloudFormation Outputs. For a fresh installation, deploy the API first with a temporary HTTPS PublicOrigin and empty OriginSecret, then update it in step 4.

Generate a dedicated origin secret locally and save it in a password manager. Use the same value for both stacks. Keep it separate from the authentication secret. Restrict access to CloudFront distribution settings and Lambda configuration because they contain the value.

```bash
openssl rand -hex 32
```

In the API region, open CloudFormation → Create stack → With new resources → Upload a template file. Select `infra/hosting.yaml`, stack name `monelance-web`. Enter the HTTP API's ten-character ApiId and the generated OriginSecret. Review the resources and submit. This creates a private S3 bucket, a CloudFront distribution with origin access control and a viewer request function. CloudFront uses usage-based pricing. Check account allowances before submitting.

Wait for CREATE_COMPLETE. Save PublicOrigin, WebsiteBucket and DistributionId from Outputs. Use the HTTPS CloudFront URL without a trailing slash throughout. The browser loads both the UI and /api/v1 from this URL. CloudFront forwards API requests to the regional HTTP API with caching disabled. The SPA rewrite applies to extensionless frontend routes.

## 4. Update the API and publish the frontend

In the existing API stack, choose Update stack → Replace existing template → Upload a template file. Select `infra/template.yaml`. Keep the existing database, auth and optional settings. Review the change set for the expected Lambda update and acknowledge IAM changes. Check that the API and database are preserved before submitting.

| Stack input | Source |
| --- | --- |
| ImageUri | Regional private ECR URI with @sha256 digest from step 2 |
| PublicOrigin | CloudFront HTTPS origin for WEB_URL and BETTER_AUTH_URL |
| OriginSecret | Same 64-character hex value used by the hosting stack |
| DatabaseUrl | Pooled Neon TLS URI for DATABASE_URL |
| AuthSecret | Stable BETTER_AUTH_SECRET, at least 32 random characters, kept in a password manager |
| GoogleClientId / GoogleClientSecret | Both blank by default. If enabled, register the exact public origin plus /api/v1/auth/callback/google |
| VoiceProvider / VoiceLanguage | browser and my-MM. en-US and th-TH are also available |
| VoiceApiKey | Empty by default. Use gemini only with an API-only key and synthetic recordings |

The secret inputs are masked. Restrict who can read Lambda configuration. For manual SAM CLI deployment in an authenticated terminal use `sam deploy --template-file infra/template.yaml --region ap-south-1 --stack-name keepitbalance-api --guided`. Use the same values in the interactive prompts and decline saving parameters to a configuration file. Use the pinned ECR image without an additional image build. Keep the existing auth secret for subsequent releases.

Confirm UPDATE_COMPLETE and check the image digest in Lambda. Update the callback if Google login is enabled. The function uses the verified viewer IP for throttling and sessions. Keep TRUSTED_PROXIES empty.

Build from the reviewed revision. Keep credentials out of Vite.

```bash
pnpm --filter @keepitbalance/shared build
VITE_API_BASE_URL=/api/v1 pnpm --filter frontend build
rsync -a --mkpath --delete --exclude='*.map' frontend/dist/ infra/dist/web/
```

In S3, select WebsiteBucket → Upload. Drag the **contents** of `infra/dist/web/` to the bucket root. Confirm index.html, sw.js and assets/ appear at the top level. Keep Block Public Access enabled. For updates, upload the hashed assets before index.html and sw.js. Retain previous hashed files until users switch versions. Invalidate /* on DistributionId if a previous response or error persists.

## 5. Verify same-origin routing before launch

Set PUBLIC_ORIGIN to the hosting output and API_ORIGIN to the original API stack output. The direct API health URL should now return 403. Verify the public health and anonymous session responses are JSON. A new CloudFront hostname can take several minutes to deploy.

Use Node 24 and the public origin without a trailing slash. Check for JSON with status ok from health and JSON null from get-session for an anonymous visitor. Run the synthetic checks only after both pass.

```sh
curl -sSi "$API_ORIGIN/api/v1/health"
curl -fsSi "$PUBLIC_ORIGIN/api/v1/health"
curl -fsSi "$PUBLIC_ORIGIN/api/v1/auth/get-session"
node infra/smoke.mjs "$PUBLIC_ORIGIN" --check-ip
```

This creates two synthetic users and one transaction and budget. It checks the SPA, API paths, an auth error redirect, private responses, secure cookies, session renewal, POST and PUT, query filtering, ownership, the upload gate, disabled email flows, multiple sign-out cookies and session invalidation. It sends forged IP headers. In a separate browser sign in with a synthetic account, refresh, navigate directly to a nested page, and compare the session address in Neon with the real browser egress address. Inspect only the relevant session's ip_address via the users and sessions tables. Repeat with forged forwarded and internal client-IP headers. CloudFront must overwrite the forged viewer address. Block launch if the address is spoofable, if users share an edge identity for throttling, or if any authenticated method, redirect, cookie, query or isolation check fails.

Test two browser profiles. Save a manual transaction and a budget update, allow Neon to suspend, then repeat reads after Lambda cold-starts. Check sign-out, a nested reload, and Google callback if enabled. Use browser dictation in quick entry and the full form with microphone allowed, denied and unsupported. Review the draft before submitting. Some browsers process speech remotely. Confirm typed fields survive and no transaction is created on dictation alone. The optional Gemini test uses synthetic WebM only. Check the 1 MiB limit, 30-second recording cap, local calendar date, 25-second timeout and next-tap browser fallback. Keep recordings and transcripts out of logs. Record the HTTPS origin, commit, digest, checks, auth limitations and actual Free plan expiration before release.

## Rollback

Re-upload the last verified frontend contents to WebsiteBucket. Restore the previous compatible Lambda image digest while keeping the CloudFront origin and matching OriginSecret. Verify health, sign-in and saved data. For a failed first launch, disable the distribution and confirm that direct API requests still return 403. Empty the website bucket before deleting the hosting stack. Keep the database intact.
