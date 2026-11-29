# CandidateApp Frontend: Technical Approach

A small, responsive Angular app for the candidate API. One page with two modes: **Search** (name or skill, plus major and location filters) and **Match request** (a natural-language sentence that returns a ranked list).

## Run It Locally

Requirements: Node.js 20.19+, 22.12+ or 24 (required by Angular 21). The API must be running first (see the root [README.md](../README.md)).

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200`.

| Command | Purpose |
| --- | --- |
| `npm start` | Dev server on port 4200 |
| `npm run build` | Production build into `dist/frontend` |
| `npm test -- --watch=false` | Unit tests once (Vitest) |

The API address is one constant, `API_BASE_URL` in `src/app/core/candidate-api.ts` (`http://localhost:5038`). The API allows CORS from `http://localhost:4200`, so no dev proxy is needed.

## Stack

- Angular 21: standalone components, signals, zoneless (no zone.js), new control flow (`@if`, `@for`, `@switch`)
- Tailwind CSS 4, wired through PostCSS (`.postcssrc.json` and `@import 'tailwindcss'` in `src/styles.css`)
- Inter (variable font), self-hosted through `@fontsource-variable/inter` and set as the default sans font in the Tailwind theme, so the app works offline
- RxJS, used only where streams help: debounce and cancelling requests
- Vitest for unit tests

There is no state library, no router, no forms module, and no UI component library.

## Project Layout

```
frontend/src/app/
  app.ts, app.html               Shell: header, mode tabs, both panels
  app.config.ts                  Providers (HttpClient)
  core/
    candidate.models.ts          Types matching the API responses
    candidate-api.ts             Service: search(), filters(), match()
  features/
    search/search-panel.ts       Search box, major and location selects, results
    match/match-panel.ts         Textarea, example chips, submit, results
  shared/
    results-grid.ts              Loading skeletons, empty and error states, result count
    candidate-card.ts            Profile-style card, with optional score ring and reasons
    icon.ts                      Small inline-SVG icon set (search, pin, briefcase, cap, users)
    humanize.pipe.ts             "ComputerScience" -> "Computer Science"
```

The `features/` folders mirror the backend's vertical slices. Small components use inline templates; the shell keeps its template in `app.html`.

## Data Flow

```mermaid
flowchart LR
    App[App shell] --> SearchPanel
    App --> MatchPanel
    SearchPanel -->|"GET /api/candidates"| Api[CandidateApi]
    SearchPanel -->|"GET /api/candidates/filters"| Api
    MatchPanel -->|"POST /api/candidates/match"| Api
    SearchPanel --> ResultsGrid
    MatchPanel --> ResultsGrid
    ResultsGrid --> CandidateCard
```

Each panel owns its own state as a signal of type `ResultsState` (`idle`, `loading`, `ready` or `error`, plus the items). `ResultsGrid` only renders that state, so both modes get the same loading, empty and error behavior.

## Key Decisions

**One page, two modes.** The two tasks share one results area and are never needed at the same time, so a mode switch keeps the screen simple on phones.

**Both panels stay mounted.** The inactive panel is hidden with the `hidden` attribute, not removed. Switching tabs keeps each panel's results and inputs.

**Signals and local state.** Each panel holds its own signals. With two panels and no shared data, a store would add code without adding value.

**Plain `input` and `change` handlers instead of the forms module.** There are only a few fields, so reading the event value into a signal is shorter and needs no extra module.

**Debounce and cancel with RxJS.** Typing in the search box waits 300 ms, and `switchMap` cancels the previous request when a new one starts. The cancellation reaches the backend through its `CancellationToken`.

**API base URL as a constant.** One visible constant is easier to explain than environment files or a proxy for a two-app demo.

**Tailwind with no component library.** Utility classes keep styles next to the markup and add only the CSS that is used. Dropping a component library keeps the dependency list small.

**Inline SVG icons instead of an icon library.** The app needs five icons, so a 50-line component is lighter than a dependency.

**Self-hosted font.** Inter ships with the app rather than loading from a font CDN, so it renders the same offline and no request leaves the machine. The build includes all of Inter's language subsets, but the browser downloads only the one it needs (Latin, about 47 KB).

## Behavior

**Search mode**
- The search box is debounced (300 ms). The major and location dropdowns search immediately.
- The first load happens at once, without waiting for the debounce.
- While a new search runs, the previous results stay on screen to avoid flicker. Skeleton cards show only on the first load or after an error.
- Dropdown options come from `GET /api/candidates/filters` and are shown with the humanize pipe. If that call fails, the dropdowns stay on "All".
- The empty state offers a button that clears the search and both filters.

**Match mode**
- The button is disabled while the box is empty or a request is running. Ctrl+Enter (or Cmd+Enter) also submits.
- Three example chips fill the box; the first is the sample from the assessment brief.
- Results keep the order the API returns. Each card shows a circular score ring with the percentage, and the reasons.
- Skills that appear in the reasons are highlighted. The card finds them by reading reasons in the form `Skill: Social Media`.

**States**
- Loading: skeleton cards. Empty: a short message. Error: a banner that names the API address and has a Retry button.
- The result count is announced to screen readers with `aria-live="polite"`.

## Design

- **Look:** a recruiting-platform feel. A white brand bar on top, then an indigo-to-violet hero with the headline and mode tabs, with the search card overlapping the hero's lower edge. Slate page background, white rounded cards, Inter throughout.
- **Candidate cards:** profile-style. A round avatar with initials (its color is picked from the candidate's id, so a person always keeps the same color), the name and major, then location, experience and education rows with icons, the summary, and skill tags.
- **Score ring:** in match mode a circular ring with the percentage sits at the top right of the card. Green from 80%, amber from 50%, slate below. The number is always shown as text, so color is never the only signal.
- **Layout:** mobile first. One column on phones, two from 640 px, three from 1024 px. Filters stack on phones and sit in one row from 640 px. Content is capped at 72rem and centered.
- **Accessibility:** labels on all inputs, `tablist`, `tab` and `tabpanel` roles with arrow-key, Home and End navigation, visible focus rings, controls at least 44 px tall, and no animation when the user prefers reduced motion.

## Verification

From `frontend/`, run `npm run build` and `npm test -- --watch=false`. The two smoke tests check that the app starts and renders its heading and both tabs.

With the API and frontend running, use this manual checklist:

- [ ] Search for `Sara`, then for `social media`. With the search box empty, select Marketing and Riyadh together and check that only matching candidates appear.
- [ ] Search for a term that has no matches. Use **Clear** in the empty state and confirm that the results return.
- [ ] In **Match request**, submit `Marketing graduate in Riyadh with social media and communication skills.` Confirm that Sara Alqahtani appears first at 100% with match reasons.
- [ ] Focus a mode tab and use the arrow keys, Home, and End to check keyboard navigation.
- [ ] Stop the API, then trigger a search and check that the error banner shows **Retry**. Restart the API and click **Retry** to confirm the results return.
- [ ] At viewport widths of 375, 768, and 1280 px, check for one, two, and three columns respectively and confirm there is no horizontal scrolling. Check in browser dev tools that Inter is loaded.

## Known Limits

- **Few automated tests.** Only the two smoke tests exist; the behavior above was checked by hand.
- **Skill highlighting depends on the API's reason text.** If the backend changes the `Skill: ` prefix, the highlight stops working.
- **The API address is hard-coded.** Deploying elsewhere means editing `API_BASE_URL`. The error banner text also names port 5038.
- **Out of scope:** dark mode, translations or right-to-left layout, paging, and authentication.

## Possible Next Steps

- Component tests for the debounce, cancel and state logic in the two panels.
- Move the API address to an environment setting.
- Have the API return matched skills as a separate field instead of parsing reason text.
