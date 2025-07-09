export type TranscribeOutput = {
    jobName: string
    results: {
        transcripts: {
            transcript: string
        }[]
    }
}
