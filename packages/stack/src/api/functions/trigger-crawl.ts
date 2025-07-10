import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { getEnvVar, RESPONSE_HEADERS } from '../../lib/config'
import { validateApiGatewayEvent } from '../../lib/utils/validator'
import { CrawlTriggerRequest } from '../../lib/repository/models/request'
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'
import { v4 as uuidv4 } from 'uuid'

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const validation = validateApiGatewayEvent(event, {
        body: {
            type: 'object',
            properties: {
                type: {
                    type: 'string',
                    enum: ['fandom', 'official'],
                },
            },
            required: ['type'],
        },
    })

    if (validation.hasErrors) {
        return {
            statusCode: 400,
            body: JSON.stringify(validation),
            headers: RESPONSE_HEADERS,
        }
    }

    const payload = JSON.parse(event.body || '') as CrawlTriggerRequest

    let apiEndpoint

    if (payload.type == 'fandom') {
        apiEndpoint = 'https://the-finals.fandom.com/api.php'
    }

    if (payload.type == 'official') {
        apiEndpoint = 'https://www.thefinals.wiki/w/api.php'
    }

    const sqsClient = new SQSClient()

    const result = await sqsClient.send(
        new SendMessageCommand({
            QueueUrl: getEnvVar('CRAWLER_QUEUE'),
            MessageBody: JSON.stringify({
                apiEndpoint,
                dest_prefix: payload.type,
            }),
        })
    )

    return {
        statusCode: 200,
        body: JSON.stringify({
            message: 'content added',
            data: result,
        }),
        headers: RESPONSE_HEADERS,
    }
}
