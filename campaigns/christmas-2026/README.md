# Christmas 2026 Campaign

A Christmas greeting for Nodo clients: an HTML email with an animated GIF header, linking to a personalised
card at `/christmas/2026`. Christian, family-focused and non-commercial: no offers, no tracking parameters.

**Subject:** Merry Christmas & a Blessed 2027 | From the Nodo Team

**Preheader:** The greatest gift was never under a tree. A Christmas message from the Nodo Team.

## Links

| Client              | Email file                        | Card                                                             |
| ------------------- | --------------------------------- | ---------------------------------------------------------------- |
| Altar Ministries    | `emails/altar-ministries.html`    | https://www.nodo.co.nz/christmas/2026?client=altar-ministries    |
| Innertech           | `emails/innertech.html`           | https://www.nodo.co.nz/christmas/2026?client=innertech           |
| Life Painting       | `emails/life-painting.html`       | https://www.nodo.co.nz/christmas/2026?client=life-painting       |
| Old Brush           | `emails/old-brush.html`           | https://www.nodo.co.nz/christmas/2026?client=old-brush           |
| Liberty Security    | `emails/liberty-security.html`    | https://www.nodo.co.nz/christmas/2026?client=liberty-security    |
| PlasterPro Solution | `emails/plasterpro-solution.html` | https://www.nodo.co.nz/christmas/2026?client=plasterpro-solution |
| PISnCO              | `emails/pisnco.html`              | https://www.nodo.co.nz/christmas/2026?client=pisnco              |
| Heritage Plaster    | `emails/heritage-plaster.html`    | https://www.nodo.co.nz/christmas/2026?client=heritage-plaster    |
| Everyone else       | `emails/general.html`             | https://www.nodo.co.nz/christmas/2026                            |

Header GIF: https://www.nodo.co.nz/campaigns/christmas-2026/nodo-christmas-2026.gif (640 x 320, loops, about 250 KB).
Its first frame is the complete greeting, for clients such as Outlook desktop that only show one frame.

## Where things live

- Card route: `src/app/christmas/2026/page.tsx` (`noindex`, not in the sitemap, no header, footer or preloader).
- Client list and card copy: `src/lib/christmas-2026.ts`. Only slugs listed there are rendered; anything else
  gets the generic greeting.
- Sky renderer shared by the card and the GIF: `src/lib/christmas-sky.ts`.
- Email template: `email-template.html`. Generated emails: `emails/` (do not edit by hand).

## Regenerating

```bash
npm run christmas:emails   # rewrites emails/ from the template and the client list
npm run christmas:images   # re-renders the GIF and the 1200 x 630 social poster (needs network for fonts)
```

To test the emails against a Vercel preview, pass its URL. Regenerate without it before sending:

```bash
npm run christmas:emails -- --base-url https://<preview>.vercel.app
```

Adding a client means one entry in `christmasRecipients` (`src/lib/christmas-2026.ts`), then
`npm run christmas:emails`.

## Sending

Nothing is sent automatically. Paste or import each HTML file into the sending tool as a single send per
client, using the subject and preheader above. Send yourself a test first and check it in Gmail, Apple Mail and
Outlook.
