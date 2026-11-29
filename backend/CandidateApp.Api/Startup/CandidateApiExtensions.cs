using System.Text.Json.Serialization;
using CandidateApp.Api.Data;
using CandidateApp.Api.Features.Candidates;
using CandidateApp.Api.Features.Matching;
using CandidateApp.Api.Observability;

namespace CandidateApp.Api.Startup;

internal static class CandidateApiExtensions
{
    public static void AddCandidateApiServices(this WebApplicationBuilder builder)
    {
        // Serialize enum names such as "Riyadh" as strings.
        builder.Services.ConfigureHttpJsonOptions(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

        builder.Services.AddOpenApi();
        builder.Services.AddProblemDetails();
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
    }

    public static void UseCandidateApiPipeline(this WebApplication app)
    {
        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
            app.UseSwaggerUI(options =>
                options.SwaggerEndpoint("/openapi/v1.json", "CandidateApp API v1"));
        }

        app.UseRouting();
        app.UseMiddleware<CandidateRequestLoggingMiddleware>();
        app.UseExceptionHandler(new ExceptionHandlerOptions
        {
            StatusCodeSelector = error => error is BadHttpRequestException badRequest
                ? badRequest.StatusCode
                : StatusCodes.Status500InternalServerError,
        });
        app.UseCors();
    }

    public static void MapCandidateEndpoints(this WebApplication app)
    {
        var candidates = app.MapGroup("/api/candidates").WithMetadata(new LogCandidateRequest());
        candidates.MapSearchCandidates();
        candidates.MapGetCandidateFilters();
        candidates.MapMatchCandidates();
    }
}
