#!/usr/bin/env node

import { config } from 'dotenv';
import { Command } from 'commander';
import { testCommand } from './commands/test';

// Try to load .env.local for local development
// In production, env vars are injected by the deployment platform
try {
  config({ path: '.env.local' });
} catch (err) {
  // Fail silently if dotenv not available or .env.local doesn't exist
  // Production will use platform-injected environment variables
}

const program = new Command();

program
  .name('promitly')
  .description('CLI for Promitly prompt evaluation')
  .version('0.1.0');

program
  .command('test')
  .description('Run prompt evaluations from config file')
  .option('-c, --config <path>', 'path to config file', 'promitly.config.json')
  .option('-v, --verbose', 'verbose output')
  .action(testCommand);

program.parse();