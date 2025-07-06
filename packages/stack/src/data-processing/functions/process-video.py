import os
import subprocess
import boto3
import uuid
import json

s3_client = boto3.client('s3')

def lambda_handler(event, context):
    for message in event['Records']:

        message = json.loads(message['Body'])

        process_message(message)
    print("done")

def process_message(message):
    video_url = event.get('url')
    s3_bucket = event.get('s3_bucket')
    s3_key_prefix = event.get('s3_key_prefix', 'audio/')  # Optional folder path in S3

    yt_dlp_path = '/opt/lib/yt-dlp'
    ffmpeg_path = '/opt/lib/ffmpeg'
    cookies_path = '/opt/lib/cookies.txt'
    tmp_cookies_path = '/tmp/cookies.txt'
    output_video = '/tmp/video.mp4'
    output_audio = f"/tmp/audio_{uuid.uuid4().hex}.mp3"

    os.system(f"cp {cookies_path} {tmp_cookies_path}")
    os.system(f"ls /tmp")

    try:
        print(f"Downloading video from {video_url}")
        subprocess.check_call([yt_dlp_path, '--write-info-json', '--no-cache-dir', '--cookies', tmp_cookies_path, '-f', 'best', '-o', output_video, video_url])

        print("Extracting audio using ffmpeg")
        subprocess.check_call([ffmpeg_path, '-i', output_video, '-vn', '-acodec', 'libmp3lame', '-y', output_audio])

        print(f"Uploading audio to s3://{s3_bucket}/{s3_key_prefix}")

        fileId = uuid.uuid4().hex
        audio_s3_key = f"{s3_key_prefix}audio_{fileId}.mp3"

        with open(output_audio, 'rb') as f:
            s3_client.upload_fileobj(f, s3_bucket, audio_s3_key)

        print(f"Uploading info to s3://{s3_bucket}/{s3_key_prefix}")

        info_s3_key = f"{s3_key_prefix}audio_{fileId}.json"

        with open(output_audio, 'rb') as f:
            s3_client.upload_fileobj(f, s3_bucket, info_s3_key)

        print(f"Uploaded to {s3_url}")

    except subprocess.CalledProcessError as e:
        print(f"Command failed: {e}")
    except Exception as e:
        print(f"Unexpected error: {e}")
        