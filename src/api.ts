import fetch from 'node-fetch';
import type {
  Config,
  AspspsResponse,
  AuthorizationRequest,
  AuthorizationResponse,
  SessionResponse,
  BalancesResponse,
  TransactionsResponse,
} from './types';

const BASE_URL = 'https://api.enablebanking.com';

export class ApiClient {
  private jwt: string;
  private config: Config;

  constructor(jwt: string, config: Config) {
    this.jwt = jwt;
    this.config = config;
  }

  private createHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.jwt}`,
      'Content-Type': 'application/json',
      'psu-ip-address': this.config.psuIpAddress,
      'psu-user-agent': this.config.psuUserAgent,
    };
  }

  async getApplication(): Promise<string> {
    const response = await fetch(`${BASE_URL}/application`, {
      headers: this.createHeaders(),
    });
    return response.text();
  }

  async getAspsps(): Promise<AspspsResponse> {
    const response = await fetch(`${BASE_URL}/aspsps`, {
      headers: this.createHeaders(),
    });
    return response.json() as Promise<AspspsResponse>;
  }

  async startAuthorization(body: AuthorizationRequest): Promise<AuthorizationResponse> {
    const response = await fetch(`${BASE_URL}/auth`, {
      method: 'POST',
      headers: this.createHeaders(),
      body: JSON.stringify(body),
    });
    return response.json() as Promise<AuthorizationResponse>;
  }

  async createSession(code: string): Promise<SessionResponse> {
    const response = await fetch(`${BASE_URL}/sessions`, {
      method: 'POST',
      headers: this.createHeaders(),
      body: JSON.stringify({ code }),
    });
    return response.json() as Promise<SessionResponse>;
  }

  async getSession(sessionId: string): Promise<string> {
    const response = await fetch(`${BASE_URL}/sessions/${sessionId}`, {
      headers: this.createHeaders(),
    });
    return response.text();
  }

  async getAccountBalances(accountUid: string): Promise<BalancesResponse> {
    const response = await fetch(`${BASE_URL}/accounts/${accountUid}/balances`, {
      headers: this.createHeaders(),
    });
    return response.json() as Promise<BalancesResponse>;
  }

  async getAccountTransactions(
    accountUid: string,
    options: { dateFrom: string; continuationKey?: string }
  ): Promise<TransactionsResponse> {
    const params = new URLSearchParams({
      transaction_status: 'BOOK',
      date_from: options.dateFrom,
    });
    if (options.continuationKey) {
      params.append('continuation_key', options.continuationKey);
    }

    const response = await fetch(
      `${BASE_URL}/accounts/${accountUid}/transactions?${params}`,
      { headers: this.createHeaders() }
    );
    return response.json() as Promise<TransactionsResponse>;
  }
}
