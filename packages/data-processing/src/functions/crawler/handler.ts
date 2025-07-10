import { SQSEvent, SQSBatchResponse } from 'aws-lambda'
import { CrawlRequest } from '../../types/crawler'
import { WikiMediaApiClient } from './wiki-media'
import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs'
import { getEnvVar } from '../../env'
import { v4 as uuidv4 } from 'uuid'
import { S3, PutObjectCommand } from '@aws-sdk/client-s3'

export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {
    const result = await Promise.allSettled(
        event.Records.map(async (record) => {
            const payload = JSON.parse(record.body) as CrawlRequest

            const wikiClient = new WikiMediaApiClient(payload.apiEndpoint)

            if (payload.title) {
                const s3Client = new S3()

                return await s3Client.send(
                    new PutObjectCommand({
                        Bucket: getEnvVar('KNOWLEDGE_BASE_SOURCE_BUCKET'),
                        Key: `${payload.dest_prefix}/${payload.title}`,
                        Body: await wikiClient.getPageContent(payload.title),
                    })
                )
            } else {
                const members = await wikiClient.getAllMembers()

                const payloads = members.map((mem) => {
                    return {
                        apiEndpoint: payload.apiEndpoint,
                        title: mem.title,
                        dest_prefix: payload.dest_prefix,
                    }
                })

                const sqsClient = new SQSClient()

                const batches = chunks(payloads, 10)

                for (const batch of batches) {
                    const result = await sqsClient.send(
                        new SendMessageBatchCommand({
                            QueueUrl: getEnvVar('CRAWLER_QUEUE'),
                            Entries: batch.map((payload) => {
                                return {
                                    Id: uuidv4(),
                                    MessageBody: JSON.stringify(payload),
                                }
                            }),
                        })
                    )

                    console.log(result)
                }

                return
            }
        })
    )

    console.log(result)

    return {
        batchItemFailures: [],
    }
}

const chunks = (a: Array<any>, size: number) =>
    Array.from(new Array(Math.ceil(a.length / size)), (_, i) => a.slice(i * size, i * size + size))
