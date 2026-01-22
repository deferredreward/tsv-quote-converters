#!/usr/bin/env node
import { parse } from 'csv-parse/sync';
import fs from 'fs';

// Get the input and output files from command line
const inputFile = process.argv[2] || 'tn_OBA.tsv';
const outputFile = process.argv[3] || 'output.tsv';

console.log(`Comparing Note fields between ${inputFile} and ${outputFile}`);

try {
  // Read and parse the input file
  const inputContent = fs.readFileSync(inputFile, 'utf8');
  console.log(`Read input file: ${inputFile} (${inputContent.length} bytes)`);
  
  const inputRecords = parse(inputContent, {
    columns: true,
    delimiter: '\t',
    quote: '"',
    escape: '"',
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true
  });
  console.log(`Parsed ${inputRecords.length} records from input file`);
  console.log(`Input columns: ${Object.keys(inputRecords[0]).join(', ')}`);

  // Read and parse the output file
  const outputContent = fs.readFileSync(outputFile, 'utf8');
  console.log(`Read output file: ${outputFile} (${outputContent.length} bytes)`);
  
  const outputRecords = parse(outputContent, {
    columns: true,
    delimiter: '\t',
    quote: '"',
    escape: '"',
    skip_empty_lines: true,
    relax_quotes: true,
    relax_column_count: true
  });
  console.log(`Parsed ${outputRecords.length} records from output file`);
  console.log(`Output columns: ${Object.keys(outputRecords[0]).join(', ')}`);

  // Check if Note field exists in both files
  console.log('Input file has Note field:', 'Note' in inputRecords[0]);
  console.log('Output file has Note field:', 'Note' in outputRecords[0]);

  // Count records with Note field in both files
  const inputRecordsWithNote = inputRecords.filter(record => 'Note' in record && record['Note']);
  const outputRecordsWithNote = outputRecords.filter(record => 'Note' in record && record['Note']);

  console.log(`Input records with Note field: ${inputRecordsWithNote.length}/${inputRecords.length}`);
  console.log(`Output records with Note field: ${outputRecordsWithNote.length}/${outputRecords.length}`);

  // Compare Note fields for each record
  let mismatches = 0;
  for (let i = 0; i < Math.min(inputRecords.length, outputRecords.length); i++) {
    const inputNote = inputRecords[i]['Note'] || '';
    const outputNote = outputRecords[i]['Note'] || '';
    
    if (inputNote !== outputNote) {
      mismatches++;
      if (mismatches <= 3) {
        console.log(`\nMismatch in record ${i}:`);
        console.log(`Input Note: ${inputNote.substring(0, 50)}${inputNote.length > 50 ? '...' : ''}`);
        console.log(`Output Note: ${outputNote.substring(0, 50)}${outputNote.length > 50 ? '...' : ''}`);
      }
    }
  }

  console.log(`\nTotal Note field mismatches: ${mismatches}/${Math.min(inputRecords.length, outputRecords.length)}`);

  if (mismatches === 0) {
    console.log('SUCCESS: All Note fields are preserved correctly!');
  } else {
    console.log('WARNING: Some Note fields are not preserved correctly.');
  }
} catch (error) {
  console.error('Error during verification:', error.message);
} 