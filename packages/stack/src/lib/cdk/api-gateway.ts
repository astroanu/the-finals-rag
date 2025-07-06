import { EndpointType, RestApi } from 'aws-cdk-lib/aws-apigateway'
import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager'
import { ARecord, HostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53'
import { Construct } from 'constructs'
import { ApiGateway } from 'aws-cdk-lib/aws-route53-targets'
import { getEnvVar, RESPONSE_HEADERS } from '../config'
import { getDomainFromSubdomain } from '../utils'

export function createApiGateway(scope: Construct, params: {}) {
    const domainName = `api.${getEnvVar('DOMAIN')}`

    const importedHostedZone = HostedZone.fromLookup(scope, 'ImportedHostedZone', {
        domainName: getDomainFromSubdomain(getEnvVar('DOMAIN')),
    })

    const apiGateway = new RestApi(scope, `${getEnvVar('APP_NAME')}Api`, {
        domainName: {
            domainName,
            certificate: new Certificate(scope, 'Certificate', {
                domainName,
                validation: CertificateValidation.fromDns(importedHostedZone),
            }),
        },
        endpointConfiguration: {
            types: [EndpointType.REGIONAL],
        },
        defaultCorsPreflightOptions: {
            statusCode: 200,
            allowOrigins: [RESPONSE_HEADERS['Access-Control-Allow-Origin']],
            allowMethods: RESPONSE_HEADERS['Access-Control-Allow-Methods'].split(','),
            allowHeaders: RESPONSE_HEADERS['Access-Control-Allow-Headers'].split(','),
        },
        ...params,
    })

    new ARecord(scope, 'ApiDns', {
        zone: importedHostedZone,
        recordName: domainName,
        target: RecordTarget.fromAlias(new ApiGateway(apiGateway)),
    })

    return { apiGateway }
}
