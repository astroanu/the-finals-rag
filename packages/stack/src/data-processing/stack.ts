import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { Table } from 'aws-cdk-lib/aws-dynamodb'
import { getEnvVar } from '../lib/config/env.js'
import * as lambda from 'aws-cdk-lib/aws-lambda';

export class DataProcessingStack extends cdk.NestedStack {

    constructor(
        scope: Construct,
        id: string,
        stackProps: cdk.NestedStackProps,
        params: {
            dynamoDbTable: Table
        }
    ) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, stackProps)

        const processVideoFunction = new lambda.Function(this, 'ProcessVideoFunction', {
            runtime: lambda.Runtime.PYTHON_3_13,  
            handler: 'app.handler',         
            code: lambda.Code.fromAsset('./functions/process-video.py'),
            layers:[
                lambda.LayerVersion.fromLayerVersionArn(scope, 'ytdllayer', 'arn:aws:lambda:us-east-1:275325693774:layer:ytdl:4')
            ]
        });
    }
}
