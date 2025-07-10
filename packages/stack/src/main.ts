import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { ApiStack } from './api'
import { getEnvVar } from './lib/config/env'
import { PersistentStack } from './persistent'
import { DataProcessingStack } from './data-processing'

export class MainStack extends Stack {
    constructor(scope: Construct, id: string, stackProps: StackProps) {
        super(scope, id, stackProps)

        const persistentStack = new PersistentStack(this, 'PersistentStack', {
            description: `Persistent Stack for ${getEnvVar('APP_NAME')}`,
            ...stackProps,
        })

        const dataProcessingStack = new DataProcessingStack(
            this,
            'DataProcessingStack',
            {
                description: `DataProcessingStack Stack for ${getEnvVar('APP_NAME')}`,
                ...stackProps,
            },
            {
                processVideosQueue: persistentStack.processVideosQueue,
                crawlerQueue: persistentStack.crawlerQueue,
                audioIngestionBucket: persistentStack.audioIngestionBucket,
                knowledgeBaseSourceBucket: persistentStack.knowledgeBaseSourceBucket,
            }
        )

        const apiStack = new ApiStack(
            this,
            'ApiStack',
            {
                description: `ApiStack Stack for ${getEnvVar('APP_NAME')}`,
                ...stackProps,
            },
            {
                processVideosQueue: persistentStack.processVideosQueue,
                crawlerQueue: persistentStack.crawlerQueue,
            }
        )

        new CfnOutput(this, `${getEnvVar('APP_NAME')}ApiGatewayId${getEnvVar('STAGE')}`, {
            value: apiStack.apiGateway.restApiId,
            exportName: `${getEnvVar('APP_NAME')}ApiGatewayId${getEnvVar('STAGE')}`,
        })
    }
}
