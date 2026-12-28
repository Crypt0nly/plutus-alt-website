// Cheerio 1.2 and css-select 5 still read isTag on their domutils adapter.
// Remove this package when Cheerio supports the patched domutils 4 API.
export * from 'domutils-v4';
export { isTag } from 'domhandler';
