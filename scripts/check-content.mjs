import fs from 'node:fs';
import path from 'node:path';
import { extractBaseline } from './extract-baseline.mjs';

const ROOT = process.cwd();
const htmlPath = path.join(ROOT, 'index.html');
const baselinePath = path.join(ROOT, 'docs', 'content-baseline.json');

const expected = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
const actual = extractBaseline(fs.readFileSync(htmlPath, 'utf8'));

const errors = [];

function compare(exp, act, keyPath) {
  if (JSON.stringify(exp) !== JSON.stringify(act)) {
    errors.push(`Mismatch at ${keyPath}:\n  expected: ${JSON.stringify(exp)}\n  actual:   ${JSON.stringify(act)}`);
  }
}

for (const key of Object.keys(expected)) {
  compare(expected[key], actual[key], key);
}

if (errors.length > 0) {
  console.error('Content parity check FAILED:\n' + errors.join('\n\n'));
  process.exit(1);
}

console.log('Content parity check PASSED: 100% match with docs/content-baseline.json');
console.log(`  Projects: ${actual.work.count} | Skill groups: ${actual.stack.groupCount} (${actual.stack.totalSkillChips} chips) | Certs: ${actual.stack.certificationsCount} | Highlights: ${actual.achievements.highlights.length}`);
