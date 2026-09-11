/**
 * Upload client wrapper with a short client-side timeout and exponential
 * backoff retry, intended to prevent asset upload requests from hanging
 * until the gateway's 30s timeout during S3 connectivity/latency issues.
 *
 * Draft implementation — part of incident follow-up (see issue: Add
 * retry/backoff and shorter client timeout to upload endpoint).
 */

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 250;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout(promiseFactory, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Upload request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promiseFactory()
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Uploads an asset with retry + exponential backoff.
 *
 * @param {Function} uploadFn - () => Promise, performs the actual S3 upload call.
 * @param {Object} [options]
 * @param {number} [options.timeoutMs] - Per-attempt timeout.
 * @param {number} [options.maxRetries] - Max retry attempts after the first try.
 * @param {number} [options.baseBackoffMs] - Base delay for exponential backoff.
 */
async function uploadWithRetry(uploadFn, options = {}) {
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const baseBackoffMs = options.baseBackoffMs || BASE_BACKOFF_MS;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await withTimeout(uploadFn, timeoutMs);
    } catch (err) {
      lastError = err;

      if (attempt === maxRetries) {
        break;
      }

      const backoff = baseBackoffMs * 2 ** attempt;
      const jitter = Math.random() * baseBackoffMs;
      await sleep(backoff + jitter);
    }
  }

  throw new Error(
    `Upload failed after ${maxRetries + 1} attempts: ${lastError && lastError.message}`
  );
}

module.exports = {
  uploadWithRetry,
  DEFAULT_TIMEOUT_MS,
  MAX_RETRIES,
  BASE_BACKOFF_MS,
};
