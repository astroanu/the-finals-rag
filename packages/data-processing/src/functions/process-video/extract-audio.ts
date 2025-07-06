import { execSync } from 'node:child_process';
import fs from 'node:fs'
import path from 'node:path'

export async function extractAudio() {

    try {
        const videoUrl = 'https://www.youtube.com/watch?v=jXocBLsUzI8';  // Pass the YouTube URL via event
        const ytDlpPath = '/opt/lib/yt-dlp'; // yt-dlp should be included in a Lambda Layer at this path
        const outputPath = '/tmp/audio.%(ext)s';  // Output pattern to save audio in /tmp

        // Build the yt-dlp command to download audio only
        const cmd = `${ytDlpPath} -f bestaudio --extract-audio --audio-format mp3 -o "${outputPath}" ${videoUrl}`;

        console.log('Executing:', cmd);

        // Run the command
        execSync(cmd, { stdio: 'inherit' });

        // Find the downloaded file (assuming mp3 output)
        const files = fs.readdirSync('/tmp').filter(file => file.endsWith('.mp3'));
        if (files.length === 0) {
            throw new Error('Audio file not found after download');
        }

        const audioFilePath = path.join('/tmp', files[0]);
        const audioBuffer = fs.readFileSync(audioFilePath);

        console.log(`Downloaded audio file: ${audioFilePath}, size: ${audioBuffer.length} bytes`);

        // Optional: Return audio as Base64 string
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'audio/mpeg' },
            isBase64Encoded: true,
            body: audioBuffer.toString('base64')
        };

    } catch (error) {
        console.error('Error:', error);
        
    }

    /*return youtubedl('https://www.youtube.com/watch?v=jXocBLsUzI8', {
        ffmpegLocation: '/opt/lib/ffmpeg',
        dumpSingleJson: true,
        noCheckCertificates: true,
        noWarnings: true,
        audioFormat: 'mp3',
        extractAudio: true,
        preferFreeFormats: false,
        addHeader: ['referer:youtube.com', 'user-agent:googlechrome']
    }).then(output => console.log(output))*/
}
