import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { getEnvVar } from '../lib/config/env.js'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import path from 'node:path'
import fs from 'node:fs'
import { Bucket, EventType } from 'aws-cdk-lib/aws-s3'
import { Queue } from 'aws-cdk-lib/aws-sqs'
import {
    S3EventSource,
    S3EventSourceV2,
    SqsEventSource,
} from 'aws-cdk-lib/aws-lambda-event-sources'
import { createLambdaFunction } from '../lib/cdk/lambda.js'
import { PolicyStatement } from 'aws-cdk-lib/aws-iam'

export class DataProcessingStack extends cdk.NestedStack {
    constructor(
        scope: Construct,
        id: string,
        stackProps: cdk.NestedStackProps,
        params: {
            processVideosQueue: Queue
            crawlerQueue: Queue
            audioIngestionBucket: Bucket
            knowledgeBaseSourceBucket: Bucket
        }
    ) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, stackProps)

        const processVideoFunction = new lambda.Function(this, 'ProcessVideoFunction', {
            runtime: lambda.Runtime.PYTHON_3_13,
            handler: 'index.lambda_handler',
            timeout: cdk.Duration.minutes(10),
            code: lambda.Code.fromInline(
                fs
                    .readFileSync(path.join(import.meta.dirname, './functions/process-video.py'))
                    .toString()
            ),
            layers: [
                lambda.LayerVersion.fromLayerVersionArn(
                    this,
                    'ytdllayer',
                    'arn:aws:lambda:us-east-1:275325693774:layer:ytdl:4'
                ),
            ],
            events: [
                new SqsEventSource(params.processVideosQueue, {
                    batchSize: 1,
                    maxConcurrency: 2,
                }),
            ],
            environment: {
                PROCESS_VIDEOS_QUEUE: params.processVideosQueue.queueName,
                AUDIO_INGESTION_BUCKET: params.audioIngestionBucket.bucketName,
            },
        })

        params.processVideosQueue.grantConsumeMessages(processVideoFunction)
        params.audioIngestionBucket.grantWrite(processVideoFunction)

        /**
         *
         */

        const ingestionBucketEventSource = Bucket.fromBucketName(
            this,
            'IngestionBucketEventSource',
            params.audioIngestionBucket.bucketName
        )

        /**
         *
         */

        const processAudioLambda = createLambdaFunction(this, 'ProcessAudioLambda', {
            entry: path.join(import.meta.dirname, './functions/process-audio.ts'),
            events: [
                new S3EventSourceV2(ingestionBucketEventSource, {
                    events: [EventType.OBJECT_CREATED],
                    filters: [
                        {
                            prefix: 'audio/',
                            suffix: '.mp3',
                        },
                    ],
                }),
            ],
            environment: {
                AUDIO_INGESTION_BUCKET: params.audioIngestionBucket.bucketName,
            },
        })

        params.audioIngestionBucket.grantReadWrite(processAudioLambda)

        processAudioLambda.addToRolePolicy(
            new PolicyStatement({
                actions: ['transcribe:StartTranscriptionJob'],
                resources: ['*'],
            })
        )

        /**
         *
         */

        const prepareDataLambda = createLambdaFunction(this, 'PrepareDataLambda', {
            entry: path.join(import.meta.dirname, './functions/prepare-data.ts'),
            timeout: cdk.Duration.minutes(2),
            events: [
                new S3EventSourceV2(ingestionBucketEventSource, {
                    events: [EventType.OBJECT_CREATED],
                    filters: [
                        {
                            prefix: 'transcribe/',
                            suffix: '.json', // transcription output file
                        },
                    ],
                }),
            ],
            environment: {
                AUDIO_INGESTION_BUCKET: params.audioIngestionBucket.bucketName,
                KNOWLEDGE_BASE_SOURCE_BUCKET: params.knowledgeBaseSourceBucket.bucketName,
            },
        })

        params.audioIngestionBucket.grantReadWrite(prepareDataLambda)
        params.knowledgeBaseSourceBucket.grantReadWrite(prepareDataLambda)

        /**
         *
         */

        const crawlerLambda = createLambdaFunction(this, 'CrawlerLambda', {
            entry: path.join(import.meta.dirname, './functions/crawler.ts'),
            timeout: cdk.Duration.minutes(5),
            events: [
                new SqsEventSource(params.crawlerQueue, {
                    batchSize: 1,
                    maxConcurrency: 5,
                }),
            ],
            environment: {
                CRAWLER_QUEUE: params.crawlerQueue.queueName,
                KNOWLEDGE_BASE_SOURCE_BUCKET: params.knowledgeBaseSourceBucket.bucketName,
            },
        })

        params.crawlerQueue.grantConsumeMessages(crawlerLambda)
        params.crawlerQueue.grantSendMessages(crawlerLambda)

        params.knowledgeBaseSourceBucket.grantReadWrite(crawlerLambda)
    }
}
