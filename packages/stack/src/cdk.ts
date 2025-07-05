#!/usr/bin/env node
import { MainStack } from './main'
import * as cdk from 'aws-cdk-lib'
import 'source-map-support/register'
import { getEnvVar } from './lib/config/env'
;(async () => {
    const app = new cdk.App()

    const stackProps: cdk.StackProps = {
        env: {
            region: getEnvVar('AWS_REGION'),
            account: getEnvVar('AWS_ACCOUNT'),
        },
        tags: {
            Environment: getEnvVar('STAGE'),
            Project: getEnvVar('APP_NAME'),
        },
    }

    return new MainStack(app, `${getEnvVar('APP_NAME')}Stack${getEnvVar('STAGE')}`, {
        description: `Main Stack for ${getEnvVar('APP_NAME')}`,
        ...stackProps,
    })
})()
