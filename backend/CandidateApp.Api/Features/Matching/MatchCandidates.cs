using System.Text.RegularExpressions;
using CandidateApp.Api.Data;
using CandidateApp.Api.Domain;
using CandidateApp.Api.Observability;
using Microsoft.Extensions.Options;

namespace CandidateApp.Api.Features.Matching;

// POST /api/candidates/match  { "prompt": "Marketing graduate in Riyadh with social media skills" }
//
// Rule-based and deterministic:
//  1. Normalize the prompt (lowercase, punctuation -> spaces).
//  2. Look for known catalog terms: City, Major, education words, and candidate skills.
//     Each requested item has a point weight; a candidate earns points for each one they match.
//  3. If the prompt has no catalog terms, fall back to keyword matching.
//  4. Score = earned / requested * 100. Drop 0% results, sort by score then experience.
public static class MatchCandidates
{
    public sealed record MatchRequest(string Prompt);

    public sealed record CandidateMatchResponse(
        Candidate Candidate,
        int MatchPercentage,
        IReadOnlyList<string> MatchedReasons,
        IReadOnlyList<string> MatchedSkills);

    private sealed record ScoredCandidate(
        Candidate Candidate, long Earned, List<string> Reasons, IReadOnlyList<string> MatchedSkills);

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

    public static void MapMatchCandidates(this RouteGroupBuilder candidates)
    {
        candidates.MapPost("/match", (
            MatchRequest? request,
            CandidateStore store,
            IOptions<MatchingOptions> weights,
            HttpContext context,
            CancellationToken cancellationToken) =>
        {
            cancellationToken.ThrowIfCancellationRequested();

            if (request is null || string.IsNullOrWhiteSpace(request.Prompt))
            {
                return Results.BadRequest(new { error = "Prompt is required." });
            }

            var matches = Match(request.Prompt, store.Candidates, weights.Value);
            CandidateRequestLoggingMiddleware.SetResultCount(context, matches.Count);
            return Results.Ok(matches);
        });
    }

    internal static IReadOnlyList<CandidateMatchResponse> Match(
        string prompt, IReadOnlyList<Candidate> candidates, MatchingOptions weights)
    {
        var normalized = Normalize(prompt);
        var padded = $" {normalized} ";

        var cities = FindEnumMentions<City>(padded, CityAliases);
        var majors = FindEnumMentions<Major>(padded, MajorAliases);
        var educationLevels = RequestedEducationLevels(padded);
        var skills = candidates
            .SelectMany(c => c.Skills)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Where(skill => padded.Contains($" {Normalize(skill)} ", StringComparison.Ordinal))
            .ToList();

        if (cities.Count > 0 || majors.Count > 0 || educationLevels.Count > 0 || skills.Count > 0)
        {
            return ScoreByCatalog(candidates, cities, majors, educationLevels, skills, weights);
        }

        var keywords = normalized
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(word => !StopWords.Contains(word))
            .Distinct()
            .ToList();

        return ScoreByKeywords(candidates, keywords, weights.KeywordPoints);
    }

    private static IReadOnlyList<CandidateMatchResponse> ScoreByCatalog(
        IReadOnlyList<Candidate> candidates,
        List<City> cities,
        List<Major> majors,
        IReadOnlyList<string> educationLevels,
        List<string> skills,
        MatchingOptions weights)
    {
        var requestedPoints =
            (cities.Count > 0 ? (long)weights.LocationPoints : 0) +
            (majors.Count > 0 ? weights.MajorPoints : 0) +
            (educationLevels.Count > 0 ? weights.EducationPoints : 0) +
            (long)skills.Count * weights.SkillPoints;

        var scored = new List<ScoredCandidate>();

        foreach (var candidate in candidates)
        {
            long earned = 0;
            var reasons = new List<string>();

            if (cities.Contains(candidate.City))
            {
                earned += weights.LocationPoints;
                reasons.Add($"Location: {candidate.City}");
            }

            if (majors.Contains(candidate.Major))
            {
                earned += weights.MajorPoints;
                reasons.Add($"Major: {ToWords(candidate.Major.ToString())}");
            }

            if (educationLevels.Contains(candidate.EducationLevel, StringComparer.OrdinalIgnoreCase))
            {
                earned += weights.EducationPoints;
                reasons.Add($"Education: {candidate.EducationLevel}");
            }

            var matchedSkills = skills
                .Where(skill => candidate.Skills.Contains(skill, StringComparer.OrdinalIgnoreCase))
                .ToList();
            earned += (long)matchedSkills.Count * weights.SkillPoints;
            foreach (var skill in matchedSkills)
            {
                reasons.Add($"Skill: {skill}");
            }

            scored.Add(new(candidate, earned, reasons, matchedSkills));
        }

        return Rank(scored, requestedPoints);
    }

    private static IReadOnlyList<CandidateMatchResponse> ScoreByKeywords(
        IReadOnlyList<Candidate> candidates,
        List<string> keywords,
        int keywordPoints)
    {
        var requestedPoints = (long)keywords.Count * keywordPoints;
        var scored = new List<ScoredCandidate>();

        foreach (var candidate in candidates)
        {
            var text = $" {Normalize(CandidateText(candidate))} ";
            var reasons = keywords
                .Where(keyword => text.Contains($" {keyword} ", StringComparison.Ordinal))
                .Select(keyword => $"Keyword: {keyword}")
                .ToList();

            scored.Add(new(candidate, (long)reasons.Count * keywordPoints, reasons, []));
        }

        return Rank(scored, requestedPoints);
    }

    private static IReadOnlyList<CandidateMatchResponse> Rank(
        List<ScoredCandidate> scored,
        long requestedPoints)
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
                s.Reasons,
                s.MatchedSkills))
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

    private static IReadOnlyList<string> RequestedEducationLevels(string padded)
    {
        var degrees = new List<string>();
        if (padded.Contains(" bachelor ", StringComparison.Ordinal) ||
            padded.Contains(" bachelors ", StringComparison.Ordinal))
        {
            degrees.Add("Bachelor's");
        }

        if (padded.Contains(" master ", StringComparison.Ordinal) ||
            padded.Contains(" masters ", StringComparison.Ordinal))
        {
            degrees.Add("Master's");
        }

        if (degrees.Count == 0 && padded.Contains(" graduate ", StringComparison.Ordinal))
        {
            return ["Bachelor's", "Master's"];
        }

        return degrees;
    }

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
