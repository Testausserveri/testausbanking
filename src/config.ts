import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import type { Config } from './types';

dotenv.config();

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

export function loadConfig(): Config {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file not found: ${CONFIG_PATH}`);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
}

export function saveConfig(config: Config): void {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}
