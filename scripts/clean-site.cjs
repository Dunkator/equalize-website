#!/usr/bin/env node
/* Removes _site/ so tests always check a build from empty output, as Vercel
   does (Eleventy never deletes stale files). Local use only (.vercelignore). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

fs.rmSync(path.join(__dirname, '..', '_site'), { recursive: true, force: true });
