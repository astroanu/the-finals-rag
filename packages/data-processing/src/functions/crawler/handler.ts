import { SQSEvent, SQSBatchResponse } from 'aws-lambda'
import { CrawlRequest } from '../../types/crawler'
import { WikiMediaApiClient } from './wiki-media'
import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs'
import { getEnvVar } from '../../env'
import { v4 as uuidv4 } from 'uuid'
import { S3, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {
    const s3Client = new S3()

    const result = await Promise.allSettled(
        event.Records.map(async (record) => {
            const payload = JSON.parse(record.body) as CrawlRequest
            console.log(`payload`, payload)

            const wikiClient = new WikiMediaApiClient(payload.apiEndpoint)

            if (payload.title) {
                const content = await wikiClient.getPageContentAsHtml(payload.title)

                return await s3Client.send(
                    new PutObjectCommand({
                        Bucket: getEnvVar('KNOWLEDGE_BASE_SOURCE_BUCKET'),
                        Key: `${payload.dest_prefix}/${payload.title}.html`,
                        Body: content,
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
                                    DelaySeconds: randomInt(1, 10),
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

const randomInt = (min: number, max: number) => {
    return Math.floor(Math.random() * (max - min + 1) + min)
}
