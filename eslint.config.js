// Dev-only linting. The site itself has no build step: src/index.html loads
// src/script.js directly as a classic browser script. The root script.js is
// Jacob's 0.5.2 prototype, kept for reference, and isn't linted.
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
	{
		ignores: ['node_modules/**', 'script.js'],
	},
	js.configs.recommended,
	{
		files: ['src/script.js'],
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'script',
			globals: globals.browser,
		},
		rules: {
			'no-unused-vars': ['warn', { args: 'after-used', argsIgnorePattern: '^_' }],
		},
	},
	{
		files: ['eslint.config.js'],
		languageOptions: {
			sourceType: 'commonjs',
			globals: globals.node,
		},
	},
];
