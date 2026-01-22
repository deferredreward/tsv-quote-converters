#!/usr/bin/env node
import { convertGLQuotes2OLQuotes, addGLQuoteCols } from './dist/tsv-quote-converters.mjs';

// Suppress console output during execution
const originalLog = console.log;
const originalError = console.error;
const suppressedLogs = [];

console.log = (...args) => suppressedLogs.push(args);
console.error = (...args) => suppressedLogs.push(args);

const command = process.argv[2];

if (command === 'gl2ol') {
  // Convert English (GL) to Hebrew/Greek (OL)
  const bibleLink = process.argv[3] || 'unfoldingWord/en_ult/master';
  const bookCode = process.argv[4];
  const tsvContent = process.argv[5];

  convertGLQuotes2OLQuotes({
    bibleLink,
    bookCode,
    tsvContent,
    trySeparatorsAndOccurrences: false,
    quiet: true
  })
    .then(result => {
      console.log = originalLog;
      console.error = originalError;
      originalLog(JSON.stringify(result));
    })
    .catch(error => {
      console.log = originalLog;
      console.error = originalError;
      originalError(JSON.stringify({ error: error.toString() }));
      process.exit(1);
    });

} else if (command === 'addgl') {
  // Add GL quote columns (converts OL back to GL)
  const bibleLinks = process.argv[3].split(',');
  const bookCode = process.argv[4];
  const tsvContent = process.argv[5];

  addGLQuoteCols({
    bibleLinks,
    bookCode,
    tsvContent,
    trySeparatorsAndOccurrences: false,
    quiet: true
  })
    .then(result => {
      console.log = originalLog;
      console.error = originalError;
      originalLog(JSON.stringify(result));
    })
    .catch(error => {
      console.log = originalLog;
      console.error = originalError;
      originalError(JSON.stringify({ error: error.toString() }));
      process.exit(1);
    });

} else {
  console.log = originalLog;
  console.error = originalError;
  originalError('Usage: node cli.js [gl2ol|addgl] [args...]');
  process.exit(1);
}
