const fs = require('node:fs');
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');
require('ts-node/register/transpile-only');
const { PrismaClient } = require('./src/generated/prisma/client');

async function main() {
  const file = __dirname + '/.env';
  const original = fs.readFileSync(file, 'utf8');
  const url = new URL(require('dotenv').parse(original).DATABASE_URL);
  if (url.hostname !== '127.0.0.1' || url.port !== '5432' ||
      url.username !== 'postgres' || url.pathname !== '/9ON9' || url.searchParams.has('host')) {
    throw new Error('Unexpected local settings');
  }
  const checkOnly = process.argv.includes('--check');
  if (!checkOnly) {
    if (!process.stdin.isTTY) throw new Error('Interactive terminal required');
    const prompt = readline.createInterface({
      input: process.stdin, terminal: true,
      output: new Writable({ write(chunk, encoding, done) { done(); } }),
      historySize: 0,
    });
    process.stdout.write('Local postgres password (hidden): ');
    try {
      const password = await prompt.question('');
      if (!password) return;
      url.password = encodeURIComponent(password).replaceAll("'", '%27');
    } finally {
      prompt.close();
      console.log();
    }
  }
  const client = new PrismaClient({ datasourceUrl: url.href });
  try {
    await client.$connect();
    await client.$queryRaw`SELECT 1`;
  } finally {
    await client.$disconnect();
  }
  console.log('Prisma connected to 9ON9.');
  if (checkOnly) return;
  const updated = original.replace(/^([ \t]*DATABASE_URL[ \t]*=[ \t]*).*$/m,
    (_, prefix) => prefix + '"' + url.href + '"');
  if (require('dotenv').parse(updated).DATABASE_URL !== url.href ||
      fs.readFileSync(file, 'utf8') !== original) throw new Error('Check .env');
  fs.writeFileSync(file, updated);
  console.log('Saved DATABASE_URL. Restart with npm run start:dev');
}

main().catch(error => {
  const code = error.errorCode || error.code;
  console.error(code === 'P1000' ? 'PostgreSQL rejected the password. Nothing saved.' :
    code === 'P1003' ? 'Database 9ON9 is missing. Nothing saved.' :
    'Could not complete local setup. Check .env and PostgreSQL.', code || '');
  process.exitCode = 1;
});
