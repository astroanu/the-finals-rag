import { S3Event } from 'aws-lambda'
import { getEnvVar } from '../../env'
import { GetObjectCommand, PutObjectCommand, S3 } from '@aws-sdk/client-s3'
import { TranscribeOutput } from '../../types/transcribe'
import { YtDlInfo } from '../../types/ytdl'

export async function handler(event: S3Event): Promise<any> {
    const s3Client = new S3()

    const result = await Promise.all(
        event.Records.map(async (record) => {
            const s3Url = `s3://${record.s3.bucket.name}/${record.s3.object.key}`

            console.log('s3Url', s3Url)

            const transcript = await s3Client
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

            const info = await s3Client
                .send(
                    new GetObjectCommand({
                        Bucket: record.s3.bucket.name,
                        Key: record.s3.object.key.replace('transcribe', 'audio'),
                    })
                )
                .then(
                    async (result) =>
                        JSON.parse((await result.Body?.transformToString()) || '') as YtDlInfo
                )

            return await s3Client.send(
                new PutObjectCommand({
                    Bucket: getEnvVar('KNOWLEDGE_BASE_SOURCE_BUCKET'),
                    Key: `${record.s3.object.key.replace('transcribe', 'video').replace('.json', '.txt')}`,
                    Body: createData(transcript, info),
                })
            )
        })
    )

    console.log(result)

    return {
        batchItemFailures: [],
    }
}

function createData(transcript: TranscribeOutput, info: YtDlInfo): string {
    return `
        Information in this file was extracted from the web page ${info.webpage_url} by the content creator: ${info.channel}

        Title: ${info.fulltitle}

        Description: ${info.description}

        Uploaded Date: ${info.upload_date}

        Content:
        
        ${transcript.results.transcripts.map((item) => item.transcript).join('\n\n')}
    `
}
