// Ocur site — entry for the reading pages: the legal pages (/privacy, /terms,
// their German twins, the Impressum), "Where your data goes" and the product
// guides. Deliberately light: the same nav, theme and footer as the marketing
// pages (chrome.js), but no lens, no animation library and no dictionary.
// A policy has to render fast, read fine with JS off, and stay reachable for
// Google's OAuth reviewers, so nothing here is load-bearing for the content.

import './prism.css';
import './reading.css';
import { initAnalytics } from '../analytics.js';
import { initAttribution } from '../attribution.js';
import { initTheme, initNav, initLanguage, initDoors, initContents, setYear } from './chrome.js';

initAnalytics();
initAttribution();
initTheme();
initNav();
initLanguage();
initDoors();
initContents();
setYear();
