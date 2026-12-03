/* Double quote pattern to unescape quotes in CSV rows */
const DOUBLE_QUOTE_PATTERN: RegExp = /""/g;

/* Download remote text file and produce line-oriented iterator.
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/read}
 */
export async function* genLineIteratorFromRemoteFile(
    url: string,
    encoding: string = "utf-8"
): AsyncGenerator<string, any, any> {
    const response = await fetch(url);
    if (!response.body) {
        throw new Error("Failed to download file, response body is empty");
    }

    const reader = response.body.getReader();
    const textDecoder = new TextDecoder(encoding);
    let { value: chunk, done: streamIsEmpty } = await reader.read();
    chunk = chunk ? textDecoder.decode(chunk, { stream: true }) : "";

    const newlinePattern = /\r\n|\n|\r/gm;
    let startIdx = 0;
    while (!streamIsEmpty) {
        const hasNewline = newlinePattern.exec(chunk);
        // If no newline characters in chunk, read the next chunk and append to remainder
        if (!hasNewline) {
            let remainder = chunk.slice(startIdx);
            ({ value: chunk, done: streamIsEmpty } = await reader.read());
            chunk = remainder + (chunk ? textDecoder.decode(chunk, { stream: true }) : "");
            startIdx = newlinePattern.lastIndex = 0;
            continue;
        }

        yield chunk.substring(startIdx, hasNewline.index);
        startIdx = newlinePattern.lastIndex;
    }

    // Flush any state the decoder is still holding onto (e.g. a multi-byte
    // character split across the final chunk boundary) now that the stream has ended.
    chunk += textDecoder.decode();

    // Yield last line if it did not end with newline character
    if (startIdx < chunk.length) {
        yield chunk.slice(startIdx);
    }
}

export type RawCsvValue = string | null;

export type TransformCsvValue = RawCsvValue | string[];

export type RawCsvValueArray = Array<RawCsvValue>;

export type TransformCsvValueArray = Array<TransformCsvValue>;

export type TransformCsvRecordMap = { [k: string]: TransformCsvValue };

function parseRecordValuesFromCsvLine(
    line: string,
    delimiter: string,
    csvValueExtractorPattern: RegExp
): RawCsvValueArray {
    let record = [];

    let match = null;
    while ((match = csvValueExtractorPattern.exec(line.trim())) !== null) {
        // A zero-length match only occurs on an empty (or now-empty-after-trim) line,
        // where neither a real delimiter nor a value is present to match. `exec` does
        // not advance `lastIndex` on its own for a zero-length match, so without this
        // guard the same empty match is returned forever and this loop never
        // terminates. Advance past it manually and stop: an empty line has no columns.
        if (match[0].length === 0) {
            csvValueExtractorPattern.lastIndex += 1;
            break;
        }

        const matchDelimiter = match[1];
        // Skip if matched delimiter is not the right delimiter
        if (matchDelimiter.length && matchDelimiter !== delimiter) {
            continue;
        }

        const matchIdx = match.index;
        // If match index is 0 and match delimiter isn't empty (matches delimiter), first column is empty
        if (matchIdx === 0 && matchDelimiter === delimiter) {
            record.push(null);
        }

        // Add captured value to record
        let value;
        if (match[2] !== undefined) {
            value = match[2].replace(DOUBLE_QUOTE_PATTERN, '"');
        } else {
            value = match[3].length ? match[3] : null;
        }
        record.push(value);
    }
    // Always set lastIndex on RE to 0 for next line
    csvValueExtractorPattern.lastIndex = 0;

    return record;
}

export type ValueTransformFunc = (columnName: RawCsvValue, value: RawCsvValue) => TransformCsvValue;

function defaultValueTransformFunc(columnName: RawCsvValue, value: RawCsvValue): TransformCsvValue {
    return value;
}

function genRecordMapFromCsvLine(
    line: string,
    delimiter: string,
    columnNames: RawCsvValueArray,
    csvValueExtractorPattern: RegExp,
    transformValue: ValueTransformFunc = defaultValueTransformFunc
): TransformCsvRecordMap {
    const recordValues = parseRecordValuesFromCsvLine(line, delimiter, csvValueExtractorPattern);
    if (recordValues.length !== columnNames.length) {
        throw new Error(`Expected ${columnNames.length} columns but found ${recordValues.length}`);
    }

    return Object.fromEntries(
        columnNames.map((columnName, idx) => [columnName, transformValue(columnName, recordValues[idx])])
    );
}

interface RowFailure {
    line: number;
    message: string;
}

/* Maximum number of failed records to list in the error thrown by {@link convertRemoteCsvToJson}. */
const MAX_FAILURES_IN_ERROR = 5;

function countOccurrences(text: string, char: string): number {
    return text.split(char).length - 1;
}

/* Props for {@link convertRemoteCsvToJson}.
 */
export interface ConvertRemoteCsvToJsonProps {
    url: string;
    delimiter?: string;
    encoding?: string;
    quoteChar?: string;
    transformValue?: ValueTransformFunc;
}

/* Download remote CSV file and convert it to JSON in-memory.
 *
 * Supports non-quoted and quoted fields with custom delimiter and quote chars.
 * @see {@link https://www.bennadel.com/blog/1504-ask-ben-parsing-csv-strings-with-javascript-exec-regular-expression-command.htm}
 */
export async function convertRemoteCsvToJson(props: ConvertRemoteCsvToJsonProps): Promise<TransformCsvRecordMap[]> {
    // Set default values
    const {
        url,
        delimiter = ",",
        encoding = "utf-8",
        quoteChar = '"',
        transformValue = defaultValueTransformFunc,
    } = props;

    // Regular expressiont to parse individual fields from CSV record
    const csvValueExtractorPattern = new RegExp(
        // Delimiters
        `(\\${delimiter}|\\r?\\n|\\r|^)` +
            // Quoted columns
            '(?:"([^"]*(?:""[^"]*)*)"|' +
            // Standard fields
            `([^\"\\${delimiter}\\r\\n]*))`,
        "gi"
    );

    const csvLineGenerator = await genLineIteratorFromRemoteFile(url, encoding);

    // Parser header row and extract column names
    const header = (await csvLineGenerator.next()).value;
    if (!header) {
        throw new Error("CSV file is empty");
    }
    const columnNames = parseRecordValuesFromCsvLine(header, delimiter, csvValueExtractorPattern);
    console.debug("Parsed column names:", columnNames);

    const records = [];
    const failures: RowFailure[] = [];

    // A quoted field may contain embedded newlines, so one logical record can span
    // several physical lines. Accumulate lines until the quote count is balanced
    // (an escaped `""` contributes two quotes, so it never flips the state).
    let pendingLines: string[] = [];
    let pendingStartLine = 0;
    let insideQuotes = false;
    // The header occupies physical line 1
    let lineNumber = 1;
    for await (const line of csvLineGenerator) {
        lineNumber++;

        if (pendingLines.length === 0) {
            // Skip blank rows (common as a trailing artifact of Excel/Sheets exports)
            if (line.trim().length === 0) {
                continue;
            }
            pendingStartLine = lineNumber;
        }

        pendingLines.push(line);
        if (countOccurrences(line, quoteChar) % 2 === 1) {
            insideQuotes = !insideQuotes;
        }
        if (insideQuotes) {
            continue;
        }

        // Embedded newlines are normalized to "\n" regardless of the file's line endings
        const record = pendingLines.join("\n");
        pendingLines = [];
        try {
            records.push(
                genRecordMapFromCsvLine(record, delimiter, columnNames, csvValueExtractorPattern, transformValue)
            );
        } catch (err) {
            failures.push({ line: pendingStartLine, message: String(err) });
        }
    }

    if (insideQuotes) {
        throw new Error(
            `Unterminated quoted field: the record starting on line ${pendingStartLine} opens a quote that is never closed before end of file`
        );
    }

    if (failures.length > 0) {
        // Fail the run instead of silently publishing a restaurant list with missing rows
        const sample = failures
            .slice(0, MAX_FAILURES_IN_ERROR)
            .map((failure) => `line ${failure.line}: ${failure.message}`)
            .join("; ");
        const more =
            failures.length > MAX_FAILURES_IN_ERROR ? `; and ${failures.length - MAX_FAILURES_IN_ERROR} more` : "";
        throw new Error(`Failed to parse ${failures.length} CSV record(s) (${sample}${more})`);
    }

    return records;
}
