import { S3Event } from 'aws-lambda'
import { getEnvVar } from '../../env'
import { GetObjectCommand, PutObjectCommand, S3 } from '@aws-sdk/client-s3'
import { TranscribeOutput } from '../../types/transcribe'

export async function handler(event: S3Event): Promise<any> {
    const s3Client = new S3()

    const result = await Promise.all(
        event.Records.map((record) => {
            const s3Url = `s3://${record.s3.bucket.name}/${record.s3.object.key}`

            console.log('s3Url', s3Url)

            return async () => {
                const transcriptionInput = await s3Client
                    .send(
                        new GetObjectCommand({
                            Bucket: record.s3.bucket.name,
                            Key: record.s3.object.key,
                        })
                    )
                    .then(
                        async (result) =>
                            JSON.parse(
                                (await result.Body?.transformToString()) || ''
                            ) as TranscribeOutput
                    )

                await s3Client.send(
                    new PutObjectCommand({
                        Bucket: getEnvVar('KNOWLEDGE_BASE_SOURCE_BUCKET'),
                        Key: `video/${record.s3.object.key}`,
                        Body: transcriptionInput.results.transcripts.join('\n\n'),
                    })
                )
            }
        })
    )

    console.log(result)

    return {
        batchItemFailures: [],
    }
}
