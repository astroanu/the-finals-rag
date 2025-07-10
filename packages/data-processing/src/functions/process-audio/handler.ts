import { S3Event } from 'aws-lambda'
import { TranscribeClient, StartTranscriptionJobCommand } from '@aws-sdk/client-transcribe' // CommonJS import
import { getEnvVar } from '../../env'

export async function handler(event: S3Event): Promise<any> {
    const transcribeClient = new TranscribeClient()

    const result = await Promise.allSettled(
        event.Records.map((record) => {
            const s3Url = `s3://${record.s3.bucket.name}/${record.s3.object.key}`

            console.log('s3Url', s3Url)

            const jobName = record.s3.object.key.replace('audio/', '')

            return transcribeClient.send(
                new StartTranscriptionJobCommand({
                    TranscriptionJobName: jobName,
                    LanguageCode: 'en-US',
                    Media: {
                        MediaFileUri: s3Url,
                    },
                    OutputBucketName: getEnvVar('AUDIO_INGESTION_BUCKET'),
                    OutputKey: `transcribe/${jobName.replace('.mp3', '.json')}`,
                })
            )
        })
    )

    console.log(result)

    return {
        batchItemFailures: [],
    }
}
