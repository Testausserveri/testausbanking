export interface Config {
  keyPath: string;
  applicationId: string;
  redirectUrl: string;
  psuIpAddress: string;
  psuUserAgent: string;
  accountUid?: string;
  mongoUri?: string;
  mongoDbName?: string;
  mongoCollection?: string;
}

export interface Bank {
  name: string;
  country: string;
  logo?: string;
  psu_types: string[];
  beta?: boolean;
  bic?: string;
}

export interface AspspsResponse {
  aspsps: Bank[];
}

export interface AuthorizationRequest {
  access: {
    valid_until: string;
  };
  aspsp: {
    name: string;
    country: string;
  };
  state: string;
  redirect_url: string;
  psu_type: string;
}

export interface AuthorizationResponse {
  url: string;
}

export interface Account {
  uid: string;
  name: string;
  account_id: {
    iban: string;
  };
}

export interface SessionResponse {
  session_id: string;
  accounts: Account[];
}

export interface CLIOptions {
  verbose: boolean;
}

// Transaction types
export interface TransactionAmount {
  amount: string;
  currency: string;
}

export interface Party {
  name?: string;
}

export interface Transaction {
  entry_reference?: string;
  credit_debit_indicator?: 'CRDT' | 'DBIT';
  booking_date?: string;
  status?: string;
  transaction_amount?: TransactionAmount;
  creditor?: Party;
  debtor?: Party;
  remittance_information?: string[];
}

export interface TransactionsResponse {
  transactions: Transaction[];
  continuation_key?: string;
}

// Balance types
export interface BalanceAmount {
  amount: string;
  currency: string;
}

export interface Balance {
  balance_amount?: BalanceAmount;
  reference_date?: string;
  last_change_date_time?: string;
}

export interface BalancesResponse {
  balances: Balance[];
}

// MongoDB document types
export interface TransactionDocument {
  entry_reference: string | null;
  credit_debit_indicator: string | null;
  booking_date: Date | null;
  status: string | null;
  name: string | null;
  amount: string | null;
  currency: string | null;
  remittance_information: string | null;
  updated_at: Date;
}

export interface BalanceDocument {
  date: Date;
  amount: string | null;
  created_at: Date;
}

