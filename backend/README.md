# CandidateApp API: Technical Approach

A small ASP.NET Core Minimal API that searches candidates and ranks them against a natural-language employer request. Data is seeded in memory; there is no database.

## Run It Locally

Requirements: .NET 10 SDK.

```powershell
dotnet run --project backend/CandidateApp.Api --launch-profile http
```

- API: `http://localhost:5038`
- Swagger UI: `http://localhost:5038/swagger` (Development only; open it manually)
- OpenAPI JSON: `http://localhost:5038/openapi/v1.json`
- HTTPS profile: `https://localhost:7217`

CORS allows `http://localhost:4200`, so the Angular dev server can call the API directly.

Set `Cors:AllowedOrigins` in the API's `appsettings.json` to configure allowed frontend origins.
The `Matching` section sets the default weights shown below. All weights must be positive integers.
Environment variables such as `Cors__AllowedOrigins__0` and `Matching__LocationPoints` can override
individual settings. Restart the API to apply changes.

To try the endpoints, open `backend/CandidateApp.Api/CandidateApp.Api.http` in Visual Studio or VS Code and send the requests.

## Endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/candidates?search=&major=&location=` | Search by name or skill, filter by major and city |
| GET | `/api/candidates/filters` | Lists the valid `majors` and `cities` for dropdowns |
| POST | `/api/candidates/match` | Ranks candidates for a natural-language request |

Example match request:

```json
{ "prompt": "Marketing graduate in Riyadh with social media and communication skills." }
```

Each match includes `candidate`, `matchPercentage`, `matchedReasons`, and `matchedSkills`. The skills array contains the names of explicitly matched skills and is empty for keyword fallback results.

## Project Layout

```
backend/
  CandidateApp.sln
  CandidateApp.Api/
    Program.cs                      Application startup sequence
    Startup/CandidateApiExtensions.cs
                                    API services, middleware, and endpoint mapping
    Observability/FileLoggingExtensions.cs
                                    Rolling JSON file logging
    Observability/CandidateRequestLoggingMiddleware.cs
                                    Structured request logs for candidate endpoints
    Domain/Candidate.cs             Candidate record, City and Major enums
    Data/CandidateStore.cs          10 fictional candidates, singleton
    Features/Candidates/
      SearchCandidates.cs           GET /api/candidates
      GetCandidateFilters.cs        GET /api/candidates/filters
    Features/Matching/
      MatchCandidates.cs            POST /api/candidates/match
    CandidateApp.Api.http           Manual test requests
```

Each feature is a vertical slice: one file holds the route, its request and response types, and its logic.

## Key Decisions

**Minimal API and vertical slices, no controllers or service layer.** There are three endpoints. Keeping each one in its own file makes it easy to follow without jumping between controllers, services, and repositories. No MediatR, AutoMapper, or repository interfaces are used.

**Enums for City and Major.** These are small, fixed sets used for filtering and matching. Enums give compile-time safety and reject unknown filter values with `400 Bad Request`. JSON uses names (`"Riyadh"`, not `0`) through `JsonStringEnumConverter`. A lookup table would only be worth it if the list had to change at runtime.

**In-memory singleton store.** The data is read-only and the brief allows sample data. `CandidateStore` is registered as a singleton and injected into the handlers.

**Rule-based matching instead of an LLM.** The result is deterministic, needs no API key, responds instantly, and each score comes with reasons. The trade-off is that it only understands the terms it knows about.

**CancellationToken on every handler.** Each handler checks the token at the start. The work is in memory and very fast, so this mainly sets the pattern for when real I/O is added.

**Built-in OpenAPI plus Swagger UI.** The app generates its OpenAPI document with `Microsoft.AspNetCore.OpenApi`. `Swashbuckle.AspNetCore.SwaggerUI` only adds the browsable page on top of that JSON.

## Search Rules

- `search`: keeps candidates whose name contains the text, or who have a skill containing it. Case-insensitive.
- `major` and `location`: exact match against the enum values, ignoring case. Spaces are allowed, so `Computer Science` works. Unknown values return `400`.
- Results are sorted by name.

## Matching Rules

The prompt is normalized first: lowercased, apostrophes removed, other punctuation turned into spaces. Then the prompt is searched for known terms as whole phrases.

| Requested item | Points | Matched when |
| --- | --- | --- |
| City | 30 | The candidate lives in a requested city. Enum names plus the alias `al khobar` are recognized. |
| Major | 30 | The candidate's major matches. Enum names split into words (`Computer Science`) plus the alias `business admin`. |
| Education | 10 | `bachelor` matches a Bachelor's and `master` matches a Master's. A general `graduate` request matches either degree. An explicit degree takes precedence over `graduate`. |
| Skill | 20 each | The prompt contains a skill from the dataset as a phrase, such as `social media`. |

**Score** = points earned / points requested × 100, rounded. Candidates with 0% are dropped. Ties are broken by years of experience, highest first.

**Keyword fallback** runs only when the prompt contains no recognized city, major, education term, or skill. Each distinct keyword left after removing stop words such as `with` and `someone` is worth 10 points by default. Keywords are matched against the candidate's name, major, city, summary, and skills.

Try `someone experienced with digital ads` in [CandidateApp.Api.http](CandidateApp.Api/CandidateApp.Api.http). Khalid Al-Mutairi scores 67% because his summary contains two of the three keywords, `digital` and `ads`.

### Example

Prompt: `Marketing graduate in Riyadh with social media and communication skills.`

| Candidate | Score | Why |
| --- | --- | --- |
| Sara Alqahtani | 100% | Riyadh, Marketing, Bachelor's, Social Media, Communication |
| Faisal Al-Dossari | 73% | Riyadh, Bachelor's, Social Media, Communication (not Marketing) |
| Omar Al-Harbi | 73% | Marketing, Bachelor's, Social Media, Communication (not Riyadh) |
| Lina Al-Otaibi | 64% | Riyadh, Marketing, Bachelor's (no requested skills) |
| Noura Al-Shehri | 55% | Marketing, Master's, Communication |

## Logging

The API writes structured JSON logs to the console and to `logs/candidate-api-YYYYMMDD.jsonl` under the API content root. Files roll daily or at 10 MiB. The latest 14 files are retained. Use `Logging:File:Path` (or `Logging__File__Path`) to set another path. An empty path disables file logging.

The `/api/candidates` route group enables request logging for its endpoints automatically. Logs include the HTTP method, route template, status code, elapsed milliseconds, and trace ID. Search and match responses also log the result count. Unexpected exceptions are logged with the request trace ID. Request bodies, search terms, and candidate data are excluded from the request log fields.

## Automated Tests

Run the xUnit unit and HTTP integration tests for matching, validation, and response contracts:

```powershell
dotnet test backend/CandidateApp.sln
```

## Known Limits

- **Matching is literal.** `digital marketing` will not match `social media`. Synonyms would need an explicit alias map.
- **Skills must exist in the data.** A skill that no candidate has is not recognized in a prompt, unless it falls back to keyword matching.
- **No authentication, paging, or persistence.** These were out of scope for the assessment.
- **CancellationToken has little effect today.** There is no real I/O to cancel yet.

## Possible Next Steps

- A database and EF Core, if the data must persist or change at runtime.
- An AI-based matcher behind the same endpoint, if semantic matching is needed.
