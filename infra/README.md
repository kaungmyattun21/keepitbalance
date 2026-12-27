# Local API Lambda

For deployment in Singapore, the ECR push, Neon migrations and HTTPS checks, follow the [manual release guide](release.md).

Run from the repository root with Node 24, pnpm 9.15.0, Docker and SAM CLI. The template maps API Gateway HTTP API payload v2 to the same Express app as `pnpm dev`. The image targets Linux x86-64. The API loads receipt extraction only when a worker processes an image. Continue running `pnpm --filter backend worker:dev` for local OCR.

## Disposable verification

Check `docker info` first. For Docker Desktop on WSL, enable integration for the current distro under Settings → Resources → WSL Integration, apply and restart, then reopen the shell. On native Linux, use a shell with access to the running Docker daemon. SAM and Docker must use the same daemon.

Use a fresh shell with the example settings below. The test setup truncates the test database. This example uses a temporary PostgreSQL 18 container with loopback-only port publishing and a private Docker network.

```sh
docker network create kib-pr1
docker run --rm -d --name kib-lambda-pg --network kib-pr1 -p 127.0.0.1:55483:5432 \
  -e POSTGRES_PASSWORD=local-only -e POSTGRES_DB=keepitbalance postgres:18
# Wait for pg_isready to report accepting connections.
docker exec kib-lambda-pg pg_isready -U postgres
docker exec kib-lambda-pg createdb -U postgres keepitbalance_test

export DATABASE_URL=postgresql://postgres:local-only@127.0.0.1:55483/keepitbalance
export TEST_DATABASE_URL=postgresql://postgres:local-only@127.0.0.1:55483/keepitbalance_test
export BETTER_AUTH_SECRET=ci-only-placeholder-secret-not-used-anywhere-else
export GOOGLE_CLIENT_ID='' GOOGLE_CLIENT_SECRET='' GEMINI_API_KEY=''
pnpm install --frozen-lockfile
pnpm --filter backend db:generate
pnpm --filter backend test src/lambda/api.test.ts
```

The integration tests migrate the isolated database and exercise health, email sign-in, cookies, session reuse, transaction creation, query filtering, logout, error responses and a synthetic PNG round trip. For the complete suite on a memory-constrained machine, run `npm_config_workspace_concurrency=1 VITEST_MAX_WORKERS=1 pnpm test`.

## Build and invoke

The local image tag overrides the ECR parameter for SAM emulation. Use only disposable credentials in these commands.

```sh
docker build --platform linux/amd64 --provenance=false -t keepitbalance:pr1 .
sam validate --lint --template-file infra/template.yaml
export DATABASE_URL=postgresql://postgres:local-only@kib-lambda-pg:5432/keepitbalance_test
sam local invoke ApiFunction --template-file infra/template.yaml --event infra/health.json \
  --docker-network kib-pr1 --region us-east-1 --skip-pull-image --force-image-build \
  --parameter-overrides ImageUri=keepitbalance:pr1 PublicOrigin=https://localhost \
  DatabaseUrl="$DATABASE_URL" AuthSecret="$BETTER_AUTH_SECRET"
```

Expect status code 200 and a JSON body with `status` equal to `ok`. The health route executes a database query. For the read-only check, use the image's Lambda runtime emulator directly.

```sh
docker run --rm --read-only --tmpfs /tmp:rw,size=512m --network kib-pr1 \
  -e DATABASE_URL -e BETTER_AUTH_SECRET -e NODE_ENV=production --entrypoint node \
  -w /var/task/backend keepitbalance:pr1 --input-type=module \
  -e 'await import("./dist/generated/prisma/client.js"); await import("argon2"); await import("sharp"); await import("./dist/lambda/api.js"); console.log("imports ok")'

docker run --rm -d --read-only --tmpfs /tmp:rw,size=512m --network kib-pr1 \
  --name kib-api-pr1 -p 127.0.0.1:19000:8080 -e NODE_ENV=production \
  -e DATABASE_URL -e BETTER_AUTH_SECRET -e WEB_URL=https://localhost -e BETTER_AUTH_URL=https://localhost \
  keepitbalance:pr1
curl -fsS --data-binary @infra/health.json http://127.0.0.1:19000/2015-03-31/functions/function/invocations
docker stop kib-api-pr1 kib-lambda-pg
docker network rm kib-pr1
```

## Image size

The measured linux/amd64 build used **219,189,658 bytes** of unique gzip-compressed layers (219.2 MB including 142.6 MB of base layers). Recheck after base or dependency changes. With Docker's containerd image store, read the compressed OCI descriptors from a single-platform export.

```sh
docker image save keepitbalance:pr1 -o /tmp/kib-layers.tar
python3 - <<'PY'
import json, tarfile
with tarfile.open("/tmp/kib-layers.tar") as archive:
    for member in archive:
        if member.isfile() and member.size < 65536:
            data = archive.extractfile(member).read()
            if data.startswith(b"{") and "layers" in (manifest := json.loads(data)):
                layers = manifest["layers"]
                assert all(layer["mediaType"].endswith("gzip") for layer in layers)
                print(sum({layer["digest"]: layer["size"] for layer in layers}.values()), "bytes")
PY
rm /tmp/kib-layers.tar
```

## Release boundary

PR 1 ends at local verification. Local Docker and SAM runs incur no AWS usage. Cloud validation, ECR storage, Lambda and HTTP API usage, and CloudWatch logging costs are pending the account and region checks in PR 2. The template creates a public HTTPS route. Complete the production receipt gate, proxy and authentication checks before publishing it.

For deployment, supply `ImageUri` as a private regional ECR URI ending in `@sha256:<digest>` and `PublicOrigin` as the public HTTPS web origin without a trailing slash. Supply `DatabaseUrl` and `AuthSecret` securely as masked stack inputs. The latter must be stable and at least 32 characters. These populate `DATABASE_URL`, `BETTER_AUTH_SECRET`, `WEB_URL` and `BETTER_AUTH_URL`. The template uses production mode, browser voice entry in Burmese and Tesseract for receipts. The execution role can create streams and write events only in the API log group, which retains logs for seven days. `ApiOrigin` is the direct HTTP API output.

To roll back locally, revert the packaging changes and run the existing development commands. The image build and SAM validation require no changes to the application database schema.
