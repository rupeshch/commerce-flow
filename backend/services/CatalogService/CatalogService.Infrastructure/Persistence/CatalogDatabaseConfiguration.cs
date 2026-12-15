using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace CatalogService.Infrastructure.Persistence;

internal static class CatalogDatabaseConfiguration
{
    internal static string ValidateConnectionString(string? value, string configurationKey)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new InvalidOperationException($"Configure {configurationKey} using User Secrets or an environment variable. Never use admin credentials.");
        }

        try
        {
            var settings = new NpgsqlConnectionStringBuilder(value);
            if (string.IsNullOrWhiteSpace(settings.Host) || string.IsNullOrWhiteSpace(settings.Database)
                || string.IsNullOrWhiteSpace(settings.Username))
            {
                throw new InvalidOperationException($"{configurationKey} requires Host, Database and Username.");
            }

            settings.Timeout = 5;
            settings.CommandTimeout = 30;
            settings.IncludeErrorDetail = false;
            settings.LogParameters = false;
            settings.PersistSecurityInfo = false;
            return settings.ConnectionString;
        }
        catch (ArgumentException)
        {
            throw new InvalidOperationException($"{configurationKey} is not a valid Npgsql connection string.");
        }
    }

    internal static void Configure(DbContextOptionsBuilder options, string connectionString)
    {
        options.UseNpgsql(connectionString, postgres =>
        {
            postgres.CommandTimeout(30);
            postgres.MigrationsHistoryTable("__EFMigrationsHistory", "public");
        });
        options.EnableSensitiveDataLogging(false);
        options.EnableDetailedErrors(false);
    }
}
