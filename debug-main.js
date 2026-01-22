#!/usr/bin/env node
import { addGLQuoteCols } from './src/core/addGLQuoteCols.js';
import fs from 'fs';
import path from 'path';

// Get the input file from command line
const inputFile = process.argv[2] || 'tn_OBA.tsv';
const bookCode = process.argv[3] || 'oba';

console.log(`Reading file: ${inputFile}`);
const tsvContent = fs.readFileSync(inputFile, 'utf8');

// BREAKPOINT 1: Check the raw TSV content
debugger;

console.log(`Processing with book code: ${bookCode}`);
addGLQuoteCols({
  bibleLinks: ['unfoldingWord/en_ult/master'],
  bookCode: bookCode,
  tsvContent: tsvContent,
  trySeparatorsAndOccurrences: false,
  quiet: false,
  includeFullVerse: true
})
.then(result => {
  // BREAKPOINT 2: Check the result
  debugger;
  
  console.log('Processing completed');
  
  // Write output to file
  const outputFile = 'debug-main-output.tsv';
  fs.writeFileSync(outputFile, result.output, 'utf8');
  console.log(`Output written to: ${outputFile}`);
  
  // Check for errors
  if (result.errors.length > 0) {
    console.log('Errors encountered:', result.errors);
  }
})
.catch(error => {
  console.error('Error:', error);
}); 