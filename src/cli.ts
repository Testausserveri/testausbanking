import { Command } from 'commander';
import { loadConfig } from './config';
import { runAuth } from './auth';
import { runTransactions } from './transactions';

const program = new Command();

program
  .name('testausbanking')
  .version('1.0.0')
  .option('-v, --verbose', 'Enable verbose output', false)
  .option('--auth', 'Run authentication flow to connect a bank account')
  .action(async (options) => {
    try {
      const config = loadConfig();
      const verbose = options.verbose as boolean;
      const isAuthMode = options.auth as boolean;

      if (isAuthMode) {
        await runAuth(config, verbose);
      } else {
        // Transactions mode
        if (!config.accountUid) {
          console.log('No account configured.');
          console.log('');
          console.log('To get started, run with --auth to connect a bank account:');
          console.log('  tsx src/cli.ts --auth');
          console.log('');
          process.exit(1);
        }

        await runTransactions(config, verbose);
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();
