// Flat config — minimal rule set that mechanises the conventions
// already written in AGENTS.md. See HARNESS.md for the steering loop
// (when a class of issue recurs, prefer encoding it here over re-stating
// it in docs).

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import prettier from 'eslint-config-prettier';
import svelteParser from 'svelte-eslint-parser';
import globals from 'globals';

export default [
	{
		ignores: ['.svelte-kit/**', 'build/**', 'coverage/**', 'node_modules/**', 'static/**', '.wrangler/**', 'dist/**']
	},

	js.configs.recommended,
	...tseslint.configs.recommended,
	...svelte.configs['flat/recommended'],
	prettier,
	...svelte.configs['flat/prettier'],

	{
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			ecmaVersion: 2024,
			sourceType: 'module',
			parserOptions: { extraFileExtensions: ['.svelte'] }
		},
		rules: {
			// AGENTS.md: "Do not use `as any` or `@ts-ignore`; model the type instead".
			// Warn for now — full cleanup is tracked separately; `validate`
			// fails only on errors so existing call sites don't block.
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/ban-ts-comment': 'error',

			// Stop merge of forgotten variables/imports without blocking
			// intentional `_`-prefixed throwaway names.
			'no-unused-vars': 'off',
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_'
				}
			],

			// Cloudflare Workers: secrets/config flow through platform.env,
			// not process.env. Test setup needs a process.env override
			// (configured in the test override below).
			'no-restricted-globals': [
				'error',
				{ name: 'process', message: 'Use platform.env (Cloudflare Workers). Tests may override.' }
			],

			// Catch the typical AI-leaning slop.
			'no-console': ['warn', { allow: ['warn', 'error'] }],

			// We do not use `eval` / `new Function`.
			'no-eval': 'error',
			'no-implied-eval': 'error',

			// Flag dead assignments and redundant string mustaches (while allowing
			// string escapes such as `\n` in multiline textarea placeholders).
			'no-useless-assignment': 'error',
			'svelte/no-useless-mustaches': ['error', { ignoreStringEscape: true }],

			// Style/best-practice rules that flag real-but-stylistic issues
			// across the existing codebase. Soft-landed as warn so `validate`
			// stays green; HARNESS.md documents the path to promote them.
			'svelte/require-each-key': 'warn',
			'svelte/no-navigation-without-resolve': 'warn',
			'svelte/prefer-svelte-reactivity': 'warn',
			'svelte/no-at-html-tags': 'warn',
			'no-useless-escape': 'warn',
			'prefer-const': 'warn'
		}
	},

	{
		files: ['**/*.svelte'],
		languageOptions: {
			parser: svelteParser,
			parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.svelte'] }
		}
	},

	// Test files and test infra freely use `any`, `process.env`, and
	// console.log. That's not a lapse — mocks and seed scripts need it.
	{
		files: ['**/*.{test,spec}.{ts,js}', 'src/lib/test/**', 'src/smoke-tests/**', 'scripts/**'],
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
			'no-restricted-globals': 'off',
			'no-console': 'off'
		}
	}
];
