using System.Text.RegularExpressions;
using CandidateApp.Api.Data;
using CandidateApp.Api.Domain;

namespace CandidateApp.Api.Features.Matching;

// POST /api/candidates/match  { "prompt": "Marketing graduate in Riyadh with social media skills" }
//
// Rule-based and deterministic:
//  1. Normalize the prompt (lowercase, punctuation -> spaces).
//  2. Look for known catalog terms: City, Major, education words, and candidate skills.
//     Each requested item has a point weight; a candidate earns points for each one they match.
//  3. If the prompt has no catalog terms, fall back to keyword matching (10 points per keyword).
//  4. Score = earned / requested * 100. Drop 0% results, sort by score then experience.
public static class MatchCandidates
{
    public sealed record MatchRequest(string Prompt);

    public sealed record CandidateMatchResponse(
        Candidate Candidate,
        int MatchPercentage,
        IReadOnlyList<string> MatchedReasons);

    private const int LocationPoints = 30;
    private const int MajorPoints = 30;
    private const int EducationPoints = 10;
    private const int SkillPoints = 20;
    private const int KeywordPoints = 10;

    private static readonly string[] EducationTerms = ["graduate", "bachelor", "bachelors", "master", "masters"];

    private static readonly string[] StopWords =
    [
        "a", "an", "and", "at", "candidate", "candidates", "for", "good", "in", "is",
        "looking", "need", "of", "person", "someone", "skills", "the", "want", "who", "with"
    ];

    // Extra spellings on top of the enum names (which are split into words, e.g. "Computer Science").
    private static readonly Dictionary<string, City> CityAliases = new()
    {
        ["al khobar"] = City.Khobar,
    };

    private static readonly Dictionary<string, Major> MajorAliases = new()
    {
        ["business admin"] = Major.BusinessAdministration,
    };

    public static void MapMatchCandidates(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/candidates/match", (
            MatchRequest? request,
            CandidateStore store,
            CancellationToken cancellationToken) =>
        {
            cancellationToken.ThrowIfCancellationRequested();

            if (request is null || string.IsNullOrWhiteSpace(request.Prompt))
            {
                return Results.BadRequest(new { error = "Prompt is required." });
            }

            return Results.Ok(Match(request.Prompt, store.Candidates));
        });
    }

    internal static IReadOnlyList<CandidateMatchResponse> Match(string prompt, IReadOnlyList<Candidate> candidates)
    {
        var normalized = Normalize(prompt);
        var padded = $" {normalized} ";

        var cities = FindEnumMentions<City>(padded, CityAliases);
        var majors = FindEnumMentions<Major>(padded, MajorAliases);
        var wantsGraduate = EducationTerms.Any(term => padded.Contains($" {term} ", StringComparison.Ordinal));
        var skills = candidates
            .SelectMany(c => c.Skills)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Where(skill => padded.Contains($" {Normalize(skill)} ", StringComparison.Ordinal))
            .ToList();

        if (cities.Count > 0 || majors.Count > 0 || wantsGraduate || skills.Count > 0)
        {
            return ScoreByCatalog(candidates, cities, majors, wantsGraduate, skills);
        }

        var keywords = normalized
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(word => !StopWords.Contains(word))
            .Distinct()
            .ToList();

        return ScoreByKeywords(candidates, keywords);
    }

    private static IReadOnlyList<CandidateMatchResponse> ScoreByCatalog(
        IReadOnlyList<Candidate> candidates,
        List<City> cities,
        List<Major> majors,
        bool wantsGraduate,
        List<string> skills)
    {
        var requestedPoints =
            (cities.Count > 0 ? LocationPoints : 0) +
            (majors.Count > 0 ? MajorPoints : 0) +
            (wantsGraduate ? EducationPoints : 0) +
            skills.Count * SkillPoints;

        var scored = new List<(Candidate Candidate, int Earned, List<string> Reasons)>();

        foreach (var candidate in candidates)
        {
            var earned = 0;
            var reasons = new List<string>();

            if (cities.Contains(candidate.City))
            {
                earned += LocationPoints;
                reasons.Add($"Location: {candidate.City}");
            }

            if (majors.Contains(candidate.Major))
            {
                earned += MajorPoints;
                reasons.Add($"Major: {ToWords(candidate.Major.ToString())}");
            }

            if (wantsGraduate && IsGraduate(candidate.EducationLevel))
            {
                earned += EducationPoints;
                reasons.Add($"Education: {candidate.EducationLevel}");
            }

            foreach (var skill in skills)
            {
                if (candidate.Skills.Contains(skill, StringComparer.OrdinalIgnoreCase))
                {
                    earned += SkillPoints;
                    reasons.Add($"Skill: {skill}");
                }
            }

            scored.Add((candidate, earned, reasons));
        }

        return Rank(scored, requestedPoints);
    }

    private static IReadOnlyList<CandidateMatchResponse> ScoreByKeywords(
        IReadOnlyList<Candidate> candidates,
        List<string> keywords)
    {
        var requestedPoints = keywords.Count * KeywordPoints;
        var scored = new List<(Candidate Candidate, int Earned, List<string> Reasons)>();

        foreach (var candidate in candidates)
        {
            var text = $" {Normalize(CandidateText(candidate))} ";
            var reasons = keywords
                .Where(keyword => text.Contains($" {keyword} ", StringComparison.Ordinal))
                .Select(keyword => $"Keyword: {keyword}")
                .ToList();

            scored.Add((candidate, reasons.Count * KeywordPoints, reasons));
        }

        return Rank(scored, requestedPoints);
    }

    private static IReadOnlyList<CandidateMatchResponse> Rank(
        List<(Candidate Candidate, int Earned, List<string> Reasons)> scored,
        int requestedPoints)
    {
        if (requestedPoints == 0)
        {
            return [];
        }

        return scored
            .Where(s => s.Earned > 0)
            .Select(s => new CandidateMatchResponse(
                s.Candidate,
                (int)Math.Round(s.Earned * 100.0 / requestedPoints, MidpointRounding.AwayFromZero),
                s.Reasons))
            .OrderByDescending(r => r.MatchPercentage)
            .ThenByDescending(r => r.Candidate.YearsOfExperience)
            .ToList();
    }

    // Finds every enum value whose name (or alias) appears as a whole phrase in the prompt.
    private static List<TEnum> FindEnumMentions<TEnum>(
        string padded,
        IReadOnlyDictionary<string, TEnum> aliases) where TEnum : struct, Enum
    {
        var terms = new Dictionary<string, TEnum>();

        foreach (var value in Enum.GetValues<TEnum>())
        {
            terms[Normalize(ToWords(value.ToString()))] = value;
        }

        foreach (var (alias, value) in aliases)
        {
            terms[Normalize(alias)] = value;
        }

        return terms
            .Where(term => padded.Contains($" {term.Key} ", StringComparison.Ordinal))
            .Select(term => term.Value)
            .Distinct()
            .ToList();
    }

    private static bool IsGraduate(string educationLevel) =>
        educationLevel.Contains("Bachelor", StringComparison.OrdinalIgnoreCase) ||
        educationLevel.Contains("Master", StringComparison.OrdinalIgnoreCase);

    private static string CandidateText(Candidate candidate) =>
        string.Join(" ", new[]
        {
            candidate.Name,
            ToWords(candidate.Major.ToString()),
            candidate.City.ToString(),
            candidate.Summary,
            string.Join(" ", candidate.Skills),
        });

    private static string Normalize(string text)
    {
        var lowered = text.ToLowerInvariant().Replace("'", string.Empty).Replace("’", string.Empty);
        var cleaned = Regex.Replace(lowered, @"[^\p{L}\p{N}\s]", " ");
        return Regex.Replace(cleaned, @"\s+", " ").Trim();
    }

    // "ComputerScience" -> "Computer Science"
    private static string ToWords(string pascalCase) =>
        Regex.Replace(pascalCase, "(?<!^)([A-Z])", " $1");
}
