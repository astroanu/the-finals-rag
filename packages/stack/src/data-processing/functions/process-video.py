import os
import subprocess
import boto3
import hashlib
import json

s3_client = boto3.client('s3')

def lambda_handler(event, context):
    for message in event['Records']:

        message = json.loads(message['body'])

        process_message(message)
    print("done")

def process_message(message):
    video_url = message.get('url')
    s3_bucket = os.getenv('AUDIO_INGESTION_BUCKET')

    yt_dlp_path = '/opt/lib/yt-dlp'
    ffmpeg_path = '/opt/lib/ffmpeg'
    cookies_path = '/opt/lib/cookies.txt'
    tmp_cookies_path = '/tmp/cookies.txt'

    fileId = hashlib.md5(video_url.encode("utf-8")).hexdigest()

    output_video = f"/tmp/{fileId}.mp4"
    output_audio = f"/tmp/{fileId}.mp3"
    output_info = f"/tmp/{fileId}.info.json"

    os.system(f"cp {cookies_path} {tmp_cookies_path}")
    os.system(f"ls /tmp")

    try:
        print(f"Downloading video from {video_url}")
        subprocess.check_call([yt_dlp_path, '--write-info-json', '--no-cache-dir', '--cookies', tmp_cookies_path, '-f', 'b', '-o', output_video, video_url])

        print("Extracting audio using ffmpeg")
        subprocess.check_call([ffmpeg_path, '-i', output_video, '-vn', '-acodec', 'libmp3lame', '-y', output_audio])

        print(f"Uploading audio to s3://{s3_bucket}")

        audio_s3_key = f"audio/{fileId}.mp3"

        with open(output_audio, 'rb') as f:
            s3_client.upload_fileobj(f, s3_bucket, audio_s3_key)

        print(f"Uploading info to s3://{s3_bucket}")

        info_s3_key = f"audio/{fileId}.json"

        with open(output_info, 'rb') as f:
            s3_client.upload_fileobj(f, s3_bucket, info_s3_key)

        print(f"Uploaded to {s3_bucket}")

    except subprocess.CalledProcessError as e:
        print(f"Command failed: {e}")
    except Exception as e:
        print(f"Unexpected error: {e}")
        