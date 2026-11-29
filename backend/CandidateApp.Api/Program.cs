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
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:4200")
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
