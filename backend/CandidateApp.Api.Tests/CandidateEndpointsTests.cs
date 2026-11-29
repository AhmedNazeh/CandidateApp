using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace CandidateApp.Api.Tests;

public sealed class CandidateEndpointsTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Match_RejectsBlankPrompt()
    {
        using var client = factory.CreateClient();
        using var response = await client.PostAsJsonAsync("/api/candidates/match", new { prompt = " " });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Prompt is required.", body.GetProperty("error").GetString());
    }

    [Theory]
    [InlineData("major", "Unknown major 'invalid'.")]
    [InlineData("location", "Unknown location 'invalid'.")]
    public async Task Search_RejectsUnknownFilter(string filter, string expectedError)
    {
        using var client = factory.CreateClient();
        using var response = await client.GetAsync($"/api/candidates?{filter}=invalid");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(expectedError, body.GetProperty("error").GetString());
    }

    [Fact]
    public async Task Match_ReturnsCandidateScoreReasonsAndMatchedSkills()
    {
        using var client = factory.CreateClient();
        using var response = await client.PostAsJsonAsync("/api/candidates/match",
            new { prompt = "Finance bachelor in Khobar with Excel" });
        response.EnsureSuccessStatusCode();

        var results = await response.Content.ReadFromJsonAsync<JsonElement>();
        var topMatch = results[0];
        var candidate = topMatch.GetProperty("candidate");
        Assert.Equal(7, candidate.GetProperty("id").GetInt32());
        Assert.Equal("Finance", candidate.GetProperty("major").GetString());
        Assert.Equal("Khobar", candidate.GetProperty("city").GetString());
        Assert.Equal(100, topMatch.GetProperty("matchPercentage").GetInt32());
        Assert.Contains(topMatch.GetProperty("matchedReasons").EnumerateArray(),
            reason => reason.GetString() == "Skill: Excel");
        Assert.Equal("Excel", Assert.Single(topMatch.GetProperty("matchedSkills").EnumerateArray()).GetString());
    }

    [Fact]
    public async Task Filters_ReturnsNamesForDropdowns()
    {
        using var client = factory.CreateClient();
        var body = await client.GetFromJsonAsync<JsonElement>("/api/candidates/filters");

        Assert.Contains(body.GetProperty("majors").EnumerateArray(), major => major.GetString() == "ComputerScience");
        Assert.Contains(body.GetProperty("cities").EnumerateArray(), city => city.GetString() == "Riyadh");
    }
}
