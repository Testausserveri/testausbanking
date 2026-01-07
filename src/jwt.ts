import fs from 'fs';
import jwa from 'jwa';
import type { Config } from './types';

function encodeData(data: object): string {
  return Buffer.from(JSON.stringify(data)).toString('base64').replace(/=/g, '');
}

function getJWTHeader(applicationId: string): string {
  return encodeData({
    typ: 'JWT',
    alg: 'RS256',
    kid: applicationId,
  });
}

function getJWTBody(exp: number): string {
  const timestamp = Math.floor(Date.now() / 1000);
  return encodeData({
    iss: 'enablebanking.com',
    aud: 'api.enablebanking.com',
    iat: timestamp,
    exp: timestamp + exp,
  });
}

function signWithKey(data: string, keyPath: string): string {
  const key = fs.readFileSync(keyPath, 'utf-8');
  const hmac = jwa('RS256');
  return hmac.sign(data, key);
}

export function generateJWT(config: Config, expiresIn = 3600): string {
  const header = getJWTHeader(config.applicationId);
  const body = getJWTBody(expiresIn);
  const signature = signWithKey(`${header}.${body}`, config.keyPath);
  return `${header}.${body}.${signature}`;
}

