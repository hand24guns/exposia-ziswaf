import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import ts from 'typescript-eslint'

export default defineConfig(
  globalIgnores(['**/dist/**', 'coverage/**', 'test-results/**', 'playwright-report/**']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,vue}'],
    extends: [ts.configs.recommended],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
  ...vue.configs['flat/recommended'],
  {
    files: ['apps/**/*.{ts,vue}', 'packages/shared-ui/**/*.{ts,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  prettier,
)
