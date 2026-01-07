import prompts from 'prompts';
import type { Config, Bank, Account } from './types';
import { generateJWT } from './jwt';
import { saveConfig } from './config';
import { ApiClient } from './api';

function extractCodeFromUrl(url: string): string {
  const query = url.split('?')[1];
  if (!query) {
    throw new Error('Invalid redirect URL: no query parameters');
  }
  for (const pair of query.split('&')) {
    const [key, val] = pair.split('=');
    if (key === 'code') {
      return val;
    }
  }
  throw new Error('Invalid redirect URL: no code parameter found');
}

async function selectBank(banks: Bank[]): Promise<Bank> {
  const { selectedBank } = await prompts({
    type: 'autocomplete',
    name: 'selectedBank',
    message: 'Search and select a bank',
    choices: banks.map((bank) => ({
      title: `${bank.name} (${bank.country})`,
      value: bank,
    })),
    suggest: (input, choices) => {
      const inputLower = input.toLowerCase();
      return Promise.resolve(
        choices.filter((choice) =>
          choice.title.toLowerCase().includes(inputLower)
        )
      );
    },
  });

  if (!selectedBank) {
    throw new Error('No bank selected');
  }

  return selectedBank;
}

async function selectAccount(accounts: Account[]): Promise<Account> {
  const { accountUid } = await prompts({
    type: 'select',
    name: 'accountUid',
    message: 'Pick an account',
    choices: accounts.map((acc) => ({
      title: `${acc.name} (${acc.account_id.iban})`,
      value: acc.uid,
    })),
  });

  if (!accountUid) {
    throw new Error('No account selected');
  }

  const account = accounts.find((acc) => acc.uid === accountUid);
  if (!account) {
    throw new Error('Account not found');
  }

  return account;
}

async function promptRedirectUrl(): Promise<string> {
  const { redirectedUrl } = await prompts({
    type: 'text',
    name: 'redirectedUrl',
    message: 'Authorize consent and paste the redirected URL',
  });

  if (!redirectedUrl) {
    throw new Error('No URL provided');
  }

  return redirectedUrl;
}

export async function runAuth(config: Config, verbose: boolean): Promise<void> {
  const jwt = generateJWT(config);
  const api = new ApiClient(jwt, config);

  if (verbose) {
    const appData = await api.getApplication();
    console.log('Application data:', appData);
  }

  console.log('Fetching available banks...');
  const { aspsps } = await api.getAspsps();
  console.log(`Found ${aspsps.length} banks`);

  const selectedBank = await selectBank(aspsps);
  console.log(`Selected: ${selectedBank.name} (${selectedBank.country})`);

  // 6 months ahead (180 days - maximum consent validity)
  const validUntil = new Date(Date.now() + 179.5 * 24 * 60 * 60 * 1000);

  const authResponse = await api.startAuthorization({
    access: {
      valid_until: validUntil.toISOString(),
    },
    aspsp: {
      name: selectedBank.name,
      country: selectedBank.country,
    },
    state: 'testausbanking_auth',
    redirect_url: config.redirectUrl,
    psu_type: 'business',
  });

  console.log(`\nPlease go to: ${authResponse.url}\n`);

  const redirectedUrl = await promptRedirectUrl();
  const code = extractCodeFromUrl(redirectedUrl);

  console.log('Creating session...');
  const session = await api.createSession(code);

  if (verbose) {
    const sessionData = await api.getSession(session.session_id);
    console.log('Session data:', sessionData);
  }

  console.log(`\nFound ${session.accounts.length} account(s)`);
  const account = await selectAccount(session.accounts);
  console.log(`Account picked: ${account.name} (${account.account_id.iban})`);

  saveConfig({
    ...config,
    accountUid: account.uid,
  });

  console.log('\n✓ Authentication successful. You can now run transactions mode to fetch transactions.');
}
