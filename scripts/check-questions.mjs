// Checks the format of src/questions.txt. It cannot check whether answers are right.
import { readFileSync } from 'node:fs';

const BOOKS = `Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalm|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation`;
const REF = new RegExp(`^(${BOOKS}) \\d+:\\d+(-\\d+)?$|^(Obadiah|Philemon|2 John|3 John|Jude) \\d+(-\\d+)?$`);
const errors = [], seen = new Map(), counts = [];

readFileSync(new URL('../src/questions.txt', import.meta.url), 'utf8').split('\n').forEach((raw, i) => {
  const line = raw.trim(), at = `Line ${i + 1}: `;
  if (!line) return;
  if (line.startsWith('#')) return counts.push([line.slice(1).trim(), 0]);
  if (!counts.length) return errors.push(at + 'question appears before the first # heading');
  counts.at(-1)[1]++;
  const p = line.split('|').map(s => s.trim());
  if (p.length !== 6) return errors.push(at + `needs 6 parts separated by |, found ${p.length}`);
  if (p.some(s => !s)) errors.push(at + 'has an empty part');
  if (new Set(p.slice(1, 5).map(s => s.toLowerCase())).size !== 4) errors.push(at + 'has a repeated answer');
  if (!REF.test(p[5])) errors.push(at + `reference "${p[5]}" is not one verse or range, such as John 3:16-17`);
  const key = p[0].toLowerCase();
  if (seen.has(key)) errors.push(at + `repeats the question on line ${seen.get(key)}`);
  seen.set(key, i + 1);
});
if (counts.length !== 6) errors.push(`Expected 6 categories, found ${counts.length}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Questions OK: ${counts.map(([n, c]) => `${n} ${c}`).join(', ')}`);
