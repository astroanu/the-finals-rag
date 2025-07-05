import * as cdk from 'aws-cdk-lib'
import { Construct } from 'constructs'
import { AttributeType, BillingMode, ProjectionType, Table } from 'aws-cdk-lib/aws-dynamodb'
import { getEnvVar } from '../../lib/config'

export class PersistentStack extends cdk.NestedStack {
    dynamoDbTable: Table

    constructor(scope: Construct, id: string, props: cdk.NestedStackProps) {
        super(scope, `${getEnvVar('APP_NAME')}-${id}-${getEnvVar('STAGE')}`, props)

        this.dynamoDbTable = new Table(this, `${getEnvVar('APP_NAME')}Table`, {
            partitionKey: {
                name: 'pk',
                type: AttributeType.STRING,
            },
            sortKey: {
                name: 'sk',
                type: AttributeType.STRING,
            },
            timeToLiveAttribute: 'ttl',
            billingMode: BillingMode.PAY_PER_REQUEST,
            deletionProtection: false,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            pointInTimeRecoverySpecification: {
                pointInTimeRecoveryEnabled: true,
            },
        })

        this.dynamoDbTable.addGlobalSecondaryIndex({
            partitionKey: {
                name: 'sk',
                type: AttributeType.STRING,
            },
            sortKey: {
                name: 'updatedAt',
                type: AttributeType.STRING,
            },
            indexName: 'sk-index',
            projectionType: ProjectionType.KEYS_ONLY,
        })
    }
}
