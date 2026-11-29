using System.Text.Json.Serialization;
using CandidateApp.Api.Data;
using Swashbuckle.AspNetCore.SwaggerUI;
using CandidateApp.Api.Features.Candidates;
using CandidateApp.Api.Features.Matching;

var builder = WebApplication.CreateBuilder(args);

// Enums travel as names ("Riyadh"), not numbers (0).
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddOpenApi();
builder.Services.AddSingleton<CandidateStore>();
builder.Services.AddOptions<MatchingOptions>()
    .BindConfiguration(MatchingOptions.SectionName)
    .Validate(weights => weights.LocationPoints > 0 &&
        weights.MajorPoints > 0 &&
        weights.EducationPoints > 0 &&
        weights.SkillPoints > 0 &&
        weights.KeywordPoints > 0, "All matching weights must be positive.")
    .ValidateOnStart();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Swagger UI at /swagger, reading the built-in OpenAPI document.
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/openapi/v1.json", "CandidateApp API v1"));
}

app.UseCors();

app.MapSearchCandidates();
app.MapGetCandidateFilters();
app.MapMatchCandidates();

app.Run();

public partial class Program;
