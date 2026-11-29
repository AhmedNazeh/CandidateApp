# CandidateApp

A small candidate search and matching feature inspired by an employer portal. Employers can search candidates by name or skill, filter by major and location, or describe who they need in a sentence and get a ranked list.

- `backend/`: ASP.NET Core Minimal API (.NET 10) with seeded in-memory candidates
- `frontend/`: Angular 21 app styled with Tailwind CSS

## Run Locally

Requirements: [.NET 10 SDK](https://dotnet.microsoft.com/download) and [Node.js](https://nodejs.org/) 20.19+, 22.12+ or 24 (required by Angular 21).

Use two terminals from the repository root.

**1. API**

```powershell
dotnet run --project backend/CandidateApp.Api --launch-profile http
```

- API: `http://localhost:5038`
- Swagger UI: `http://localhost:5038/swagger`

**2. Angular app**

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200`. Start the API first; the app shows an error banner with a Retry button if it cannot reach it.

The API address is a single constant in `frontend/src/app/core/candidate-api.ts`. The API allows requests from `http://localhost:4200`.

## What You Can Do

- **Search:** type a name or skill, and narrow by major and location. Typing is debounced and stale requests are cancelled.
- **Match request:** describe the candidate in plain language, for example `Marketing graduate in Riyadh with social media and communication skills.` Candidates are ranked with a percentage and the reasons they matched.

## Technical Approach

**Backend:** Minimal API with one file per feature (vertical slices), enums for city and major, an in-memory singleton store, and a rule-based matcher. The matcher looks for known cities, majors, education words and skills in the request, scores each by weight, and ranks by percentage. It needs no external service and every score comes with reasons. Full details, scoring rules and limits are in [backend/README.md](backend/README.md).

**Frontend:** standalone components and signals, with no state library. One page with a Search and Match mode switch that shares a results grid. The layout is mobile first: one column on phones, two on tablets, three on desktops. Loading, empty and error states are handled, and the controls have labels, visible focus and large tap targets. Full details are in [frontend/README.md](frontend/README.md).

## Tests

Run the backend xUnit tests from the repository root. They cover matching scores, ranking, and edge cases.

```powershell
dotnet test backend/CandidateApp.sln
```

Run the two frontend smoke tests once.

```powershell
cd frontend
npm test -- --watch=false
```

For manual API checks, use [CandidateApp.Api.http](backend/CandidateApp.Api/CandidateApp.Api.http).
