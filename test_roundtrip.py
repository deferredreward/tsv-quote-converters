#!/usr/bin/env python3
import subprocess
import json
import os

def call_node_converter(command, bible_link, book_code, tsv_content):
    """Call the Node.js CLI wrapper"""
    result = subprocess.run(
        ['node', 'cli.js', command, bible_link, book_code, tsv_content],
        capture_output=True,
        text=True,
        cwd=os.path.dirname(os.path.abspath(__file__))
    )

    if result.returncode != 0:
        print(f"Error: {result.stderr}")
        return None

    return json.loads(result.stdout)

def test_roundtrip():
    # Input TSV with English quote
    input_tsv = """Reference\tID\tTags\tQuote\tOccurrence\tNote
1:3\tkrcb\trc://*/ta/man/translate/figs-metonymy\trun & face\t1\tThis is the note"""

    print("=== INPUT (English) ===")
    print(input_tsv)
    print()

    # Step 1: Convert English (GL) to Hebrew (OL)
    print("=== STEP 1: Converting English to Hebrew ===")
    result1 = call_node_converter(
        'gl2ol',
        'unfoldingWord/en_ult/master',
        'JON',
        input_tsv
    )

    if result1 is None:
        print("Failed at step 1")
        return

    print("Hebrew Output:")
    print(result1['output'])
    if result1.get('errors'):
        print("Errors:", result1['errors'])
    print()

    # Save step 1 output
    with open('test_step1_hebrew.tsv', 'w') as f:
        f.write(result1['output'])

    # Step 2: Add GL quote columns (converts Hebrew back to English)
    print("=== STEP 2: Converting Hebrew back to English (adds GLQuote columns) ===")
    result2 = call_node_converter(
        'addgl',
        'unfoldingWord/en_ult/master',
        'JON',
        result1['output']
    )

    if result2 is None:
        print("Failed at step 2")
        return

    print("Final Output (with GLQuote columns):")
    print(result2['output'])
    if result2.get('errors'):
        print("Errors:", result2['errors'])
    print()

    # Save step 2 output
    with open('test_step2_roundtrip.tsv', 'w') as f:
        f.write(result2['output'])

    print("=== Files saved ===")
    print("Step 1 (Hebrew): test_step1_hebrew.tsv")
    print("Step 2 (Round trip with GLQuote cols): test_step2_roundtrip.tsv")

if __name__ == '__main__':
    test_roundtrip()
