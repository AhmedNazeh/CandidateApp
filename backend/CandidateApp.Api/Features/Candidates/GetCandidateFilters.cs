using CandidateApp.Api.Domain;

namespace CandidateApp.Api.Features.Candidates;

// GET /api/candidates/filters -> values for the Angular dropdowns, taken from the enums.
public static class GetCandidateFilters
{
    public sealed record CandidateFiltersResponse(IReadOnlyList<string> Majors, IReadOnlyList<string> Cities);

    public static void MapGetCandidateFilters(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/candidates/filters", (CancellationToken cancellationToken) =>
        {
            cancellationToken.ThrowIfCancellationRequested();

            return Results.Ok(new CandidateFiltersResponse(
                Enum.GetNames<Major>(),
                Enum.GetNames<City>()));
        });
    }
}
