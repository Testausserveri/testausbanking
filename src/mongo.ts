import { MongoClient } from 'mongodb';
import type {
  Config,
  Transaction,
  TransactionDocument,
  BalancesResponse,
  BalanceDocument,
} from './types';

interface MongoConfig {
  uri: string | undefined;
  dbName: string;
}

function getMongoConfig(config: Config): MongoConfig {
  return {
    uri: process.env.MONGODB_URI || config.mongoUri,
    dbName: process.env.MONGODB_DB || config.mongoDbName || 'enablebanking',
  };
}

function mapTransactionToDocument(tx: Transaction): TransactionDocument | null {
  if (!tx) return null;

  const indicator = tx.credit_debit_indicator;
  const relatedParty = indicator === 'DBIT' ? tx.creditor : tx.debtor;
  const amountInfo = tx.transaction_amount;

  let bookingDate: Date | null = null;
  if (tx.booking_date) {
    bookingDate = new Date(tx.booking_date + 'T00:00:00Z');
  }

  return {
    entry_reference: tx.entry_reference || null,
    credit_debit_indicator: indicator || null,
    booking_date: bookingDate,
    status: tx.status || null,
    name: relatedParty?.name || null,
    amount: amountInfo?.amount || null,
    currency: amountInfo?.currency || null,
    remittance_information: tx.remittance_information?.join('; ') || null,
    updated_at: new Date(),
  };
}

export async function insertBalanceToMongo(
  config: Config,
  balanceData: BalancesResponse
): Promise<void> {
  const { uri, dbName } = getMongoConfig(config);

  if (!uri) {
    console.log('Skipping MongoDB balance insert: no MONGODB_URI or mongoUri in config');
    return;
  }

  if (!balanceData?.balances?.length) {
    console.log('No balance data to insert');
    return;
  }

  const balance = balanceData.balances[0];
  const balanceAmount = balance.balance_amount;

  // Extract date
  let dateString = balance.reference_date;
  if (!dateString && balance.last_change_date_time) {
    dateString = balance.last_change_date_time.split('T')[0];
  }
  if (!dateString) {
    dateString = new Date().toISOString().split('T')[0];
  }

  const document: BalanceDocument = {
    date: new Date(dateString + 'T00:00:00Z'),
    amount: balanceAmount?.amount || null,
    created_at: new Date(),
  };

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const collection = client.db(dbName).collection('bank_balance');
    await collection.insertOne(document);
    console.log(`Balance inserted: date=${dateString}, amount=${document.amount}`);
  } catch (error) {
    console.error('Failed to insert balance to MongoDB:', error);
  } finally {
    await client.close();
  }
}

export async function upsertTransactionsToMongo(
  config: Config,
  transactions: Transaction[]
): Promise<void> {
  const { uri, dbName } = getMongoConfig(config);

  if (!uri) {
    console.log('Skipping MongoDB upsert: no MONGODB_URI or mongoUri in config');
    return;
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const collection = client.db(dbName).collection('bank_transactions');

    const operations = transactions.reduce<Array<{
      updateOne: {
        filter: { entry_reference: string };
        update: { $set: TransactionDocument };
        upsert: boolean;
      };
    }>>((ops, tx) => {
      const doc = mapTransactionToDocument(tx);

      if (!doc?.entry_reference) {
        console.warn('Skipping transaction without entry_reference');
        return ops;
      }

      ops.push({
        updateOne: {
          filter: { entry_reference: doc.entry_reference },
          update: { $set: doc },
          upsert: true,
        },
      });

      return ops;
    }, []);

    if (!operations.length) {
      console.log('No transactions with entry_reference to upsert');
      return;
    }

    const result = await collection.bulkWrite(operations, { ordered: false });
    console.log(
      `MongoDB upsert complete. Matched: ${result.matchedCount}, ` +
      `Modified: ${result.modifiedCount}, Upserted: ${result.upsertedCount}`
    );
  } catch (error) {
    console.error('Failed to upsert transactions to MongoDB:', error);
  } finally {
    await client.close();
  }
}

