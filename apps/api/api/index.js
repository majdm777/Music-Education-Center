/* eslint-disable @typescript-eslint/no-require-imports */
const mod = require('../dist/serverless.js');

module.exports = mod.default || mod;
