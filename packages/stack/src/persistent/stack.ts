import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { getEnvVar } from '../lib/config'
import { Queue } from 'aws-cdk-lib/aws-sqs'
import { Bucket } from 'aws-cdk-lib/aws-s3'

export class PersistentStack extends cdk.NestedStack {
    public processVideosQueue: Queue
    public audioIngestionBucket: Bucket
    public knowledgeBaseSourceBucket: Bucket

    constructor(scope: Construct, id: string, props: cdk.NestedStackProps) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, props)

        this.audioIngestionBucket = new Bucket(this, 'AudioIngestionBucket', {
            removalPolicy: cdk.RemovalPolicy.DESTROY,
        })

        this.knowledgeBaseSourceBucket = new Bucket(this, 'KnowledgeBaseSourceBucket', {
            removalPolicy: cdk.RemovalPolicy.DESTROY,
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
