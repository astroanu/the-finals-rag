import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { getEnvVar } from '../lib/config'
import { Queue } from 'aws-cdk-lib/aws-sqs'
import { Bucket } from 'aws-cdk-lib/aws-s3'

export class PersistentStack extends cdk.NestedStack {
    public processVideosQueue: Queue
    public extractedAudioBucket: Bucket
    public extractedTranscriptionsBucket: Bucket
    public knowledgeBaseSourceBucket: Bucket

    constructor(scope: Construct, id: string, props: cdk.NestedStackProps) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, props)

        this.extractedAudioBucket = new Bucket(this, 'ExtractedAudioBucket', {
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            autoDeleteObjects: true,
        })

        this.extractedTranscriptionsBucket = new Bucket(this, 'ExtractedTranscriptionBucket', {
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            autoDeleteObjects: true,
        })

        this.knowledgeBaseSourceBucket = new Bucket(this, 'KnowledgeBaseSourceBucket', {
            removalPolicy: cdk.RemovalPolicy.RETAIN,
        })

        const processVideosDLQ = new Queue(this, 'ProcessVideosDLQ', {
            visibilityTimeout: cdk.Duration.minutes(10),
        })

        this.processVideosQueue = new Queue(this, 'ProcessVideosQueue', {
            deadLetterQueue: {
                queue: processVideosDLQ,
                maxReceiveCount: 1,
            },
            visibilityTimeout: cdk.Duration.minutes(10),
        })
    }
}
