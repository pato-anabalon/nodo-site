// Generates the Christmas 2026 client emails from campaigns/christmas-2026/email-template.html.
//
//   npm run christmas:emails
//   npm run christmas:emails -- --base-url https://<preview>.vercel.app   (links to a preview, for testing)
//
// Writes one file per client plus general.html to campaigns/christmas-2026/emails/. It never sends anything.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { christmasGifPath, christmasRecipients, getChristmasCardHref } from '../../src/lib/christmas-2026.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const campaignDir = path.join(rootDir, 'campaigns/christmas-2026');
const outputDir = path.join(campaignDir, 'emails');

const subject = 'Merry Christmas & a Blessed 2027 | From the Nodo Team';
const preheader = 'The greatest gift was never under a tree. A Christmas message from the Nodo Team.';

function readBaseUrl() {
  const index = process.argv.indexOf('--base-url');
  const value = index > -1 ? process.argv[index + 1] : 'https://www.nodo.co.nz';

  return new URL(value).origin;
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function render(template, values) {
  const html = template.replace(/{{([A-Z_]+)}}/g, (match, key) => {
    if (!(key in values)) {
      throw new Error(`Missing value for ${match}`);
    }

    return escapeHtml(values[key]);
  });

  return html;
}

async function main() {
  const baseUrl = readBaseUrl();
  const template = await readFile(path.join(campaignDir, 'email-template.html'), 'utf8');
  const emails = [
    ...christmasRecipients.map((recipient) => ({
      file: `${recipient.slug}.html`,
      salutation: `To our friends at ${recipient.name},`,
      cardUrl: new URL(getChristmasCardHref(recipient.slug), baseUrl).toString()
    })),
    {
      file: 'general.html',
      salutation: 'To all our friends,',
      cardUrl: new URL(getChristmasCardHref(), baseUrl).toString()
    }
  ];

  await mkdir(outputDir, { recursive: true });

  for (const email of emails) {
    const html = render(template, {
      SUBJECT: subject,
      PREHEADER: preheader,
      SALUTATION: email.salutation,
      CARD_URL: email.cardUrl,
      GIF_URL: new URL(christmasGifPath, baseUrl).toString(),
      SITE_URL: `${baseUrl}/`
    });

    await writeFile(path.join(outputDir, email.file), html);
    console.log(`${path.relative(rootDir, path.join(outputDir, email.file))} -> ${email.cardUrl}`);
  }

  console.log(`\nSubject: ${subject}`);
}

await main();
