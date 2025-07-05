import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda'
import { RESPONSE_HEADERS } from '../../lib/config'

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    return {
        statusCode: 200,
        body: JSON.stringify({
            data: {
                sample: 'response',
                event,
            },
        }),
        headers: RESPONSE_HEADERS,
    }
}
