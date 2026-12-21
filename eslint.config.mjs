import ts from 'typescript-eslint';
export default ts.config(
  {
    ignores: [
      '.nx/**',
      '.github/modernize/.runtime/**',
      '**/.next/**',
      '**/dist/**',
      '**/next-env.d.ts',
    ],
  },
  ...ts.configs.recommended,
);
