/* Supported currencies for the currency select (contract C-1). The list and
   precision come from the financial core (currencyPrecision) through
   js/adapters/money.js, so templates never duplicate the allowlist.
   Shape: [{ code, precision, unit, name, label }] in the core's order. */
'use strict';
const { currencies } = require('../js/adapters/money.js');

module.exports = () => currencies().map(c => ({ ...c, label: `${c.name} (${c.code})` }));
