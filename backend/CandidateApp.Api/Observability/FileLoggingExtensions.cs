using Serilog;
using Serilog.Extensions.Logging;
using Serilog.Formatting.Json;

namespace CandidateApp.Api.Observability;

internal static class FileLoggingExtensions
{
    public static void AddCandidateFileLogging(this WebApplicationBuilder builder)
    {
        var logFilePath = builder.Configuration["Logging:File:Path"];
        if (string.IsNullOrWhiteSpace(logFilePath))
        {
            return;
        }

        var fileLogger = new LoggerConfiguration()
            .MinimumLevel.Verbose()
            .Enrich.FromLogContext()
            .WriteTo.File(
                new JsonFormatter(),
                Path.GetFullPath(logFilePath, builder.Environment.ContentRootPath),
                rollingInterval: RollingInterval.Day,
                fileSizeLimitBytes: 10 * 1024 * 1024,
                rollOnFileSizeLimit: true,
                retainedFileCountLimit: 14,
                shared: true)
            .CreateLogger();
        builder.Logging.AddProvider(new SerilogLoggerProvider(fileLogger, dispose: true));
    }
}
