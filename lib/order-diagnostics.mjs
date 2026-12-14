const names = new Set(['MongoServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError', 'MongoServerError', 'MongoParseError', 'MongoTopologyClosedError']);
const codes = new Set(['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', 13, 18, 11000]);

export function safeErrorDetails(error) {
  const categories = new Set();
  const visited = new Set();
  function inspect(value, depth = 0) {
    if (!value || typeof value !== 'object' || depth > 4 || visited.has(value)) return;
    visited.add(value);
    if (names.has(value.name)) categories.add(value.name);
    if (codes.has(value.code)) categories.add(value.code);
    inspect(value.cause, depth + 1);
    if (value.reason?.servers instanceof Map) {
      for (const server of value.reason.servers.values()) inspect(server.error, depth + 1);
    }
  }
  inspect(error);
  return { categories: categories.size ? [...categories] : ['unclassified'] };
}
