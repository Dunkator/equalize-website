'use strict';

// Directory data applies only to this checklist and its guide. Keep the shared
// layout, store destinations and subscription wording from the site copy bank.
const nav = require('../../_data/nav.js');
const general = {
  heading: 'Share the chores with Equalize',
  points: [
    'Assign chores to people in your household',
    'See which jobs are done and which still need doing',
    'Share a shopping list and see who’s buying what'
  ]
};

module.exports = {
  eleventyComputed: {
    nav: () => ({ ...nav, appSection: { ...nav.appSection, general } })
  }
};
