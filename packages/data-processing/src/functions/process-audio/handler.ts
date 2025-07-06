import { S3Event } from 'aws-lambda'
import { TranscribeClient, StartTranscriptionJobCommand } from '@aws-sdk/client-transcribe' // CommonJS import
import { getEnvVar } from '../../env'

export async function handler(event: S3Event): Promise<any> {
    const transcribeClient = new TranscribeClient()

    const result = await Promise.all(
        event.Records.map((record) => {
            const s3Url = `s3://${record.s3.bucket.name}/${record.s3.object.key}`

            console.log('s3Url', s3Url)

            return transcribeClient.send(
                new StartTranscriptionJobCommand({
                    TranscriptionJobName: record.s3.object.key,
                    LanguageCode: 'en-US',
                    Media: {
                        MediaFileUri: s3Url,
                    },
                    OutputBucketName: getEnvVar('EXTRACTED_TRANSCRIPTIONS_BUCKET'),
                })
            )
        })
    )

    console.log(result)

    return {
        batchItemFailures: [],
    }
}
