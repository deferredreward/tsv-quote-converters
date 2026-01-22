#!/usr/bin/env node
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import fs from 'fs';

// Get the input file from command line
const inputFile = process.argv[2] || 'tn_OBA.tsv';

console.log(`Reading file: ${inputFile}`);
const tsvContent = fs.readFileSync(inputFile, 'utf8');

// Parse the TSV content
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

// Check if Note field exists in the parsed records
const firstRecord = tsvRecords[0];
console.log('First record keys:', Object.keys(firstRecord));
console.log('Note field exists in first record:', 'Note' in firstRecord);

// Count records with Note field
const recordsWithNote = tsvRecords.filter(record => 'Note' in record && record['Note']);
console.log(`Records with Note field: ${recordsWithNote.length}/${tsvRecords.length}`);

// Get all columns from the first record
const columns = Object.keys(firstRecord);
console.log('All columns:', columns);

// BREAKPOINT: Before stringify
debugger;

// Test 1: Basic stringify with all columns
console.log('\nTest 1: Basic stringify with all columns');
const outputTsv1 = stringify(tsvRecords, {
  header: true,
  delimiter: '\t',
  columns: columns
});

// Check if Note field is in the output
const outputRecords1 = parse(outputTsv1, {
  columns: true,
  delimiter: '\t',
  quote: '"',
  escape: '"',
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true
});

console.log('Test 1 - Note field exists in output:', 'Note' in outputRecords1[0]);
console.log(`Test 1 - Records with Note field: ${outputRecords1.filter(r => 'Note' in r && r['Note']).length}/${outputRecords1.length}`);

// Test 2: Stringify with explicit cast function
console.log('\nTest 2: Stringify with cast function');
const outputTsv2 = stringify(tsvRecords, {
  header: true,
  delimiter: '\t',
  quote: '"',
  quoted: false,
  quoted_empty: false,
  quoted_string: false,
  columns: columns,
  cast: {
    string: (value, context) => {
      // Log the column name and value for the first few records
      if (context.column === 'Note' && context.index < 3) {
        console.log(`Note value for record ${context.index}:`, value ? value.substring(0, 30) + '...' : 'undefined');
      }
      // Only quote the TargetFullVerse field
      if (context.column === 'TargetFullVerse') {
        return value;
      }
      // For other fields, return the value without quotes
      return value || '';
    }
  }
});

// Check if Note field is in the output
const outputRecords2 = parse(outputTsv2, {
  columns: true,
  delimiter: '\t',
  quote: '"',
  escape: '"',
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true
});

console.log('Test 2 - Note field exists in output:', 'Note' in outputRecords2[0]);
console.log(`Test 2 - Records with Note field: ${outputRecords2.filter(r => 'Note' in r && r['Note']).length}/${outputRecords2.length}`);

// Test 3: Stringify with explicit Note column
console.log('\nTest 3: Stringify with explicit Note column');
const outputTsv3 = stringify(tsvRecords, {
  header: true,
  delimiter: '\t',
  quote: '"',
  quoted: false,
  quoted_empty: false,
  quoted_string: false,
  columns: columns.map(col => col), // Create a new array to ensure it's not modified
  cast: {
    string: (value, context) => {
      // Special handling for Note field
      if (context.column === 'Note') {
        console.log(`Processing Note for record ${context.index}`);
        return value || '';
      }
      // Only quote the TargetFullVerse field
      if (context.column === 'TargetFullVerse') {
        return value;
      }
      // For other fields, return the value without quotes
      return value || '';
    }
  }
});

// Write to debug output file
const outputFile3 = 'debug-stringify-output.tsv';
fs.writeFileSync(outputFile3, outputTsv3, 'utf8');
console.log(`Test 3 output written to: ${outputFile3}`);

// Check if Note field is in the output
const outputRecords3 = parse(outputTsv3, {
  columns: true,
  delimiter: '\t',
  quote: '"',
  escape: '"',
  skip_empty_lines: true,
  relax_quotes: true,
  relax_column_count: true
});

console.log('Test 3 - Note field exists in output:', 'Note' in outputRecords3[0]);
console.log(`Test 3 - Records with Note field: ${outputRecords3.filter(r => 'Note' in r && r['Note']).length}/${outputRecords3.length}`);

// Test 4: Manually construct TSV with Note field
console.log('\nTest 4: Manually construct TSV with Note field');
let manualTsv = columns.join('\t') + '\n';
for (let i = 0; i < Math.min(5, tsvRecords.length); i++) {
  const record = tsvRecords[i];
  const row = columns.map(col => {
    if (col === 'Note') {
      return record[col] || '';
    }
    return record[col] || '';
  }).join('\t');
  manualTsv += row + '\n';
}

// Write manual TSV to file
const manualFile = 'debug-manual-output.tsv';
fs.writeFileSync(manualFile, manualTsv, 'utf8');
console.log(`Test 4 output written to: ${manualFile}`);

// Check the first few characters of the output files
console.log('\nComparing outputs:');
console.log('Test 3 first 100 chars:', outputTsv3.substring(0, 100));
console.log('Test 4 first 100 chars:', manualTsv.substring(0, 100)); 