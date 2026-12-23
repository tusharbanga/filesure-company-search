# FileSure Company Registry Search

A browser based registry search for Chartered Accountants, lawyers and business owners. Find records across 600 fictional Indian companies by current name, former name or registration number, even when spelling or spacing varies. The search engine also supports LLP identifiers. The supplied dataset contains CINs.

**Live demo:** [Live Demo](https://filesure-company-search-nine.vercel.app)  
**AI chat exports:** [./ai-chats](./ai-chats/)

## Features

- Search current and former names and CIN/LLPIN identifiers with typo tolerance, prefixes and space removal, such as `QuillonAgro`.
- Compare similar names using the registration number, copy button, state, status, incorporation year and former name indicator.
- Combine State and Status filters with the query. Counts update with the selected filters, and the URL preserves the view.
- Browse all records initially, recover from no matches with suggestions, and receive guidance for queries over 120 characters.
- Download filtered results or all 600 records as CSV with quoted fields and CRLF record separators.
- Use responsive layouts on mobile and desktop. Press `/` or `Cmd/Ctrl+K` to focus search and `Escape` to clear it or close a dialog.

## AI workflow and verification

Antigravity provided the initial application structure and interface. Codex was used to test search behavior and investigate edge cases across the dataset.

The 600 record stress test revealed that the gibberish detector counted consonants across joined words. A typo could therefore disable fuzzy matching for valid names. The reported cases missed up to 59 companies for a single typo pattern and 24 for omitted spaces. Evaluating words individually and adding a space stripped fallback reduced misses to zero in the reported cases.

The [AI chat folder](./ai-chats/) contains the exported conversations. The shared conversations are also available from [Antigravity and Codex development](https://chatgpt.com/s/cx_6b2c09b1873c8191b69ec27cd070a25a), [Claude testing](https://claude.ai/share/39896895-7db7-4921-8999-efecca80fc68) and [Codex testing](https://chatgpt.com/s/cx_6b2c09f45524819181a914d5f8c8c3b0).

## Local setup

```sh
npm install
npm run dev
npm test
npm run build
```

Open the local URL printed by Vite. The production build is written to `dist/`. The application runs without a backend or secrets.

## Project structure

```text
ai-chats/                 AI conversation exports
public/data/companies.csv Registry dataset
src/
  components/             Search, filters, cards and record details
  hooks/                  URL state, data loading and dialogs
  lib/                    Search, CSV, formatting and tests
  types/                  Registry types
  App.tsx                 Application layout
.github/workflows/        GitHub Pages deployment
```

## Deployment

Deploy `dist/` to Vercel or Netlify using `npm run build`. For GitHub Pages, select GitHub Actions as the Pages source and run the included deployment workflow. Relative asset paths support repository subdirectories.
