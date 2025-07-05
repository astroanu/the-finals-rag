import { defineConfig } from 'vite'

export default defineConfig({
    test: {
        globals: true,
        pool: 'forks',
        env: {
            AWS_PROFILE: 'codebreez',
            AWS_ACCOUNT: '1234567890',
            AWS_REGION: 'us-east-1',
            APP_NAME: 'TheFinalsAI',
            STAGE: 'Dev',
            DOMAIN: 'example.com',
            TABLE_NAME: 'test-table',
        },
    },
})
