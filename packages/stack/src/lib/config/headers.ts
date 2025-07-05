import { getEnvVar } from './env'

export const RESPONSE_HEADERS = {
    'Access-Control-Allow-Origin': getEnvVar('DOMAIN'),
    'Access-Control-Allow-Headers': 'Authorization,Origin,Content-Type,X-Requested-With',
    'Access-Control-Allow-Methods': 'GET,DELETE,PUT,PATCH',
    'Access-Control-Allow-Credentials': true,
}
