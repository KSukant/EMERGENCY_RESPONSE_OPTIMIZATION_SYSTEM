import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const features = ['auth', 'sos', 'patient', 'driver', 'hospital', 'control', 'live-share'];
const boundary = (files, patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

export default tseslint.config(
  { ignores: ['dist'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': hooks },
    rules: {
      ...hooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'max-lines': ['error', 350],
    },
  },
  { files: ['src/shared/scene/**', 'src/shared/map/draw*.ts'], rules: { 'max-lines': 'off' } },
  boundary(['src/shared/**'], [{ group: ['@/features/*', '@/app/*', '@/mock/*'], message: 'shared stands alone' }]),
  ...features.map((name) =>
    boundary(
      [`src/features/${name}/**`],
      [
        {
          group: [...features.filter((f) => f !== name).map((f) => `@/features/${f}/*`), '@/mock/*', '@/app/*'],
          message: 'features import only from shared',
        },
      ],
    ),
  ),
);
