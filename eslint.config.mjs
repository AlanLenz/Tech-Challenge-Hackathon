import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/.next/**', '**/.turbo/**', '**/coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['packages/domain/**/*.ts', 'packages/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-*',
                'next',
                'next/*',
                'expo',
                'expo-*',
                'firebase',
                'firebase/*',
                '@firebase/*',
              ],
              message:
                'packages/domain and packages/application must remain framework- and BaaS-agnostic (Clean Architecture).',
            },
          ],
        },
      ],
    },
  },
);
