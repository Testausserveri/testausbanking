import type { Config, Transaction } from './types';
import { generateJWT } from './jwt';
import { ApiClient } from './api';
import { insertBalanceToMongo, upsertTransactionsToMongo } from './mongo';

export async function runTransactions(
  config: Config,
  verbose: boolean
): Promise<void> {
  const jwt = generateJWT(config);
  const api = new ApiClient(jwt, config);
  const accountUid = config.accountUid!;

  console.log(`Using account: ${accountUid}`);

  // Fetch and store balance
  console.log('Fetching account balance...');
  try {
    const balanceData = await api.getAccountBalances(accountUid);
    if (verbose) {
      console.log('Balance data:', JSON.stringify(balanceData, null, 2));
    }
    await insertBalanceToMongo(config, balanceData);
  } catch (error) {
    console.error('Failed to fetch balance:', error);
  }

  // Fetch all transactions with pagination
  const allTransactions: Transaction[] = [];
  let continuationKey: string | undefined;
  let pageCount = 0;

  // Fetch from 1 year ago
  const dateFrom = new Date();
  dateFrom.setFullYear(dateFrom.getFullYear() - 1);
  const dateFromStr = dateFrom.toISOString().split('T')[0];

  console.log(`Fetching transactions from ${dateFromStr} to now...`);

  do {
    pageCount++;
    console.log(
      `Fetching page ${pageCount}${continuationKey ? ' (continuing...)' : ''}...`
    );

    try {
      const response = await api.getAccountTransactions(accountUid, {
        dateFrom: dateFromStr,
        continuationKey,
      });

      if (verbose && (!response.transactions || response.transactions.length === 0)) {
        console.log('Response with no transactions:', JSON.stringify(response, null, 2));
      }

      if (response.transactions?.length) {
        allTransactions.push(...response.transactions);
        console.log(
          `Fetched ${response.transactions.length} transactions (total: ${allTransactions.length})`
        );
      } else {
        console.log(`Fetched 0 transactions (total: ${allTransactions.length})`);
      }

      continuationKey = response.continuation_key;
      if (continuationKey && verbose) {
        console.log(`Next continuation_key: ${continuationKey.substring(0, 50)}...`);
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      break;
    }
  } while (continuationKey);

  console.log(`\nCompleted! Total transactions fetched: ${allTransactions.length}`);

  await upsertTransactionsToMongo(config, allTransactions);
}
