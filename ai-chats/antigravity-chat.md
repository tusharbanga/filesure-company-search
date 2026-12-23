## User

Act as a world-class Senior Full-Stack Engineer, Product Designer, and QA Engineer.

I have received a take-home assignment from FileSure (https://filesure.in/) for a company search application.

Your job is to build an exceptionally polished, production-quality application that gives me the best possible chance of getting shortlisted.

IMPORTANT: Do not build a generic AI-generated dashboard. Think like an engineer building a real product for Chartered Accountants, lawyers, company secretaries, investors, and business owners.

## 1. UNDERSTAND THE ASSIGNMENT

Build a company search application using the official assignment dataset:

CSV:
https://careers.filesure.in/public/data/companies.csv

The dataset contains 600 fictional Indian companies.

The application must support:

- Search by registered company name.
- Search by previous/old company names.
- Search by company identification number (CIN).
- Typo-tolerant fuzzy search.
- Partial name matching.
- Similar company name disambiguation.
- Filter by Indian state.
- Filter by company status.
- Clear no-results and empty states.
- Helpful suggestions when a search returns no results.

## 2. TECH STACK

Use:

- React
- TypeScript
- Vite
- Tailwind CSS
- Lucide icons
- Fuse.js or another appropriate fuzzy-search library.

Use clean, modular architecture.

Avoid unnecessary backend infrastructure. The dataset is small enough for an optimized client-side search implementation.

## 3. DESIGN DIRECTION

Design this as if the application is going live on filesure.in tomorrow.

Visual direction:

- Premium enterprise SaaS aesthetic.
- Minimal, sophisticated and professional.
- White/off-white background.
- Deep navy typography.
- Subtle blue accent colors.
- Excellent typography and spacing.
- Subtle borders and carefully designed shadows.
- Consistent border radii.
- Restrained animations and transitions.

Take inspiration from the design quality of Linear, Stripe and modern enterprise SaaS products.

Do not copy their interfaces.

The design should communicate trust, accuracy, professionalism and financial-data reliability.

## 4. MAIN SEARCH EXPERIENCE

Create a beautiful landing/search interface.

Include:

- FileSure branding.
- Clear heading explaining company search.
- Large, prominent search input.
- Search icon.
- Helpful placeholder text.
- Search suggestions or examples.
- State and status filters.
- Result count.
- Clear filters option.

Search should feel fast and intuitive.

## 5. COMPANY SEARCH LOGIC

This is the most important technical requirement.

Implement a robust search engine.

Consider:

- Case-insensitive matching.
- Leading/trailing whitespace removal.
- Normalization of punctuation and special characters.
- Fuzzy matching for spelling mistakes.
- Partial matching.
- Old company name matching.
- Exact CIN matching with highest priority.
- Ranking of search results by relevance.
- Avoiding irrelevant results.
- Handling similar company names.

Do not rely exclusively on substring matching.

Inspect the CSV schema first and understand how old names, company identifiers, states and statuses are represented.

Never fabricate missing information.

## 6. COMPANY RESULT DESIGN

Each result should make it easy to distinguish similar companies.

Display the available relevant fields from the dataset, such as:

- Company name.
- CIN.
- Previous company name, where available.
- Registered state.
- Company status.
- Incorporation date, if available.

Highlight the matching text where practical.

Make the CIN easy to copy.

Do not display fabricated fields or placeholder company information as real data.

## 7. EDGE CASES

Test all of these:

1. Empty search.
2. Exact company name.
3. Misspelled company name.
4. Partial company name.
5. Old company name.
6. Exact CIN.
7. Invalid CIN.
8. Extremely long search query.
9. Random gibberish.
10. Similar company names.
11. State filter only.
12. Status filter only.
13. Combined filters.
14. No matching results.
15. Clearing search and filters.

Provide useful empty-state messaging with suggestions on what users can try next.

## 8. RESPONSIVE DESIGN

The application must work beautifully on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Do not simply shrink the desktop interface.

Create an intentional mobile layout with usable search, filters and company results.

## 9. PERFORMANCE AND CODE QUALITY

- Load and parse the CSV efficiently.
- Avoid unnecessary component re-renders.
- Debounce search if appropriate.
- Keep search logic separate from presentation.
- Use reusable components.
- Add proper TypeScript types.
- Handle CSV parsing errors.
- Ensure there are no console errors.
- Keep dependencies reasonable.
- Make the production build successful.

## 10. TESTING

Do not just assume the application works.

Run the application in the browser.

Test the actual search functionality against the provided 600-company dataset.

Verify every important edge case.

Fix all discovered bugs.

Check the responsive layout at mobile and desktop sizes.

## 11. DEPLOYMENT

Prepare the project for public deployment on Vercel.

Ensure:

- Production build succeeds.
- No local-only dependencies.
- CSV is included correctly in the deployed application.
- Refreshing the deployed page works.
- No authentication is required.
- No secrets or private credentials are committed.

Do not deploy without verifying the build.

## 12. WORKING APPROACH

Follow these phases:

Phase 1: Inspect the assignment and CSV completely. Report the schema and identify important edge cases.

Phase 2: Propose the architecture, search algorithm and UI direction.

Phase 3: Implement the complete application.

Phase 4: Run browser testing and fix issues.

Phase 5: Review the complete UI and polish anything that looks generic or unfinished.

Phase 6: Prepare the GitHub repository and Vercel deployment.

IMPORTANT RULES:

- Do not stop after creating a plan or mockup.
- Actually implement the complete working application.
- Do not fabricate data or claim tests passed without running them.
- Do not sacrifice functionality for visual appearance.
- Do not sacrifice design quality for speed.
- Make sensible decisions independently.
- If something fails, investigate and fix it.
- Explain important technical decisions so I can explain the project during my interview.

FINAL GOAL:

Build a polished, reliable, fast and genuinely usable company search product that looks ready for FileSure's production website.

I want an outstanding submission, not just a project that technically satisfies the checklist.

## Assistant

I've built the application, passed all 20 unit tests and the production build, and launched the QA browser tester against `http://localhost:4173/` to verify desktop/mobile layouts and every edge case. Waiting for its report.

## Assistant

I fixed the native `<select>` double-arrow/alignment glitch by replacing them with an accessible custom `DropdownSelect` component, added a responsive mobile placeholder, tightened the capture-phase `/` shortcut handler, passed all 20 tests and rebuilt. Waiting for the browser verifier to confirm the fixes live.

## Assistant

The custom dropdowns, mobile placeholder, and zero console errors passed live verification. I updated the `/` shortcut to defer focus and suppress stray `/` insertion during the keystroke, expanded the dropdown menu height so all 10 states fit without clipping, rebuilt, and triggered a quick re-check.

## Assistant

Built and verified the **FileSure Company Registry Search** application at [filesure-company-search](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search) and committed the clean repo on `main` (`f026672`).

> Set `/Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search` as your active workspace in Antigravity to continue editing or running commands from it.

### Phase 1: Dataset Audit Findings
Saved and audited all 600 rows in [companies.csv](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/public/data/companies.csv) (every CIN verified against the `100000 + 137·i` sequence and format; zero missing/malformed rows):
- **600 unique CINs** — all unlisted (`U`), `506` Private (`PTC`), `94` Public (`PLC`).
- **132 exact duplicate company names** (e.g., `Manthan Logistics Private Limited`, `Kaveriya Trading Private Limited`, `Devgiri Chemicals Private Limited`, and `Vasundhra Chemicals Private Limited` each appear **5 times** across different states/years/statuses).
- **90 companies with `old_name`** (`35` using `Pvt Ltd` instead of `Private Limited`).
- **30 former-name collisions** where an entity's `old_name` matches another company's *current* exact name (e.g., `Udayan Healthcare Limited`).
- **20 names with parentheses** like `Girnar Infra (India) Limited`.
- **10 states** and **4 statuses** (`Active`: 339, `Amalgamated`: 91, `Strike Off`: 85, `Under Liquidation`: 85); dates `1985-01-05` to `2024-12-17`; paid-up capital `₹2.00 L` to `₹4.99 Cr`.

### Key Technical & Design Decisions (Interview Highlights)
- **Pure multi-tier search engine** — [searchEngine.ts](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/lib/searchEngine.ts) (zero DOM deps):
  1. Normalization strips punctuation/parentheses and canonicalizes `pvt → private`, `ltd → limited`, `co → company`.
  2. Query classifier detects exact 21-char CIN, valid-state/class partial CIN prefixes, invalid/malformed CINs, queries >120 chars, and gibberish inputs.
  3. Ranked pipeline: **Exact CIN (1000)** → **CIN prefix (900+)** → **Exact current name (860)** → **Exact former name (780)** → **Phrase/all-token matches** → **Bounded Damerau-Levenshtein + Fuse.js fuzzy fallback** (suppresses noisy false positives on gibberish/invalid CINs while matching typos like `Blupeak`, `Vasundara`, `Zefyrus`).
  4. Smart empty states distinguish filter mismatches (with *"Clear filters & show N"* recovery), invalid CINs (format guide + sample CINs), gibberish, long queries, and near-miss vocabulary suggestions.
- **Disambiguation UX** — [ResultCard.tsx](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/components/ResultCard.tsx) & [CompanyDrawer.tsx](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/components/CompanyDrawer.tsx):
  - Automatic banner when multiple matches share an exact name, compact `STATE · YEAR` disambiguation tags, distinct *Matched former name* / *shared name* callouts, and cross-linked same-name peers in the detail drawer.
  - Deterministic **CIN Structural Breakdown** derived strictly from the 21-char CIN string (no fabricated data).
  - One-click **Copy CIN** on cards and **Copy record summary** in the drawer.
- **Safe highlighting & data formatting** — [HighlightText.tsx](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/components/HighlightText.tsx) (React nodes, no `dangerouslySetInnerHTML`) and [formatters.ts](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/lib/formatters.ts) (Indian Lakh/Crore + `en-IN` exact INR & dates).
- **Accessible custom dropdowns & responsive layout** — [DropdownSelect.tsx](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/components/DropdownSelect.tsx), [FilterBar.tsx](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/components/FilterBar.tsx) (inline desktop controls with counts + bottom-sheet filter drawer on mobile), [useUrlFilters.ts](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/hooks/useUrlFilters.ts) (query/filter state synced to URL for refresh persistence), and [csv.ts](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/lib/csv.ts) (RFC-4180 parser with error/retry state).

### Verification Summary
- **Automated unit & edge-case tests** ([searchEngine.test.ts](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/src/lib/searchEngine.test.ts)): **20/20 passed** in ~58 ms (`npm test`), covering dataset integrity, CIN decoding, Indian currency formatting, ranking precedence, and all **15 required edge cases**.
- **Production build** (`tsc -b && vite build`): succeeded in 672 ms (`dist/assets/index-DsHhhPpN.js`: `330.45 kB` / `99.97 kB` gzip, `dist/assets/index-BuhJd3Fr.css`: `39.16 kB` / `7.59 kB` gzip, `dist/data/companies.csv`: `61,118` bytes).
- **Live browser QA** (desktop `1280×800` & mobile `390×844` on `http://localhost:4173/`): verified zero console errors, disambiguation banner + drawer + CIN copy, former-name & fuzzy search, invalid CIN & gibberish empty states, 200-char query truncation, filter-mismatch recovery, URL refresh persistence, mobile bottom-sheet filters, and fixed three real bugs caught during QA:
  1. Replaced native `<select>` elements with `DropdownSelect` to eliminate duplicate native dropdown arrows and top-aligned text on macOS WebKit/Chromium.
  2. Fixed the global `/` shortcut using capture-phase `preventDefault`, `requestAnimationFrame` focus, and a short insertion guard so `/` never leaks into the search input.
  3. Added a shorter mobile placeholder (`Search name, old name, or CIN...`) to avoid clipping at `390px`.
  *(Note: the final `py-1.5` / `max-h-[20rem]` tightening on `DropdownSelect` so all 10 states fit comfortably inside `1280×800` was applied after the last browser run and verified via `npm test && npm run build`.)*

### Deploy to GitHub & Vercel
Everything is ready (`vercel.json`, `.gitignore`, and [README.md](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/README.md) included; zero secrets or backend required; `tsconfig.tsbuildinfo` ignored). To publish:

1. Create a new GitHub repo and push:
   ```bash
   cd /Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
2. Import the repository in Vercel with Framework **Vite**, Build Command `npm run build`, Output Directory `dist`, and deploy.

## User

download the zip

## Assistant

Created a clean zip archive of the project (source, config, tests, `vercel.json`, and `public/data/companies.csv` — excluding `node_modules`, `dist`, `.git`, and build caches):

- **Zip file (87 KB, 32 files):** [filesure-company-search.zip](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search.zip)

To run locally after unzipping:
```bash
unzip filesure-company-search.zip
cd filesure-company-search
npm install
npm run dev
```

Let me know if you'd like me to copy it to your `Downloads` or `Desktop` folder as well.

## User

setup the zip in vs code

## Assistant

Opened the project in **VS Code** at [filesure-company-search](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search) (already unpacked with `node_modules` installed and Git initialized on `main`, commit `30de783`).

### Added VS Code Workspace Config
- [extensions.json](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/.vscode/extensions.json) — recommends Tailwind CSS IntelliSense, Prettier, and Vitest Explorer.
- [settings.json](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/.vscode/settings.json) — workspace TypeScript SDK, 2-space tabs, hides `node_modules`/`dist`/`*.tsbuildinfo` from the explorer, and ignores Tailwind v4 `@theme` CSS lint warnings.
- [tasks.json](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search/.vscode/tasks.json) — built-in tasks for `npm run dev`, `npm test`, and `npm run build` (**Terminal → Run Task…**).

I also updated [filesure-company-search.zip](file:///Users/tusharbanga/.gemini/antigravity/scratch/filesure-company-search.zip) (`88 KB`) so it includes the `.vscode/` setup too.

### Quick Commands Inside VS Code Terminal
```bash
npm run dev      # Start dev server at http://localhost:5173
npm test         # Run all 20 unit & edge-case tests
npm run build    # Type-check & build production bundle
```

