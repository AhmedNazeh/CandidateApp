using CandidateApp.Api.Data;
using CandidateApp.Api.Domain;
using CandidateApp.Api.Observability;

namespace CandidateApp.Api.Features.Candidates;

// GET /api/candidates?search=&major=&location=
public static class SearchCandidates
{
    public static void MapSearchCandidates(this RouteGroupBuilder candidates)
    {
        candidates.MapGet("", (
            CandidateStore store,
            string? search,
            string? major,
            string? location,
            HttpContext context,
            CancellationToken cancellationToken) =>
        {
            cancellationToken.ThrowIfCancellationRequested();

            Major? majorFilter = null;
            if (!string.IsNullOrWhiteSpace(major))
            {
                if (!TryParseEnum(major, out Major parsedMajor))
                {
                    return Results.BadRequest(new { error = $"Unknown major '{major}'." });
                }

                majorFilter = parsedMajor;
            }

            City? cityFilter = null;
            if (!string.IsNullOrWhiteSpace(location))
            {
                if (!TryParseEnum(location, out City parsedCity))
                {
                    return Results.BadRequest(new { error = $"Unknown location '{location}'." });
                }

                cityFilter = parsedCity;
            }

            IEnumerable<Candidate> query = store.Candidates;

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(c =>
                    c.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    c.Skills.Any(s => s.Contains(term, StringComparison.OrdinalIgnoreCase)));
            }

            if (majorFilter is { } major1)
            {
                query = query.Where(c => c.Major == major1);
            }

            if (cityFilter is { } city1)
            {
                query = query.Where(c => c.City == city1);
            }

            var results = query
                .OrderBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
                .ToList();

            CandidateRequestLoggingMiddleware.SetResultCount(context, results.Count);
            return Results.Ok(results);
        });
    }

    // Accepts "ComputerScience", "computer science" and "computerscience".
    private static bool TryParseEnum<TEnum>(string raw, out TEnum value) where TEnum : struct, Enum
    {
        var key = raw.Replace(" ", string.Empty).Trim();
        return Enum.TryParse(key, ignoreCase: true, out value) && Enum.IsDefined(value);
    }
}
