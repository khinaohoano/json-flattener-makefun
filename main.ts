// Fastest Nested JSON Flattener to Dotted CSV — make.fun bounty entry.
// Plain JavaScript (valid as main.ts under Node 22 type stripping).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = null;
for (const f of readdirSync(inDir)) {
  if (f.endsWith('.in')) { inName = f; break; }
}
if (inName === null) throw new Error('no .in file in ' + inDir);
const outPath = join(outDir, inName.slice(0, -3) + '.out');

const rows = JSON.parse(readFileSync(join(inDir, inName), 'utf8'));

const NEEDS_QUOTE = /[",\n\r]/;
const QUOTE_ALL = /"/g;
function csvField(s) {
  if (NEEDS_QUOTE.test(s)) return '"' + s.replace(QUOTE_ALL, '""') + '"';
  return s;
}

// Column name -> index of first registration (later remapped to sorted index).
const colIndex = new Map();
const colNames = [];
// Per row: flat arrays of [colId, cellText, colId, cellText, ...]
const rowCells = new Array(rows.length);

// Explicit stack for the walk: parallel arrays of objects and prefixes.
const stackObj = [];
const stackPre = [];

function cellOf(v) {
  switch (typeof v) {
    case 'string': return csvField(v);
    case 'number': return JSON.stringify(v);
    case 'boolean': return v ? 'true' : 'false';
    default:
      if (v === null) return '';
      return csvField(JSON.stringify(v)); // array
  }
}

for (let r = 0; r < rows.length; r++) {
  const cells = [];
  let sp = 0;
  stackObj[sp] = rows[r];
  stackPre[sp] = '';
  sp++;
  while (sp > 0) {
    sp--;
    const obj = stackObj[sp];
    const pre = stackPre[sp];
    stackObj[sp] = undefined;
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = obj[k];
      const name = pre + k;
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
        stackObj[sp] = v;
        stackPre[sp] = name + '.';
        sp++;
        continue;
      }
      let id = colIndex.get(name);
      if (id === undefined) {
        id = colNames.length;
        colNames.push(name);
        colIndex.set(name, id);
      }
      cells.push(id, cellOf(v));
    }
  }
  rowCells[r] = cells;
}

// Sort with plain default sort (UTF-16 code unit order).
const sorted = colNames.slice().sort();
const nCols = sorted.length;
const pos = new Int32Array(nCols);
for (let i = 0; i < nCols; i++) pos[colIndex.get(sorted[i])] = i;

const parts = [];
let header = '';
for (let i = 0; i < nCols; i++) {
  if (i) header += ',';
  header += csvField(sorted[i]);
}
parts.push(header + '\n');

const line = new Array(nCols);
const emptyLine = nCols > 0 ? ','.repeat(nCols - 1) + '\n' : '\n';
let chunk = '';
for (let r = 0; r < rowCells.length; r++) {
  const cells = rowCells[r];
  if (cells.length === 0) { chunk += emptyLine; continue; }
  line.fill('');
  for (let i = 0; i < cells.length; i += 2) line[pos[cells[i]]] = cells[i + 1];
  chunk += line.join(',') + '\n';
  if (chunk.length > 1 << 20) { parts.push(chunk); chunk = ''; }
}
parts.push(chunk);

writeFileSync(outPath, parts.join(''));
