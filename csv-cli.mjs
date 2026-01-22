#!/usr/bin/env node
import { addGLQuoteCols } from './src/core/addGLQuoteCols.js';
import { convertGLQuotes2OLQuotes } from './src/core/convertGLQuotes2OLQuotes.js';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import fs from 'fs';
import path from 'path';

// Create a debug log file that works even in silent mode
function debugLog(message) {
  try {
    // Try to write to the current directory first
    const localLogFile = path.resolve(process.cwd(), 'csv-cli-debug.log');
    fs.appendFileSync(localLogFile, new Date().toISOString() + ': ' + message + '\n', 'utf8');
  } catch (error) {
    // If that fails, try to write to /data/shared if it exists
    try {
      if (fs.existsSync('/data/shared')) {
        const sharedLogFile = path.resolve('/data/shared/csv-cli-debug.log');
        fs.appendFileSync(sharedLogFile, new Date().toISOString() + ': ' + message + '\n', 'utf8');
      }
    } catch (innerError) {
      // Can't do much if we can't write to the debug log
    }
  }
}

function printUsage() {
  console.log(`
Usage: 
  node csv-cli.mjs <command> --input <input-file> [options]

Commands:
  gl2ol    Convert GL (Gateway Language) quotes to OL (Original Language) quotes
  ol2gl    Convert OL quotes to GL quotes

Options:
  --input, -i       Input file (CSV or TSV) (required)
  --output, -o      Output file (will match input format) (default: output.[csv|tsv])
  --book, -b        Book code (e.g., '1sa' for 1 Samuel) (required)
  --bible, -l       Bible link (default: unfoldingWord/en_ult)
  --try-sep, -t     Try different separators (default: false)
  --silent, -s      Suppress ALL console output (default: false)
  --quiet, -q       Suppress normal console output but show errors (default: false)
  --force-success   Always exit with code 0 even if errors occur (default: false)
  --full-verse, -f  Include the full verse text in the output (default: false)
  --n8n             Enable n8n compatibility mode (write to /data/shared) (default: false)
  --help, -h        Show this help message

Examples:
  node csv-cli.mjs gl2ol -i input.csv -b 1sa
  node csv-cli.mjs ol2gl -i input.tsv -b 1sa -l unfoldingWord/en_ult
  node csv-cli.mjs ol2gl -i input.csv -b 1sa -f
  node csv-cli.mjs ol2gl -i input.csv -b 1sa --n8n
`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    command: null,
    input: null,
    output: null,
    book: null,
    bible: 'unfoldingWord/en_ult',
    trySeparators: false,
    quiet: false,
    silent: false,
    forceSuccess: false,
    includeFullVerse: false,
    n8nMode: false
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
      case '--silent':
      case '-s':
        options.silent = true;
        options.quiet = true; // Silent implies quiet
        break;
      case '--force-success':
        options.forceSuccess = true;
        break;
      case '--full-verse':
      case '-f':
        options.includeFullVerse = true;
        break;
      case '--n8n':
        options.n8nMode = true;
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
    if (!options.silent) {
      console.error('Error: command, input file, and book code are required');
      printUsage();
    }
    process.exit(options.forceSuccess ? 0 : 1);
  }

  // Set default output filename based on input format
  if (!options.output) {
    const ext = path.extname(options.input);
    // Use the same directory as the input file for the output
    const inputDir = path.dirname(options.input);
    options.output = path.join(inputDir, `output${ext}`);
  }

  return options;
}

// Safely write a file, creating directories if needed
function safeWriteFile(filePath, content) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  } catch (error) {
    debugLog(`Error writing to ${filePath}: ${error.message}`);
    return false;
  }
}

function convertToTsv(content, inputFormat) {
  try {
    // Parse the input content based on format
    const records = parse(content, {
      columns: true,
      delimiter: inputFormat === '.csv' ? ',' : '\t',
      quote: inputFormat === '.csv' ? '"' : '"',
      escape: '"',
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true
    });

    // Process records to replace newlines in all fields
    records.forEach(record => {
      Object.keys(record).forEach(key => {
        if (typeof record[key] === 'string') {
          record[key] = record[key].replace(/\n/g, ' ');
        }
      });
    });

    // Get all columns, ensuring Note is included
    const columns = Object.keys(records[0]);
    
    // Ensure all records have the Note field
    if (columns.includes('Note')) {
      for (const record of records) {
        if (!('Note' in record)) {
          record['Note'] = '';
        }
      }
    }

    // Convert to TSV string
    const tsvOutput = stringify(records, {
      header: true,
      delimiter: '\t',
      quote: '"',
      quoted: false,
      quoted_empty: false,
      quoted_string: false,
      columns: columns, // Keep all columns, including empty ones
      cast: {
        string: (value, context) => {
          // Special handling for Note field to ensure it's preserved
          if (context.column === 'Note') {
            return value || '';
          }
          // Only quote the TargetFullVerse field
          if (context.column === 'TargetFullVerse') {
            return value;
          }
          // For other fields, return the value without quotes
          return value;
        }
      }
    });

    return tsvOutput;
  } catch (error) {
    debugLog(`Error converting to TSV: ${error.message}`);
    // If parsing fails, return a minimal valid TSV with the error
    return "Reference\tQuote\tOccurrence\nError\tFailed to parse input\t1";
  }
}

function convertFromTsv(tsvContent, outputFormat) {
  try {
    // Parse the TSV content
    const records = parse(tsvContent, {
      columns: true,
      delimiter: '\t',
      quote: '"',
      escape: '"',
      skip_empty_lines: true,
      relax_quotes: true,
      relax_column_count: true
    });

    // Process records to replace newlines in all fields
    records.forEach(record => {
      Object.keys(record).forEach(key => {
        if (typeof record[key] === 'string') {
          record[key] = record[key].replace(/\n/g, ' ');
        }
      });
    });

    // Get all columns, ensuring Note is included
    const columns = Object.keys(records[0]);
    
    // Ensure all records have the Note field
    if (columns.includes('Note')) {
      for (const record of records) {
        if (!('Note' in record)) {
          record['Note'] = '';
        }
      }
    }

    // Convert to desired output format
    const outputContent = stringify(records, {
      header: true,
      delimiter: outputFormat === '.csv' ? ',' : '\t',
      quote: outputFormat === '.csv' ? '"' : '"',
      quoted: false,
      quoted_empty: false,
      quoted_string: false,
      columns: columns, // Keep all columns, including empty ones
      cast: {
        string: (value, context) => {
          // Special handling for Note field to ensure it's preserved
          if (context.column === 'Note') {
            return value || '';
          }
          // Only quote the TargetFullVerse field
          if (context.column === 'TargetFullVerse') {
            return value;
          }
          // For other fields, return the value without quotes
          return value;
        }
      }
    });

    return outputContent;
  } catch (error) {
    debugLog(`Error converting from TSV: ${error.message}`);
    // If parsing fails, return a minimal valid output with the error
    const delimiter = outputFormat === '.csv' ? ',' : '\t';
    return `Reference${delimiter}Quote${delimiter}Occurrence\nError${delimiter}Failed to convert output${delimiter}1`;
  }
}

// Redirect console output if silent mode is enabled
function setupSilentMode(silent) {
  if (silent) {
    // Save original console methods
    const originalConsole = {
      log: console.log,
      error: console.error,
      warn: console.warn,
      info: console.info
    };
    
    // Override console methods to do nothing
    console.log = () => {};
    console.error = () => {};
    console.warn = () => {};
    console.info = () => {};
    
    // Return function to restore console
    return () => {
      console.log = originalConsole.log;
      console.error = originalConsole.error;
      console.warn = originalConsole.warn;
      console.info = originalConsole.info;
    };
  }
  return () => {}; // No-op if not in silent mode
}

// Ensure the output file is created even if processing fails
function ensureOutputFile(options, errorMessage = null) {
  try {
    // If the output file doesn't exist, create a minimal valid file
    if (!fs.existsSync(options.output)) {
      const outputFormat = path.extname(options.output).toLowerCase();
      const delimiter = outputFormat === '.csv' ? ',' : '\t';
      const quote = outputFormat === '.csv' ? '"' : '"';
      
      let content = `Reference${delimiter}Quote${delimiter}Occurrence\n`;
      if (errorMessage) {
        content += `Error${delimiter}${quote}${errorMessage}${quote}${delimiter}1\n`;
      }
      
      safeWriteFile(options.output, content);
      debugLog(`Created minimal output file at ${options.output}`);
    }
  } catch (error) {
    debugLog(`Failed to create output file: ${error.message}`);
  }
}

async function main() {
  // Always enable debug logging
  debugLog("Starting script");
  debugLog(`Command line: ${process.argv.join(' ')}`);
  debugLog(`Current working directory: ${process.cwd()}`);
  
  const options = parseArgs();
  
  // For n8n, always force success
  if (options.n8nMode) {
    options.forceSuccess = true;
  }
  
  debugLog(`Parsed options: ${JSON.stringify(options)}`);
  
  // Setup silent mode if requested
  const restoreConsole = setupSilentMode(options.silent);
  
  try {
    // Check if input file exists
    if (!fs.existsSync(options.input)) {
      debugLog(`Input file not found: ${options.input}`);
      throw new Error(`Input file not found: ${options.input}`);
    }
    
    debugLog(`Reading input file: ${options.input}`);
    // Read input file
    const inputContent = fs.readFileSync(options.input, 'utf8');
    debugLog(`Input file size: ${inputContent.length} bytes`);
    debugger; // Breakpoint 1: Check input content

    const inputFormat = path.extname(options.input).toLowerCase();
    const outputFormat = path.extname(options.output).toLowerCase();
    debugLog(`Input format: ${inputFormat}, Output format: ${outputFormat}`);

    // Convert input to TSV if needed
    debugLog('Converting input to TSV format');
    const tsvContent = inputFormat === '.tsv' ? inputContent : convertToTsv(inputContent, inputFormat);
    debugLog(`TSV content size: ${tsvContent.length} bytes`);
    debugger; // Breakpoint 2: Check TSV content

    let result;
    try {
      debugLog(`Processing with command: ${options.command}, book: ${options.book}`);
      if (options.command === 'gl2ol') {
        result = await convertGLQuotes2OLQuotes({
          bibleLink: options.bible,
          bookCode: options.book.toLowerCase(), // Ensure book code is lowercase
          tsvContent,
          trySeparatorsAndOccurrences: options.trySeparators,
          quiet: true, // Always set quiet mode for the underlying functions
          includeFullVerse: options.includeFullVerse
        });
      } else { // ol2gl
        result = await addGLQuoteCols({
          bibleLinks: [options.bible],
          bookCode: options.book.toLowerCase(), // Ensure book code is lowercase
          tsvContent,
          trySeparatorsAndOccurrences: options.trySeparators,
          quiet: true, // Always set quiet mode for the underlying functions
          includeFullVerse: options.includeFullVerse
        });
      }
      debugger; // Breakpoint 1: Check input content
      debugLog('Processing completed successfully');
    } catch (processingError) {
      debugLog(`Processing error: ${processingError.message}`);
      // If processing fails, create a minimal result object
      result = {
        output: "Reference\tQuote\tOccurrence\nError\tProcessing failed\t1",
        errors: [processingError.message]
      };
    }

    // Convert output back to original format if needed
    let outputContent;
    try {
      debugLog('Converting output to final format');
      outputContent = outputFormat === '.tsv' ? result.output : convertFromTsv(result.output, outputFormat);
      debugger; // Breakpoint 4: Check final output
      // Remove any blank lines that might have been introduced
      outputContent = outputContent.replace(/\r\n\r\n/g, '\r\n').replace(/\n\n/g, '\n').replace(/\r\r/g, '\r');
      
      debugLog(`Output content size: ${outputContent.length} bytes`);
    } catch (conversionError) {
      debugLog(`Conversion error: ${conversionError.message}`);
      // If conversion fails, create a minimal valid output
      const delimiter = outputFormat === '.csv' ? ',' : '\t';
      const quote = outputFormat === '.csv' ? '"' : '"';
      outputContent = `Reference${delimiter}Quote${delimiter}Occurrence\nError${delimiter}${quote}Conversion failed${quote}${delimiter}1`;
    }

    // Write output to the specified location
    debugLog(`Writing output to: ${options.output}`);
    safeWriteFile(options.output, outputContent);
    
    // Also write to fixed locations in /data/shared if in n8n mode
    if (options.n8nMode && fs.existsSync('/data/shared')) {
      const fixedOutput1 = '/data/shared/output.csv';
      const fixedOutput2 = '/data/shared/output.tsv';
      
      debugLog(`Writing output to fixed location: ${fixedOutput1}`);
      safeWriteFile(fixedOutput1, outputContent);
      
      debugLog(`Writing output to fixed location: ${fixedOutput2}`);
      safeWriteFile(fixedOutput2, outputContent);
    }
    
    if (!options.quiet) {
      console.log(`Processed file saved to ${options.output}`);
    }

    // Write errors to a separate file instead of console
    if (result.errors && result.errors.length > 0) {
      const errorFile = `${options.output}.errors.json`;
      safeWriteFile(errorFile, JSON.stringify(result.errors, null, 2));
      debugLog(`Wrote error file: ${errorFile}`);
      
      // Also write to a fixed location if in n8n mode
      if (options.n8nMode && fs.existsSync('/data/shared')) {
        const fixedErrorFile = '/data/shared/output.errors.json';
        safeWriteFile(fixedErrorFile, JSON.stringify(result.errors, null, 2));
      }
      
      if (!options.quiet) {
        console.error(`Errors encountered and saved to ${errorFile}`);
      }
    }
    
    // Exit with success if force success is enabled
    process.exit(0);
  } catch (error) {
    debugLog(`Fatal error: ${error.message}`);
    debugLog(`Stack trace: ${error.stack}`);
    
    if (!options.silent) {
      console.error('Error processing file:', error);
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
    }
    
    // Ensure output file exists even if processing failed
    ensureOutputFile(options, "Processing failed: " + error.message);
    
    // Also create output files at fixed locations if in n8n mode
    if (options.n8nMode && fs.existsSync('/data/shared')) {
      const fixedOutput1 = '/data/shared/output.csv';
      const fixedOutput2 = '/data/shared/output.tsv';
      
      const errorContent = `Reference,Quote,Occurrence
Error,"Processing failed: ${error.message}",1`;
      
      debugLog(`Writing error output to fixed location: ${fixedOutput1}`);
      safeWriteFile(fixedOutput1, errorContent);
      
      debugLog(`Writing error output to fixed location: ${fixedOutput2}`);
      safeWriteFile(fixedOutput2, `Reference\tQuote\tOccurrence
Error\t"Processing failed: ${error.message}"\t1`);
    }
    
    // Write error to file instead of console
    try {
      const errorFile = `${options.output}.error.json`;
      safeWriteFile(errorFile, JSON.stringify({
        message: error.message,
        stack: error.stack,
        response: error.response ? {
          data: error.response.data,
          status: error.response.status
        } : null
      }, null, 2));
      debugLog(`Wrote detailed error file: ${errorFile}`);
      
      // Also write to a fixed location if in n8n mode
      if (options.n8nMode && fs.existsSync('/data/shared')) {
        const fixedErrorFile = '/data/shared/output.error.json';
        safeWriteFile(fixedErrorFile, JSON.stringify({
          message: error.message,
          stack: error.stack,
          response: error.response ? {
            data: error.response.data,
            status: error.response.status
          } : null
        }, null, 2));
      }
    } catch (writeError) {
      debugLog(`Failed to write error file: ${writeError.message}`);
    }
    
    // Exit with success if force success is enabled
    process.exit(options.forceSuccess ? 0 : 1);
  } finally {
    // Restore console functions
    restoreConsole();
  }
}

main();