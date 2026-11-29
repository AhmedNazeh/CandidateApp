using CandidateApp.Api.Observability;
using CandidateApp.Api.Startup;

var builder = WebApplication.CreateBuilder(args);

builder.AddCandidateFileLogging();
builder.AddCandidateApiServices();

var app = builder.Build();

app.UseCandidateApiPipeline();
app.MapCandidateEndpoints();
app.Run();

public partial class Program;
