import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { getEnvVar } from '../lib/config'
import { Queue } from 'aws-cdk-lib/aws-sqs'
import { Bucket } from 'aws-cdk-lib/aws-s3'
import * as bedrock from 'aws-cdk-lib/aws-bedrock'
import * as iam from 'aws-cdk-lib/aws-iam'

export class PersistentStack extends cdk.NestedStack {
    public processVideosQueue: Queue
    public crawlerQueue: Queue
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

        this.crawlerQueue = new Queue(this, 'CrawlerQueue', {
            visibilityTimeout: cdk.Duration.minutes(10),
        })

        const knowledgeBaseRole = new iam.Role(this, 'KnowledgeBaseRole', {
            assumedBy: new iam.ServicePrincipal('bedrock.amazonaws.com'),
            description: 'IAM role for Bedrock Knowledge Base',
            inlinePolicies: {
                S3Policy: new iam.PolicyDocument({
                    statements: [
                        new iam.PolicyStatement({
                            actions: ['s3:GetObject', 's3:ListBucket'],
                            resources: [
                                this.knowledgeBaseSourceBucket.bucketArn,
                                `${this.knowledgeBaseSourceBucket.bucketArn}/*`,
                            ],
                        }),
                    ],
                }),
                SecretsManager: new iam.PolicyDocument({
                    statements: [
                        new iam.PolicyStatement({
                            actions: ['secretsmanager:GetSecretValue'],
                            resources: [getEnvVar('PINECONE_CONN_SECRET_ARN')],
                        }),
                    ],
                }),
                Bedrock: new iam.PolicyDocument({
                    statements: [
                        new iam.PolicyStatement({
                            actions: ['bedrock:InvokeModel'],
                            resources: [getEnvVar('KB_EMBEDDING_MODEL_ARN')],
                        }),
                    ],
                }),
            },
        })

        const knowledgeBase = new bedrock.CfnKnowledgeBase(this, 'KnowledgeBase', {
            name: `${getEnvVar('APP_NAME')}${getEnvVar('STAGE')}`,
            roleArn: knowledgeBaseRole.roleArn,
            knowledgeBaseConfiguration: {
                type: 'VECTOR',
                vectorKnowledgeBaseConfiguration: {
                    embeddingModelArn: getEnvVar('KB_EMBEDDING_MODEL_ARN'),
                },
            },
            storageConfiguration: {
                type: 'PINECONE',
                pineconeConfiguration: {
                    connectionString: getEnvVar('PINECONE_CONN'),
                    credentialsSecretArn: getEnvVar('PINECONE_CONN_SECRET_ARN'),
                    fieldMapping: {
                        metadataField: 'metadata',
                        textField: 'text',
                    },
                },
            },
        })

        const dataSource = new bedrock.CfnDataSource(this, 'KnowledgeBaseDataSource', {
            knowledgeBaseId: knowledgeBase.ref,
            name: `${getEnvVar('APP_NAME')}${getEnvVar('STAGE')}KBDataSource`,
            dataSourceConfiguration: {
                type: 'S3',
                s3Configuration: {
                    bucketArn: this.knowledgeBaseSourceBucket.bucketArn,
                },
            },
        })
    }
}
