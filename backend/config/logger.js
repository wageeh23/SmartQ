import { NODE_ENV } from './constants.js';

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const COLORS = { error: '\x1b[31m', warn: '\x1b[33m', info: '\x1b[36m', debug: '\x1b[90m' };
const RESET = '\x1b[0m';

const currentLevel = NODE_ENV === 'production' ? LEVELS.info : LEVELS.debug;

function formatMessage(level, message, meta = {}) {
  const ts = new Date().toISOString();
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';

  if (NODE_ENV === 'production') {
    return JSON.stringify({ ts, level, message, ...meta });
  }

  return `${COLORS[level]}[${ts}] [${level.toUpperCase()}]${RESET} ${message}${metaStr}`;
}

const logger = {
  error: (msg, meta) => { if (currentLevel >= LEVELS.error) console.error(formatMessage('error', msg, meta)); },
  warn:  (msg, meta) => { if (currentLevel >= LEVELS.warn)  console.warn(formatMessage('warn', msg, meta)); },
  info:  (msg, meta) => { if (currentLevel >= LEVELS.info)  console.log(formatMessage('info', msg, meta)); },
  debug: (msg, meta) => { if (currentLevel >= LEVELS.debug) console.log(formatMessage('debug', msg, meta)); },
};

export default logger;
