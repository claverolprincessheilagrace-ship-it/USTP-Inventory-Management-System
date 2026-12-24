'use strict';
// Run only for a new installation. Never replace an existing secret.
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const env = path.join(__dirname, '.env');
const credentials = path.join(__dirname, '.env.first-login');
if (fs.existsSync(env) || fs.existsSync(credentials) || fs.existsSync(path.join(__dirname, 'inventory.db'))) {
  console.error('Existing configuration or database detected. No files changed.');
  process.exit(1);
}
const password = crypto.randomBytes(24).toString('base64url');
const salt = crypto.randomBytes(24).toString('hex');
const verifier = crypto.scryptSync(password, salt, 32).toString('hex');
const options = { flag: 'wx', mode: 0o600 };
fs.writeFileSync(credentials, 'ADMIN001\n' + password + '\n', options);
fs.writeFileSync(env, 'INIT_ADMIN=' + salt + ':' + verifier + '\n', options);
console.log('Created private .env and .env.first-login files. Keep both off GitHub and off camera.');
