import fs from 'fs';
import katex from 'katex';

/**
 * Stdin JSON: Array<{ id: string, expr: string, displayMode?: boolean }>
 * Stdout JSON: { checked: number, errors: Array<{ id: string, expr: string, message: string }> }
 */
const input = fs.readFileSync(0, 'utf8').trim();
const items = input ? JSON.parse(input) : [];
const errors = [];

for (const item of items) {
  try {
    katex.renderToString(item.expr, {
      displayMode: Boolean(item.displayMode),
      throwOnError: true,
      strict: 'warn'
    });
  } catch (err) {
    errors.push({
      id: item.id,
      expr: item.expr,
      message: err?.message || String(err)
    });
  }
}

process.stdout.write(JSON.stringify({ checked: items.length, errors }));
