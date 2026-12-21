/* Normalisation used to compare the legal pages with the pre-launch site
   (28dac9a). Shared by tests/launch.test.cjs and scripts/make-parity-manifest.cjs
   so the Git-history check and the checked-in manifest use identical rules.
   Changing these rules requires regenerating the manifest from history. */
'use strict';

const LEGAL_REFERENCE = '28dac9a';
const LEGAL_FILES = ['privacy.html', 'terms.html', 'account-deletion.html', 'equalize-insights.html', 'trust.html'];

const lf = html => html.replace(/\r\n/g, '\n');

// Brand-only normalisation: the header/footer logo and favicon links may change.
const brand = html => html
  .replace(/<svg class="logo-icon"[^]*?<\/svg>|<img class="logo-icon"[^>]*>/g, '<LOGO>')
  .replace(/^[ \t]*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n/gm, '');

const stripDisclosure = (file, html) => file === 'privacy.html' ? html
  .replace(/<p>Some links we share on social media[^]*?<\/p>/, '')
  .replace(/<p>(?:When you follow a campaign link|Google Play links from marketing campaigns)[^]*?<\/p>/, '') : html;

/** The 28dac9a page, as stored in Git, in comparable form. */
const normaliseReference = (file, html) => brand(stripDisclosure(file, lf(html)));

/** The current page, with the W02-approved changes mapped back, in comparable form. */
function normaliseCurrent(file, html) {
  const after = lf(html)
    // W02 (approved scope): apex canonical/og:url and root-relative homepage
    // links (because /index.html now redirects). Legal text must not change.
    .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")https:\/\/equalizeapp\.com\//g, '$1https://www.equalizeapp.com/')
    .replace(/href="\/#/g, 'href="index.html#').replace(/href="\/"/g, 'href="index.html"')
    .replace(/href="index.html#download" class="btn/g, 'href="index.html#pricing" class="btn');
  return brand(stripDisclosure(file, after));
}

module.exports = { LEGAL_REFERENCE, LEGAL_FILES, normaliseReference, normaliseCurrent };
