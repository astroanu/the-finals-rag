import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import path from 'path'
import { LambdaIntegration, RestApi } from 'aws-cdk-lib/aws-apigateway'
import { getEnvVar } from '../lib/config/env.js'
import { createApiGateway, createLambdaFunction } from '../lib/cdk/index.js'
import { Queue } from 'aws-cdk-lib/aws-sqs'

export class ApiStack extends cdk.NestedStack {
    apiGateway: RestApi

    constructor(
        scope: Construct,
        id: string,
        stackProps: cdk.NestedStackProps,
        params: {
            processVideosQueue: Queue
        }
    ) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, stackProps)

        const apiGateway = createApiGateway(this, {})

        this.apiGateway = apiGateway.apiGateway

        // -

        const postsRoute = this.apiGateway.root.addResource('content')

        // -

        const putContentLambda = createLambdaFunction(this, 'PutContentLambda', {
            entry: path.join(import.meta.dirname, './functions/put-content.ts'),
            environment: {
                PROCESS_VIDEOS_QUEUE_URL: params.processVideosQueue.queueUrl,
            },
        })

        params.processVideosQueue.grantSendMessages(putContentLambda)

        postsRoute.addMethod('PUT', new LambdaIntegration(putContentLambda))
    }
}
