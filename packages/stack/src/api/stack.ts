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
            crawlerQueue: Queue
        }
    ) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, stackProps)

        const apiGateway = createApiGateway(this, {})

        this.apiGateway = apiGateway.apiGateway

        /**
         *
         */

        const contentRoute = this.apiGateway.root.addResource('content')

        /**
         *
         */

        const putContentLambda = createLambdaFunction(this, 'PutContentLambda', {
            entry: path.join(import.meta.dirname, './functions/put-content.ts'),
            environment: {
                PROCESS_VIDEOS_QUEUE_URL: params.processVideosQueue.queueUrl,
            },
        })

        params.processVideosQueue.grantSendMessages(putContentLambda)

        contentRoute.addMethod('PUT', new LambdaIntegration(putContentLambda))

        /**
         *
         */

        const crawlRoute = this.apiGateway.root.addResource('crawl')

        /**
         *
         */
        const triggerCrawlLambda = createLambdaFunction(this, 'TriggerCrawl', {
            entry: path.join(import.meta.dirname, './functions/trigger-crawl.ts'),
            environment: {
                CRAWLER_QUEUE: params.crawlerQueue.queueUrl,
            },
        })

        params.crawlerQueue.grantSendMessages(triggerCrawlLambda)

        crawlRoute.addMethod('PUT', new LambdaIntegration(triggerCrawlLambda))
    }
}
