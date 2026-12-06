// Vercel Runtime Cache: xona "versiyasi" shu yerda turadi.
// Har bir so'rovda bazaga bormaslik uchun: versiya o'zgarmagan bo'lsa, Neon'ga umuman tegmaymiz.
let cache = null;
try {
  const f = require('@vercel/functions');
  if (typeof f.getCache === 'function') cache = f.getCache();
} catch (_) { cache = null; }

async function getVer(key) {
  if (!cache) return null;
  try { const v = await cache.get(key); return v == null ? null : Number(v); } catch { return null; }
}
async function setVer(key, v) {
  if (!cache || v == null) return;
  try { await cache.set(key, Number(v), { ttl: 3 * 3600 }); } catch { /* kesh ishlamasa ham ilova ishlayveradi */ }
}

let waitUntil = p => p;
try {
  const f = require('@vercel/functions');
  if (typeof f.waitUntil === 'function') waitUntil = f.waitUntil;
} catch (_) {}

// Umumiy JSON kesh (so'rovnoma savollari, natijalar, "ovoz bergan" belgisi)
async function getJSON(key) {
  if (!cache) return null;
  try { const v = await cache.get(key); return v == null ? null : v; } catch { return null; }
}
async function setJSON(key, v, ttl) {
  if (!cache) return;
  try { await cache.set(key, v, { ttl: Math.max(30, Math.floor(ttl)) }); } catch { /* kesh ishlamasa ham ilova ishlayveradi */ }
}

module.exports = { getVer, setVer, getJSON, setJSON, waitUntil, hasCache: () => !!cache };
