#!/usr/bin/env node
// HealthHire command line. All the logic lives in lib/cli.mjs.
import { run } from '../lib/cli.mjs';

run(process.argv.slice(2)).catch(e => { console.error(`HealthHire: ${e.message}`); process.exit(1); });
