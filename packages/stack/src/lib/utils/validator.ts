import Ajv, { ErrorObject } from 'ajv'
import { APIGatewayProxyEvent } from 'aws-lambda'

type ErrorResult = {
    hasErrors: boolean
    body: {
        valid: boolean
        errors: null | ErrorObject[]
    }
    pathParameters: {
        valid: boolean
        errors: null | ErrorObject[]
    }
    queryParameters: {
        valid: boolean
        errors: null | ErrorObject[]
    }
}

export function validateApiGatewayEvent(
    event: APIGatewayProxyEvent,
    schema: {
        queryParameters?: object
        pathParameters?: object
        body?: object
    }
): ErrorResult {
    const ajv = new Ajv()

    const errors: ErrorResult = {
        hasErrors: false,
        body: {
            valid: true,
            errors: [],
        },
        pathParameters: {
            valid: true,
            errors: [],
        },
        queryParameters: {
            valid: true,
            errors: [],
        },
    }

    if (schema.queryParameters && event.queryStringParameters) {
        const queryParametersValidator = ajv.compile(schema.queryParameters)
        const areQueryParametersValid = queryParametersValidator(event.queryStringParameters)

        errors.pathParameters = {
            valid: areQueryParametersValid,
            errors: queryParametersValidator.errors || null,
        }
    }

    if (schema.pathParameters && event.pathParameters) {
        const pathParametersValidator = ajv.compile(schema.pathParameters)
        const arePathParametersValid = pathParametersValidator(event.pathParameters)

        errors.pathParameters = {
            valid: arePathParametersValid,
            errors: pathParametersValidator.errors || null,
        }
    }

    if (schema.body && event.body) {
        const bodyValidator = ajv.compile(schema.body)
        const idBodyValid = bodyValidator(JSON.parse(event.body || ''))

        errors.body = {
            valid: idBodyValid,
            errors: bodyValidator.errors || null,
        }
    }

    errors.hasErrors =
        !errors.body.valid || !errors.pathParameters.valid || !errors.queryParameters.valid

    return errors
}

export function reWriteErrorsAsResponse(errors: ErrorResult) {
    return {
        errors: [
            ...(errors.body.errors || []),
            ...(errors.pathParameters.errors || []),
            ...(errors.queryParameters.errors || []),
        ].map((error) => {
            return {
                property: error.instancePath,
            }
        }),
    }
}
