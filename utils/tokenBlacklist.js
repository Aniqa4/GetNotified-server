// In-memory blacklist for revoked access tokens, keyed by jti (JWT ID).
// Safe with short-lived (15-minute) access tokens — the set stays small
// and entries are cleaned up before they accumulate.
const blacklist = new Map(); // jti -> expiresAt (ms)

const add = (jti, exp) => {
  blacklist.set(jti, exp * 1000); // exp is seconds, store as ms
};

const has = (jti) => {
  const expiresAt = blacklist.get(jti);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    blacklist.delete(jti);
    return false;
  }
  return true;
};

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [jti, expiresAt] of blacklist.entries()) {
    if (now > expiresAt) blacklist.delete(jti);
  }
}, 5 * 60 * 1000);

module.exports = { add, has };
