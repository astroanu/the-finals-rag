import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import path from 'path'
import { LambdaIntegration, RestApi } from 'aws-cdk-lib/aws-apigateway'
import { Table } from 'aws-cdk-lib/aws-dynamodb'
import { getEnvVar } from '../lib/config/env.js'
import { createApiGateway, createLambdaFunction } from '../lib/cdk/index.js'

export class ApiStack extends cdk.NestedStack {
    apiGateway: RestApi

    constructor(
        scope: Construct,
        id: string,
        stackProps: cdk.NestedStackProps,
        params: {
            dynamoDbTable: Table
        }
    ) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, stackProps)

        const apiGateway = createApiGateway(this, {})

        this.apiGateway = apiGateway.apiGateway

        // -

        const postsRoute = this.apiGateway.root.addResource('test')

        // -

        const getTestLambda = createLambdaFunction(this, 'GetTestLambda', {
            entry: path.join(import.meta.dirname, '../functions/get-test.ts'),
            environment: {
                TABLE_NAME: params.dynamoDbTable.tableName,
            },
        })

        params.dynamoDbTable.grantReadData(getTestLambda)

        postsRoute.addMethod('GET', new LambdaIntegration(getTestLambda))
    }
}
