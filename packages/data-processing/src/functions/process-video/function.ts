import { SQSBatchResponse, SQSEvent } from 'aws-lambda'
import { extractAudio } from './extract-audio'

export async function handler (event: SQSEvent): Promise<SQSBatchResponse> {

    await extractAudio()

    return {
        batchItemFailures:[]
    }
}
