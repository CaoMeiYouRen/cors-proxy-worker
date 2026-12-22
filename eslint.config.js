import { defineConfig } from 'eslint/config'
import cmyr from 'eslint-config-cmyr'

export default defineConfig([
    {
        ignores: [
            'dist',
            'node_modules',
            'coverage',
            'build',
            'public',
            'src/public',
            'test/unit/coverage',
            'test/unit/specs',
            '**/*.min.*',
            '.vercel',
            '.wrangler',
            '.husky',
        ],
    },
    cmyr,
    {
        rules: {
            'no-console': 0,
        },
    },
    {
        files: ['**/*.{js,cjs,mjs,jsx,ts,tsx,mts,cts}'],
        languageOptions: {
            globals: {
                Bun: 'readonly',
                RequestInit: 'readonly',
            },
        },
    },
])
