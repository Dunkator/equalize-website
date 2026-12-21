/* Header, footer and app-section content for framework pages (tools, hubs,
   guides). Available to templates as `nav`. Existing pages keep their own
   header and footer until Phase 3 (W04 §6).

   Generated parts (W04 §2.3, §2.6): "Free tools" appears only when the tools hub
   is built; "Guides" (header item and footer column) only when at least one
   guide is released; footer category links only for categories with a released
   tool. Those come from collections in the partials, never from this list. */
'use strict';

const stores = require('../store-links.js').CONFIG;

module.exports = Object.freeze({
  // Homepage sections. "How it works" stays in the footer (W04 proposal §4.1).
  header: [
    { label: 'Features', href: '/#features', hideBelow: 1024 },
    { slot: 'tools', label: 'Free tools' },
    { slot: 'guides', label: 'Guides' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'FAQ', href: '/#faq', hideBelow: 1024 }
  ],
  // Tool and hub pages: an in-page link to the page's own app section, never
  // /#download, so leaving the page never destroys memory-only work (W04 A8).
  cta: { label: 'Get the app', href: '#get-equalize' },
  footer: {
    tagline: 'Your household, in balance.', // W04 Q2 open: board default keeps the current tagline
    description: 'A household management app for couples, families, housemates and shared homes.',
    email: 'hello@equalizeapp.com',
    product: [
      { label: 'Features', href: '/#features' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Pricing', href: '/#pricing' },
      { label: 'FAQ', href: '/#faq' }
    ],
    legal: [
      { label: 'Privacy Policy', href: '/privacy.html' },
      { label: 'Terms & Conditions', href: '/terms.html' },
      { label: 'Account & Data Deletion', href: '/account-deletion.html' },
      { label: 'Equalize Insights', href: '/equalize-insights.html' },
      { label: 'Trust Principles', href: '/trust.html' }
    ],
    copyright: '© 2026 Equalize. All rights reserved.',
    signoff: 'Made for fairer shared homes.'
  },
  // End-of-page app section (#get-equalize). Claims match the homepage; product
  // confirmation is still needed before each release (decision review §3).
  appSection: {
    general: {
      heading: "When it's more than a one-off",
      points: [
        'Log shared expenses and split them equally, by percentage or by custom amount',
        'Keep a running balance and settle up when it suits you',
        'Assign chores and track completion together'
      ]
    },
    // CR-6: Codex's approved household-tool copy (docs/w06-wave1-household-approval.md),
    // the default for every non-money tool and guide.
    household: {
      heading: 'Share the chores with Equalize',
      points: [
        'Assign chores to people in your household',
        'See which jobs are done and which still need doing',
        'Share a shopping list and see who’s buying what'
      ]
    },
    // D-9 (21 Dec 2026): per-tool household variants, approved with the bridge copy.
    'cleaning-schedule': {
      heading: 'Share the cleaning with Equalize',
      points: ['Give each cleaning job a named owner', 'Check which chores are still open', 'Tick off chores as you finish them']
    },
    'chore-chart': {
      heading: 'Keep your chore chart up to date',
      points: ['Assign a chore to someone in your household', 'Mark finished jobs as done', 'See what still needs doing']
    },
    'first-apartment': {
      heading: 'Get ready for moving day together',
      points: ['Keep one shared list of things to buy', 'See who’s buying what', 'Assign jobs like unpacking the kitchen']
    },
    'shopping-list': {
      heading: 'Take the list to the shops',
      points: ['Keep one shopping list for your household', 'See who’s buying what']
    },
    'mental-load': {
      heading: 'Share the planning as well as the doing',
      points: ['Add a planning job, such as writing the meal plan', 'Agree who will take it on and assign it in the app', 'See when it’s done']
    },
    money: {
      heading: 'Keep your shared costs in balance, every day',
      points: [
        'Log shared expenses and split them equally, by percentage or by custom amount',
        "See a running balance of who's contributed what",
        'One subscription covers everyone in your household'
      ]
    },
    fine: 'The free tools stay free. Equalize is a separate subscription app with a 7-day free trial for eligible new subscribers.'
  },
  // App screenshots beside the app section: genuine screens only, matched to
  // each tool's purpose (founder, 21 Dec 2026). Tool id first, then category;
  // guides use their first tool. Anything else shows the dashboard.
  appPhones: {
    images: {
      money: ['money.jpeg', 'Equalize screen showing shared expenses and balances'],
      chores: ['chores.jpeg', 'Equalize screen showing a scheduled chore and who it is assigned to'],
      shopping: ['shopping.jpeg', 'Equalize screen showing a shared shopping list'],
      report: ['monthly-report.jpeg', 'Equalize monthly report showing who settles up with whom'],
      dashboard: ['dashboard.jpeg', 'Equalize household dashboard screen']
    },
    tools: {
      'expense-split': 'report',
      'grocery-budget': 'shopping', 'shopping-list': 'shopping', 'first-apartment': 'shopping',
      'mental-load': 'chores'
    },
    categories: { money: 'money', chores: 'chores', shopping: 'shopping' }
  },
  stores: { apple: stores.appleUrl, google: stores.googleUrl },
  // Promise strips (W04 board).
  promise: {
    tool: [['check', 'Free'], ['check', 'No account'], ['lock', 'Entries stay in your browser']],
    hub: [['check', 'Free'], ['check', 'No account'], ['lock', 'Entries stay in your browser'], ['print', 'Print or download results']]
  },
  // Approved notices (W04 board; proposal §7.2).
  privacyNotice: 'Your entries are processed in this browser and are not sent to Equalize. Download or print your result before closing the page.',
  noscriptNotice: 'This tool runs in your browser and needs JavaScript. The method and worked examples below explain how to do it by hand.'
});
