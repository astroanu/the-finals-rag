import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { getEnvVar } from '../lib/config/env.js'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import path from 'node:path'
import fs from 'node:fs'
import { Bucket } from 'aws-cdk-lib/aws-s3'
import { Queue } from 'aws-cdk-lib/aws-sqs'
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources'

export class DataProcessingStack extends cdk.NestedStack {
    constructor(
        scope: Construct,
        id: string,
        stackProps: cdk.NestedStackProps,
        params: {
            processVideosQueue: Queue
            extractedAudioBucket: Bucket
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
                    maxConcurrency: 1,
                }),
            ],
            environment: {
                AWS_REGION: getEnvVar('AWS_REGION'),
                PROCESS_VIDEOS_QUEUE: params.processVideosQueue.queueName,
                EXTRACTED_AUDIO_BUCKET: params.extractedAudioBucket.bucketName,
            },
        })

        params.processVideosQueue.grantConsumeMessages(processVideoFunction)
        params.extractedAudioBucket.grantWrite(processVideoFunction)
    }
}
