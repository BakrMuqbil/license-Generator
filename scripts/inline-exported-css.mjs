import fs from 'node:fs';
import path from 'node:path';

const outputDir = path.resolve('out');
let inlinedCount = 0;

function processDirectory(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      processDirectory(fullPath);
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.html')) {
      continue;
    }

    let html = fs.readFileSync(fullPath, 'utf8');

    html = html.replace(/<link\b[^>]*>/gi, (tag) => {
      if (!/\brel=["']stylesheet["']/i.test(tag)) {
        return tag;
      }

      const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];

      if (!href || /^https?:\/\//i.test(href)) {
        return tag;
      }

      const cleanHref = decodeURIComponent(href.split(/[?#]/)[0]);

      const cssPath = cleanHref.startsWith('/')
        ? path.resolve(outputDir, `.${cleanHref}`)
        : path.resolve(path.dirname(fullPath), cleanHref);

      if (!cssPath.startsWith(outputDir + path.sep)) {
        throw new Error(`Invalid CSS path: ${href}`);
      }

      if (!fs.existsSync(cssPath)) {
        throw new Error(`CSS file not found: ${cssPath}`);
      }

      const css = fs.readFileSync(cssPath, 'utf8')
        .replace(/<\/style/gi, '<\\/style');

      inlinedCount++;

      return `<style>${css}</style>`;
    });

    fs.writeFileSync(fullPath, html, 'utf8');
  }
}

if (!fs.existsSync(outputDir)) {
  throw new Error("Next.js export directory 'out' was not found.");
}

processDirectory(outputDir);

if (inlinedCount === 0) {
  throw new Error('No exported CSS stylesheets were found to inline.');
}

console.log(`Successfully inlined ${inlinedCount} CSS stylesheet(s).`);