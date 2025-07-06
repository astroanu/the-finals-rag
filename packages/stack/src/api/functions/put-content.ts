import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { getEnvVar, RESPONSE_HEADERS } from '../../lib/config'
import { validateApiGatewayEvent } from '../../lib/utils/validator'
import { PutContentRequest } from '../../lib/repository/models/request'
import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs'
import { v4 as uuidv4 } from 'uuid';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const validation = validateApiGatewayEvent(event, {
        body: {
            type: 'object',
            properties: {
                video_urls: {
                    type: 'array',
                    items: {
                        type: 'string',
                    },
                },
            },
            required: ['video_urls'],
        },
    })

    if (validation.hasErrors) {
        return {
            statusCode: 400,
            body: JSON.stringify(validation),
            headers: RESPONSE_HEADERS,
        }
    }

    const payload = JSON.parse(event.body || '') as PutContentRequest

    const sqsClient = new SQSClient()

    const result = await sqsClient.send(
        new SendMessageBatchCommand({
            QueueUrl: getEnvVar('PROCESS_VIDEOS_QUEUE_URL'),
            Entries: payload.video_urls.map((url) => {
                return {
                    Id: uuidv4(),
                    MessageBody: JSON.stringify({ url }),
                }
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
