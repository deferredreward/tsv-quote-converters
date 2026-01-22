import { addGLQuoteCols } from './src/core/addGLQuoteCols.js';
import fs from 'fs';

// Your sample data as a TSV string with headers
const tsvData = `Reference\tQuote\tOccurrence
1:14\tרֹאֵי֙ פְּנֵ֣י הַ⁠מֶּ֔לֶךְ\t1
1:14\tהַ⁠יֹּשְׁבִ֥ים רִאשֹׁנָ֖ה בַּ⁠מַּלְכֽוּת\t1
1:15\tכְּ⁠דָת֙ מַֽה־לַּ⁠עֲשׂ֔וֹת בַּ⁠מַּלְכָּ֖ה וַשְׁתִּ֑י עַ֣ל ׀ אֲשֶׁ֣ר לֹֽא־עָשְׂתָ֗ה אֶֽת־מַאֲמַר֙ הַ⁠מֶּ֣לֶךְ אֲחַשְׁוֵר֔וֹשׁ בְּ⁠יַ֖ד הַ⁠סָּרִיסִֽים\t1`;

// Run the function
async function main() {
  try {
    const result = await addGLQuoteCols({
      bibleLinks: ['unfoldingWord/en_ult'], // Removed /master as it's now the default
      bookCode: 'est',
      tsvContent: tsvData,
      trySeparatorsAndOccurrences: false,
      quiet: false // Set to false to see more debug info
    });

    // Output the result
    console.log('Processed TSV:\n', result.output);

    // Save to a file
    fs.writeFileSync('output.tsv', result.output, 'utf8');
    console.log('Saved to output.tsv');

    if (result.errors.length > 0) {
      console.log('Errors encountered:', result.errors);
    }
  } catch (error) {
    console.error('Error processing TSV:', error);
    // Print more detailed error info
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
  }
}

main();
 