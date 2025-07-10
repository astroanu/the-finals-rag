import { TranscribeOutput } from '../../types/transcribe'
import { YtDlInfo } from '../../types/ytdl'

export function createData(transcript: TranscribeOutput, info: YtDlInfo): string {
    return `
        Information in this file was extracted from the web page ${info.webpage_url} by the content creator: ${info.channel}

        Title: ${info.fulltitle}

        Description: ${info.description}

        Uploaded Date: ${info.upload_date}

        Content:
        
        ${transcript.results.transcripts.map((item) => item.transcript).join('\n\n')}
    `
}
