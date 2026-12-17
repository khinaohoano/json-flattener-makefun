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

// Sparse row emission: cost per row scales with the row's own cell count,
// not the total column count. COMMAS[g] is a run of g commas for gaps.
const COMMAS = new Array(nCols + 1);
COMMAS[0] = '';
for (let i = 1; i <= nCols; i++) COMMAS[i] = COMMAS[i - 1] + ',';
const emptyLine = nCols > 0 ? COMMAS[nCols - 1] + '\n' : '\n';
const line = new Array(nCols);
let maxCells = 0;
for (let r = 0; r < rowCells.length; r++) {
  const m = rowCells[r].length >> 1;
  if (m > maxCells) maxCells = m;
}
const posBuf = new Int32Array(maxCells);
let chunk = '';
for (let r = 0; r < rowCells.length; r++) {
  const cells = rowCells[r];
  const m = cells.length >> 1;
  if (m === 0) { chunk += emptyLine; continue; }
  for (let i = 0; i < m; i++) {
    const p = pos[cells[2 * i]];
    posBuf[i] = p;
    line[p] = cells[2 * i + 1];
  }
  const ps = posBuf.subarray(0, m);
  ps.sort(); // numeric sort on typed array
  let prev = 0;
  let s = '';
  for (let i = 0; i < m; i++) {
    const p = ps[i];
    s += COMMAS[p - prev] + line[p];
    prev = p;
  }
  chunk += s + COMMAS[nCols - 1 - prev] + '\n';
  if (chunk.length > 1 << 20) { parts.push(chunk); chunk = ''; }
}
parts.push(chunk);

writeFileSync(outPath, parts.join(''));
