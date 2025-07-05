import js from '@eslint/js'
import { config, configs as _configs } from 'typescript-eslint'
import eslintPluginUnicorn from 'eslint-plugin-unicorn'
import eslintConfigPrettier from 'eslint-config-prettier'

export default config(
    js.configs.recommended,
    ..._configs.recommended,
    eslintConfigPrettier,
    {
        ignores: ['coverage/**/*', 'dist/**/*'],
    },
    {
        plugins: {
            unicorn: eslintPluginUnicorn,
        },
        rules: {
            '@typescript-eslint/no-empty-object-type': [
                'warn',
                {
                    allowInterfaces: 'with-single-extends',
                },
            ],
            'unicorn/filename-case': [
                'warn',
                {
                    case: 'kebabCase',
                },
            ],
        },
    }
)
