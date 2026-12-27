// Dev-only linting. The site itself has no build step: index.html loads
// script.js directly as a classic browser script.
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
	{
		ignores: ['node_modules/**', 'src/**'],
	},
	js.configs.recommended,
	{
		files: ['script.js'],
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
