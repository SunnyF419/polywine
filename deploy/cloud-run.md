# Cloud Run Deployment: SQLite MVP

This is a temporary MVP/TestFlight deployment plan. It keeps the current SQLite backend and runs Cloud Run as a single-instance API service.

Important limitations:

- Cloud Run container file writes are not durable. SQLite data stored in `/tmp` can be lost when the instance stops, is replaced, or a new revision is deployed.
- `max instances` must stay at `1`.
- `concurrency` should stay at `1` to avoid concurrent writes into the same SQLite file.
- `min instances=1` is recommended for TestFlight so Cloud Run is less likely to scale to zero and lose the in-memory SQLite file.
- Long-term production should migrate to Cloud SQL PostgreSQL.

## Environment Variables

Required:

```bash
NODE_ENV=production
ENABLE_SEED=false
SEED_DEMO_PASSWORD=
DATABASE_PATH=/tmp/polywine.sqlite
MAX_BODY_BYTES=10485760
CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost
```

Cloud Run injects `PORT` automatically. The server listens on `process.env.PORT`.

Do not enable seed data in production. Create any App Store reviewer account manually through the app or API after deployment.

## One-Time Google Cloud Setup

```bash
gcloud auth login
gcloud config set project PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com
gcloud artifacts repositories create polywine \
  --repository-format=docker \
  --location=REGION \
  --description="PolyWine containers"
```

Replace:

- `PROJECT_ID` with your Google Cloud project ID
- `REGION` with a Cloud Run region such as `us-central1`

## Build and Push Image

```bash
gcloud builds submit \
  --tag REGION-docker.pkg.dev/PROJECT_ID/polywine/polywine-api:latest
```

## Deploy to Cloud Run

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
  --set-env-vars NODE_ENV=production,ENABLE_SEED=false,SEED_DEMO_PASSWORD=,DATABASE_PATH=/tmp/polywine.sqlite,MAX_BODY_BYTES=10485760,CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost
```

## Verify

```bash
curl https://YOUR_CLOUD_RUN_URL/api/health
```

Expected response:

```json
{"ok":true,"app":"polywine"}
```

## iOS/TestFlight API URL

After deploy, set the frontend build variable to the Cloud Run service origin:

```bash
VITE_API_BASE_URL=https://YOUR_CLOUD_RUN_URL
```

Then rebuild and sync iOS:

```bash
npm run build
npx cap sync ios
```

## Reviewer Account

Because SQLite data is temporary on Cloud Run, create the App Store reviewer account after the final deployment and avoid redeploying before review. If the Cloud Run instance is replaced, recreate the reviewer account.
