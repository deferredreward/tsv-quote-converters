#!/usr/bin/env node
import { addGLQuoteCols } from './src/core/addGLQuoteCols.js';
import { convertGLQuotes2OLQuotes } from './src/core/convertGLQuotes2OLQuotes.js';
import fs from 'fs';

function printUsage() {
  console.log(`
Usage: 
  node cli.mjs <command> --input <input-file> [options]

Commands:
  gl2ol    Convert GL (Gateway Language) quotes to OL (Original Language) quotes
  ol2gl    Convert OL quotes to GL quotes

Options:
  --input, -i       Input TSV file (required)
  --output, -o      Output TSV file (default: output.tsv)
  --book, -b        Book code (e.g., 'est' for Esther) (required)
  --bible, -l       Bible link (default: unfoldingWord/en_ult)
  --try-sep, -t     Try different separators (default: false)
  --quiet, -q       Suppress console output (default: false)
  --help, -h        Show this help message

Examples:
  node cli.mjs gl2ol -i input.tsv -b est
  node cli.mjs ol2gl -i input.tsv -b est -l unfoldingWord/en_ult
`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    command: null,
    input: null,
    output: 'output.tsv',
    book: null,
    bible: 'unfoldingWord/en_ult',
    trySeparators: false,
    quiet: false
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case 'gl2ol':
      case 'ol2gl':
        options.command = args[i];
        break;
      case '--input':
      case '-i':
        options.input = args[++i];
        break;
      case '--output':
      case '-o':
        options.output = args[++i];
        break;
      case '--book':
      case '-b':
        options.book = args[++i];
        break;
      case '--bible':
      case '-l':
        options.bible = args[++i];
        break;
      case '--try-sep':
      case '-t':
        options.trySeparators = true;
        break;
      case '--quiet':
      case '-q':
        options.quiet = true;
        break;
      case '--help':
      case '-h':
        printUsage();
        process.exit(0);
        break;
    }
  }

  // Validate required options
  if (!options.command || !options.input || !options.book) {
    console.error('Error: command, input file, and book code are required');
    printUsage();
    process.exit(1);
  }

  return options;
}

async function main() {
  const options = parseArgs();
  
  try {
    // Read input file
    const tsvContent = fs.readFileSync(options.input, 'utf8');
    
    let result;
    if (options.command === 'gl2ol') {
      result = await convertGLQuotes2OLQuotes({
        bibleLink: options.bible,
        bookCode: options.book,
        tsvContent,
        trySeparatorsAndOccurrences: options.trySeparators,
        quiet: options.quiet
      });
    } else { // ol2gl
      result = await addGLQuoteCols({
        bibleLinks: [options.bible],
        bookCode: options.book,
        tsvContent,
        trySeparatorsAndOccurrences: options.trySeparators,
        quiet: options.quiet
      });
    }

    // Write output
    fs.writeFileSync(options.output, result.output, 'utf8');
    if (!options.quiet) {
      console.log(`Processed TSV saved to ${options.output}`);
    }

    // Report any errors
    if (result.errors.length > 0) {
      console.error('Errors encountered:', result.errors);
      process.exit(1);
    }
  } catch (error) {
    console.error('Error processing TSV:', error);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
    process.exit(1);
  }
}

main(); 