(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CascadePriceLimit = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const CONFIG = 'cascade-price-limit-v1', AUDIT = 'cascade-price-limit-audit-v1';
  function read(key, fallback) { try { const v = JSON.parse(root.localStorage.getItem(key)); return v == null ? fallback : v; } catch (_) { return fallback; } }
  function write(key, value) { root.localStorage.setItem(key, JSON.stringify(value)); }
  function valid(n) { return typeof n === 'number' && Number.isFinite(n) && n >= 0.1 && n <= 100; }
  function get() { const x = read(CONFIG, {}); return { enabled: x.enabled === true && valid(x.percent), percent: valid(x.percent) ? x.percent : null, allowManualOverride: x.allowManualOverride === true }; }
  function audit(entry) { const items = read(AUDIT, []); const list = Array.isArray(items) ? items : []; list.unshift({ ...entry, date: new Date().toISOString() }); write(AUDIT, list); return list; }
  function save(percent, user, allowManualOverride = get().allowManualOverride) {
    if (percent !== null && !valid(percent)) throw new Error('Enter a percentage between 0.1 and 100.');
    const old = get(); const next = { enabled: percent !== null, percent: percent === null ? old.percent : percent, allowManualOverride: allowManualOverride === true };
    const limitChanged = old.enabled !== next.enabled || (next.enabled && old.percent !== next.percent);
    const overrideChanged = old.allowManualOverride !== next.allowManualOverride;
    if (!limitChanged && !overrideChanged) return next;
    const previousConfig = root.localStorage.getItem(CONFIG);
    const previousAudit = root.localStorage.getItem(AUDIT);
    try {
      write(CONFIG, next);
      if (limitChanged) audit({ user, action: !next.enabled ? 'Price Cascade Limit disabled' : !old.enabled ? 'Price Cascade Limit enabled' : 'Limit changed', status: next.enabled ? 'ON' : 'OFF', limit: !next.enabled ? '—' : old.enabled ? `${old.percent}% → ${next.percent}%` : `${next.percent}%` });
    if (overrideChanged) audit({ user, action: next.allowManualOverride ? 'Manual limit override enabled' : 'Manual limit override disabled', status: next.allowManualOverride ? 'ON' : 'OFF', limit: next.enabled ? `${next.percent}%` : '\u2014' });
    } catch (error) {
      try {
        if (previousConfig === null) root.localStorage.removeItem(CONFIG); else root.localStorage.setItem(CONFIG, previousConfig);
        if (previousAudit === null) root.localStorage.removeItem(AUDIT); else root.localStorage.setItem(AUDIT, previousAudit);
      } catch (_) { /* Report the original storage error. */ }
      throw error;
    }
    return next;
  }
  // Inputs are decimal currency/percent values. Integer arithmetic avoids binary floating-point boundary errors.
  function decimal(n) {
    const [whole, fraction = ''] = String(n).split('.');
    return { value: BigInt(whole + fraction), scale: 10n ** BigInt(fraction.length) };
  }
  function calculate(offers, config = get()) {
    const eligible = offers.filter(x => typeof x.price === 'number' && Number.isFinite(x.price) && x.price >= 0);
    const best = eligible.length ? Math.min(...eligible.map(x => x.price)) : null;
    if (!config.enabled || !valid(config.percent) || best === null) return { best, max: null, exactMax: null };
    const price = decimal(best), percent = decimal(config.percent);
    const numerator = price.value * (100n * percent.scale + percent.value);
    const denominator = price.scale * 100n * percent.scale;
    return { best, max: Number(numerator * 100n / denominator) / 100, exactMax: Number(numerator) / Number(denominator), numerator: String(numerator), denominator: String(denominator) };
  }
  function blocked(price, result) {
    if (result.max === null) return false;
    const value = decimal(price);
    return value.value * BigInt(result.denominator) > BigInt(result.numerator) * value.scale;
  }
  // Capture once at the start of a real supplier attempt, after all other rules have passed.
  function startAttempt(eligibleOffers, config = get()) {
    const result = calculate(eligibleOffers, config);
    return { CascadeBaselinePrice: result.best, ceiling: result, offers: eligibleOffers.slice().sort((a, b) => a.price - b.price) };
  }
  // The response adapter returns true only for a successful supplier attempt.
  function runAttempt(eligibleOffers, config, respond, preferredOfferKey = null, manualApproved = false) {
    const snapshot = startAttempt(eligibleOffers, config);
    const preferred = preferredOfferKey ? snapshot.offers.find(offer => offer.key === preferredOfferKey) : null;
    const queue = preferred ? [preferred, ...snapshot.offers.filter(offer => offer.key !== preferred.key)] : snapshot.offers;
    const attempts = [], skipped = [];
    let fulfilled = null;
    for (const offer of queue) {
      if (blocked(offer.price, snapshot.ceiling) && !(offer === preferred && config.allowManualOverride && manualApproved)) { skipped.push(offer); continue; }
      const success = respond(offer) === true;
      attempts.push({ offer, success });
      if (success) { fulfilled = offer; break; }
    }
    return { snapshot, attempts, skipped, fulfilled };
  }
  return { get, save, calculate, blocked, startAttempt, runAttempt, audit, getAudit: () => { const a = read(AUDIT, []); return Array.isArray(a) ? a : []; } };
});
