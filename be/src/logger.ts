import winston from 'winston';
import { env } from './env.js';

const REDACTED = '[REDACTED]';
const SENSITIVE_KEYS = new Set([
  'authorization',
  'password',
  'cifid',
  'accountnumber',
  'cardnumber',
  'token',
  'refreshtoken',
]);

const redact = (value: unknown): unknown => {
  if (value instanceof Error) return { message: value.message, stack: value.stack };
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [
        key,
        SENSITIVE_KEYS.has(key.toLowerCase()) ? REDACTED : redact(val),
      ]),
    );
  }
  return value;
};

const redactFormat = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (key === 'level' || key === 'message') continue;
    info[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? REDACTED : redact(info[key]);
  }
  return info;
});

const transports: winston.transport[] = [new winston.transports.Console()];
if (env.nodeEnv !== 'prod') {
  transports.push(new winston.transports.File({ filename: './logs/app.log' }));
}

export const logger = winston.createLogger({
  level: env.logLevel,
  format: winston.format.combine(
    winston.format.timestamp({format: () =>
        new Date().toLocaleString('en-MY', {
          timeZone: 'Asia/Kuala_Lumpur',
          hour12: false,
        }),}),
    winston.format.errors({ stack: true }),
    redactFormat(),
    winston.format.json(),
  ),
  transports,
});
