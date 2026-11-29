    using CandidateApp.Api.Data;
using CandidateApp.Api.Domain;
using CandidateApp.Api.Features.Matching;
using Xunit;

namespace CandidateApp.Api.Tests;

public sealed class MatchCandidatesTests
{
    private readonly MatchingOptions _weights = new()
    {
        LocationPoints = 30,
        MajorPoints = 30,
        EducationPoints = 10,
        SkillPoints = 20,
        KeywordPoints = 10,
    };

    [Fact]
    public void Match_RanksByScoreThenExperience_AndReturnsReasons()
    {
        var candidates = new CandidateStore().Candidates;

        var matches = MatchCandidates.Match(
            "Marketing graduate in Riyadh with social media and communication skills.",
            candidates, _weights);

        Assert.Equal(new[] { 1, 4, 2, 3 }, matches.Take(4).Select(match => match.Candidate.Id));
        Assert.Equal(new[] { 100, 73, 73, 64 }, matches.Take(4).Select(match => match.MatchPercentage));
        Assert.Equal(
            new[] { "Location: Riyadh", "Major: Marketing", "Education: Bachelor's",
                "Skill: Social Media", "Skill: Communication" },
            matches[0].MatchedReasons);
        Assert.Equal(new[] { "Social Media", "Communication" }, matches[0].MatchedSkills);
    }

    [Fact]
    public void Match_NormalizesTextAndRecognizesAliases()
    {
        Candidate candidate = new(1, "Candidate", Major.BusinessAdministration, City.Khobar,
            "Master's", 3, "", ["Social Media"]);

        var match = Assert.Single(MatchCandidates.Match(
            "BUSINESS ADMIN in Al-Khobar, Master's, with SOCIAL-MEDIA.", [candidate], _weights));

        Assert.Equal(100, match.MatchPercentage);
        Assert.Equal(
            new[] { "Location: Khobar", "Major: Business Administration",
                "Education: Master's", "Skill: Social Media" },
            match.MatchedReasons);
    }

    [Fact]
    public void Match_MasterRequestAwardsEducationPointsOnlyToMasters()
    {
        var matches = MatchCandidates.Match(
            "Computer Science master's graduate", new CandidateStore().Candidates, _weights);

        Assert.Equal(100, matches.Single(match => match.Candidate.Id == 10).MatchPercentage);
        var bachelor = matches.Single(match => match.Candidate.Id == 6);
        Assert.Equal(75, bachelor.MatchPercentage);
        Assert.DoesNotContain(bachelor.MatchedReasons, reason => reason.StartsWith("Education:"));
    }

    [Theory]
    [InlineData("bachelor", 6)]
    [InlineData("master", 10)]
    public void Match_SpecificDegreeGetsEducationPoints(string degree, int expectedCandidateId)
    {
        var matches = MatchCandidates.Match(
            $"Computer Science {degree}", new CandidateStore().Candidates, _weights);

        Assert.Equal(expectedCandidateId, matches[0].Candidate.Id);
        Assert.Equal(100, matches[0].MatchPercentage);
        Assert.Equal(75, matches[1].MatchPercentage);
    }

    [Fact]
    public void Match_UsesConfiguredWeightsAndExcludesNonMatches()
    {
        _weights.LocationPoints = 60;
        var candidates = new CandidateStore().Candidates;

        var matches = MatchCandidates.Match("Marketing in Riyadh", candidates, _weights);

        Assert.Equal(67, matches.Single(match => match.Candidate.Id == 4).MatchPercentage);
        Assert.Equal(33, matches.Single(match => match.Candidate.Id == 2).MatchPercentage);
        Assert.DoesNotContain(matches, match => match.Candidate.Id == 8);
    }

    [Fact]
    public void Match_KeywordFallback_IgnoresStopWordsAndRepeatedWords()
    {
        var candidates = new CandidateStore().Candidates;

        var match = Assert.Single(MatchCandidates.Match(
            "someone experienced with digital ads, digital", candidates, _weights));

        Assert.Equal(8, match.Candidate.Id);
        Assert.Equal(67, match.MatchPercentage);
        Assert.Equal(new[] { "Keyword: digital", "Keyword: ads" }, match.MatchedReasons);
        Assert.Empty(match.MatchedSkills);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("...!")]
    [InlineData("someone with skills")]
    [InlineData("astrophysics")]
    [InlineData("marketingish")]
    public void Match_ReturnsNoResultsWhenThereAreNoMatches(string prompt)
    {
        Assert.Empty(MatchCandidates.Match(prompt, new CandidateStore().Candidates, _weights));
    }

    [Fact]
    public void Match_ReturnsNoResultsForAnEmptyCandidateList()
    {
        Assert.Empty(MatchCandidates.Match("Marketing in Riyadh", [], _weights));
    }
}
