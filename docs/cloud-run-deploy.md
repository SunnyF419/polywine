# Cloud Run Backend Deployment: PolyWine API

Status: MVP/TestFlight temporary plan.

This keeps the current SQLite backend so the iOS/TestFlight build can reach a public HTTPS API. It is not a long-term production database design.

## Critical Limits

- Set Cloud Run max instances to `1`.
- Set Cloud Run concurrency to `1`.
- Keep `min instances=1` during TestFlight to reduce the chance of losing the temporary SQLite file.
- SQLite is stored at `/tmp/polywine.sqlite` in this MVP plan.
- Cloud Run local container storage is not a durable database. Data may be lost when the instance is replaced, stopped, or redeployed.
- Long-term production should migrate to Cloud SQL PostgreSQL.

## Service Settings

- Service name: `polywine-api`
- Region: choose one close to users, for example `us-central1` or `asia-east2`
- Authentication: allow unauthenticated invocations
- Build: from GitHub repository using `Dockerfile`
- Container port: Cloud Run injects `PORT`; the app reads `process.env.PORT`
- Max instances: `1`
- Concurrency: `1`
- Min instances: `1` for TestFlight
- Memory: `512Mi`
- CPU: `1`

## Environment Variables

```bash
NODE_ENV=production
ENABLE_SEED=false
SEED_DEMO_PASSWORD=
DATABASE_PATH=/tmp/polywine.sqlite
MAX_BODY_BYTES=10485760
CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost
ADMIN_TOKEN=replace_with_long_random_server_only_token
```

For a strict web-only CORS launch, `CORS_ORIGIN=https://polywine.vercel.app` is acceptable. For Capacitor TestFlight, keep `capacitor://localhost` and `ionic://localhost` in the comma-separated allowlist.

## Google Cloud CLI Deploy

Replace `PROJECT_ID` and `REGION`.

```bash
gcloud auth login
gcloud config set project PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com
gcloud artifacts repositories create polywine \
  --repository-format=docker \
  --location=REGION \
  --description="PolyWine containers"
```

Build:

```bash
gcloud builds submit \
  --tag REGION-docker.pkg.dev/PROJECT_ID/polywine/polywine-api:latest
```

Deploy:

```bash
gcloud run deploy polywine-api \
  --image REGION-docker.pkg.dev/PROJECT_ID/polywine/polywine-api:latest \
  --region REGION \
  --platform managed \
  --allow-unauthenticated \
  --concurrency 1 \
  --max-instances 1 \
  --min-instances 1 \
  --memory 512Mi \
  --cpu 1 \
  --timeout 60 \
  --set-env-vars NODE_ENV=production,ENABLE_SEED=false,SEED_DEMO_PASSWORD=,DATABASE_PATH=/tmp/polywine.sqlite,MAX_BODY_BYTES=10485760,CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost \
  --set-secrets ADMIN_TOKEN=polywine-admin-token:latest
```

If you do not use Secret Manager yet, set `ADMIN_TOKEN` as a Cloud Run environment variable in the console. Do not expose it in frontend code.

## Health Check

```bash
curl https://YOUR_CLOUD_RUN_URL/api/health
```

Expected:

```json
{"ok":true,"app":"polywine"}
```

## Connect Frontend and iOS

Set before building Vercel or iOS:

```bash
VITE_API_BASE_URL=https://YOUR_CLOUD_RUN_URL
```

Then rebuild:

```bash
npm run build
npx cap sync ios
```

## Reviewer Account Warning

Because this SQLite-on-Cloud-Run plan is temporary, create the App Store reviewer account after the final deployment and avoid redeploying before review. If the instance is replaced, recreate the reviewer account.
