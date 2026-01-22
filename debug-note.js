#!/usr/bin/env node
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import fs from 'fs';

// Get the input file from command line
const inputFile = process.argv[2] || 'tn_OBA.tsv';

console.log(`Reading file: ${inputFile}`);
const tsvContent = fs.readFileSync(inputFile, 'utf8');

// BREAKPOINT 1: Check the raw TSV content
debugger;

console.log('Parsing TSV...');
const tsvRecords = parse(tsvContent, {
  columns: true,
  delimiter: '\t',
  quote: '"',
  escape: '"',
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true
});

// BREAKPOINT 2: Check the parsed records
debugger;

// Check if Note field exists in the parsed records
const firstRecord = tsvRecords[0];
console.log('First record keys:', Object.keys(firstRecord));
console.log('Note field exists:', 'Note' in firstRecord);
if ('Note' in firstRecord) {
  console.log('Sample Note value:', firstRecord['Note']);
}

// Count records with Note field
const recordsWithNote = tsvRecords.filter(record => 'Note' in record && record['Note']);
console.log(`Records with Note field: ${recordsWithNote.length}/${tsvRecords.length}`);

// Get all columns from the first record
const columns = Object.keys(firstRecord);
console.log('All columns:', columns);

// BREAKPOINT 3: Check columns before stringify
debugger;

// Stringify back to TSV
console.log('Stringifying back to TSV...');
const outputTsv = stringify(tsvRecords, {
  header: true,
  delimiter: '\t',
  quote: '"',
  quoted: false,
  quoted_empty: false,
  quoted_string: false,
  columns: columns,
  cast: {
    string: (value, context) => {
      // Only quote the TargetFullVerse field
      if (context.column === 'TargetFullVerse') {
        return value;
      }
      // For other fields, return the value without quotes
      return value || '';
    }
  }
});

// BREAKPOINT 4: Check the output TSV
debugger;

// Write to debug output file
const outputFile = 'debug-output.tsv';
fs.writeFileSync(outputFile, outputTsv, 'utf8');
console.log(`Output written to: ${outputFile}`);

// Check if Note field is in the output
const outputRecords = parse(outputTsv, {
  columns: true,
  delimiter: '\t',
  quote: '"',
  escape: '"',
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true
});

// BREAKPOINT 5: Check the re-parsed output
debugger;

const outputFirstRecord = outputRecords[0];
console.log('Output first record keys:', Object.keys(outputFirstRecord));
console.log('Note field exists in output:', 'Note' in outputFirstRecord);
if ('Note' in outputFirstRecord) {
  console.log('Sample Note value in output:', outputFirstRecord['Note']);
}

// Count records with Note field in output
const outputRecordsWithNote = outputRecords.filter(record => 'Note' in record && record['Note']);
console.log(`Output records with Note field: ${outputRecordsWithNote.length}/${outputRecords.length}`); 