# the-finals-ai

Ingestion pipeline for a RAG knowledge base about THE FINALS. It crawls wiki pages and transcribes video audio, then stores the results in S3 as sources for an Amazon Bedrock knowledge base (Pinecone vector store). Built with AWS CDK, Nx and TypeScript.

## Architecture

- **Persistent stack**: S3 buckets (audio ingestion, knowledge base source), SQS queues (process videos, crawler) with DLQs, Bedrock knowledge base.
- **API stack**: API Gateway with two `PUT` routes.
    - `/content`: queues a video for processing.
    - `/crawl`: queues a wiki crawl.
- **Data processing stack**: Lambdas that run the pipeline.
    - `ProcessVideoFunction` (Python, yt-dlp layer): downloads video audio to `audio/` in the ingestion bucket.
    - `ProcessAudioLambda`: starts an Amazon Transcribe job for each new `audio/*.mp3`.
    - `PrepareDataLambda`: turns each `transcribe/*.json` result into a document in the knowledge base source bucket.
    - `CrawlerLambda`: fetches wiki pages via the MediaWiki API as HTML into the knowledge base source bucket. Without a title, it enqueues one message per page.

## Layout

- `packages/stack`: CDK app (stacks, API handlers, shared CDK helpers).
- `packages/data-processing`: Lambda handler code for crawling, audio processing and data preparation.
- `env/`: per-stage env files.
- `bin/`: deploy helpers.

## Prerequisites

- Node.js (see `.node-version`)
- AWS CLI configured with a profile for the target account
- A Pinecone index and a secret holding its connection credentials

## Configuration

Copy `env/.env.example` to `env/.env.<stage>` (for example `.env.dev`) and fill in:

| Variable | Description |
| --- | --- |
| `AWS_PROFILE`, `AWS_ACCOUNT`, `AWS_REGION` | AWS target |
| `APP_NAME`, `STAGE` | Resource naming |
| `DOMAIN` | API domain |
| `PINECONE_CONN` | Pinecone index endpoint |
| `PINECONE_CONN_SECRET_ARN` | Secrets Manager ARN for Pinecone credentials |
| `KB_EMBEDDING_MODEL_ARN` | Bedrock embedding model ARN |

## Commands

```sh
npm install
npm run build        # build all packages
npm run lint
npm run test
npm run test:update  # update snapshots
npm run format       # prettier

npm run deploy:loc   # uses env/.env.loc
npm run deploy:dev   # uses env/.env.dev
npm run deploy:prd   # uses env/.env.prd
```
