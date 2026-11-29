using System.Diagnostics;
using Microsoft.AspNetCore.Routing;

namespace CandidateApp.Api.Observability;

internal sealed class LogCandidateRequest;

internal sealed class CandidateRequestLoggingMiddleware(
    RequestDelegate next, ILogger<CandidateRequestLoggingMiddleware> logger)
{
    private static readonly object ResultCountKey = new();

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.GetEndpoint() is not RouteEndpoint endpoint ||
            endpoint.Metadata.GetMetadata<LogCandidateRequest>() is null)
        {
            await next(context);
            return;
        }

        var traceId = Activity.Current?.TraceId.ToString() ?? context.TraceIdentifier;
        using var scope = logger.BeginScope(new Dictionary<string, object> { ["TraceId"] = traceId });
        var start = Stopwatch.GetTimestamp();

        await next(context);

        context.Items.TryGetValue(ResultCountKey, out var resultCount);
        logger.LogInformation(
            "Candidate request {Method} {Route} returned {StatusCode} in {ElapsedMs:F2} ms with {ResultCount} results (trace {TraceId})",
            context.Request.Method, endpoint.RoutePattern.RawText, context.Response.StatusCode,
            Stopwatch.GetElapsedTime(start).TotalMilliseconds, resultCount, traceId);
    }

    public static void SetResultCount(HttpContext context, int count) =>
        context.Items[ResultCountKey] = count;
}
