'use strict';
const path = require('node:path');
const {generate} = require('./catalog-engine.cjs');
const result = generate(path.resolve(__dirname, '..'), {
  repository: process.env.GITHUB_REPOSITORY || 'test2623/plugins',
  branch: process.env.CATALOG_BRANCH || 'main',
  gitBlobs: process.env.GITHUB_ACTIONS === 'true'
});
console.log(JSON.stringify(result));
