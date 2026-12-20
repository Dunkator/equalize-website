/* Exposes data/pricing.json to templates as `pricing`, with derived display
   values and the store transition state (evaluated at build time). The same
   module is used by tests and scripts/check-pricing-release.cjs. */
const { pricing, derive, transition } = require('../../data/pricing.cjs');

module.exports = () => ({ ...pricing, derived: derive(), transition: transition() });
