import { Duration } from 'aws-cdk-lib'
import { Runtime } from 'aws-cdk-lib/aws-lambda'
import { NodejsFunctionProps, NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs'
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs'
import { Construct } from 'constructs'
import { getEnvVar } from '../config'

export function createLambdaFunction(
    scope: Construct,
    functionName: string,
    props: NodejsFunctionProps
) {
    const nodeJsFunction = new NodejsFunction(scope, getFullFunctionName(functionName), {
        runtime: Runtime.NODEJS_20_X,
        timeout: Duration.seconds(30),
        logGroup: new LogGroup(scope, `${getFullFunctionName(functionName)}LogGroup`, {
            retention: RetentionDays.ONE_WEEK,
        }),
        logRetentionRetryOptions: {
            maxRetries: 10,
        },
        memorySize: 512,
        handler: 'handler',
        ...props,
        environment: {
            ...props.environment,
            STAGE: getEnvVar('STAGE'),
            APP_NAME: getEnvVar('APP_NAME'),
            DOMAIN: getEnvVar('DOMAIN'),
        },
    })

    return nodeJsFunction
}

export function getFullFunctionName(functionName: string) {
    return `${getEnvVar('APP_NAME')}-${functionName}-${getEnvVar('STAGE')}`
}
