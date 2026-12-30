// Note: byte-level line reversal — lines are split on LF bytes (0x0A)
// only, so CR, BOM and NUL bytes are preserved untouched. Handles
// trailing-newline, no-trailing-newline, and empty input correctly.
// Reverse the lines of a file, byte for byte.
//
// Usage (brief mode):  node main.ts <input-file>   -> writes result to stdout
// Usage (grader mode): node main.ts                -> reads /input/<id>.in,
//                                                    writes /output/<id>.out
//
// A line ends at U+000A (byte 0x0A) only. A carriage return belongs to its
// line and is preserved. A trailing newline ends the last line; no extra
// empty line follows it. A last line without a newline is still a line and
// gets a newline in the output. An empty input produces an empty output
// (the output file is still written). Every byte is preserved exactly,
// including U+FEFF (BOM) and NUL. The output is the input's lines in
// reverse order, each followed by a single LF.
//
// Implementation: read the whole file as a Buffer, scan backwards for
// 0x0A boundaries, and copy the lines in reverse order into one output
// Buffer, which is written once with a synchronous call. No per-line
// writes, no unshift/splice (no O(n^2) behaviour), no text decoding
// (so no multi-byte character can be split and no BOM can be dropped).

const fs = require('node:fs');
const path = require('node:path');

function reverseLines(data) {
  // Returns the reversed-lines output as a Buffer.
  // Empty input -> empty output.
  if (data.length === 0) return Buffer.alloc(0);
  const endsLF = data[data.length - 1] === 0x0a;
  // bodyEnd is the end of the last line's content: the trailing LF, if any,
  // is a terminator, not part of a line and not a separator for an extra line.
  const bodyEnd = endsLF ? data.length - 1 : data.length;
  // Output length: every line plus one LF each = body bytes + 1.
  const out = Buffer.allocUnsafe(bodyEnd + 1);
  let pos = 0;
  let lineEnd = bodyEnd;
  for (let i = bodyEnd - 1; i >= -1; i--) {
    if (i === -1 || data[i] === 0x0a) {
      const lineStart = i + 1;
      if (lineEnd > lineStart) {
        data.copy(out, pos, lineStart, lineEnd);
        pos += lineEnd - lineStart;
      }
      out[pos] = 0x0a;
      pos += 1;
      lineEnd = i;
    }
  }
  return out;
}

function main() {
  let inputPath;
  let outputPath = null; // null means write to stdout
  if (process.argv.length > 2) {
    inputPath = process.argv[2];
  } else {
    const inputDir = '/input';
    const names = fs.readdirSync(inputDir);
    const inName = names.find((n) => n.endsWith('.in'));
    if (!inName) throw new Error('no .in file in /input');
    inputPath = path.join(inputDir, inName);
    const id = inName.slice(0, -3);
    fs.mkdirSync('/output', { recursive: true });
    outputPath = path.join('/output', id + '.out');
  }
  const data = fs.readFileSync(inputPath);
  const out = reverseLines(data);
  if (outputPath === null) {
    if (out.length > 0) fs.writeSync(1, out);
  } else {
    fs.writeFileSync(outputPath, out);
  }
}

main();
