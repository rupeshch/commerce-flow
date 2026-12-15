using CatalogService.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CatalogService.IntegrationTests;

public class CatalogMigrationsTests
{
    [LocalPostgresFact]
    public async Task AppliesBaselineIdempotentlyAndRuntimeRoleCannotCreateSchemaObjects()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(60));
        var migrationOptions = new DbContextOptionsBuilder<CatalogDbContext>()
            .UseNpgsql(Environment.GetEnvironmentVariable("CATALOG_TEST_MIGRATION_CONNECTION"),
                postgres => postgres.CommandTimeout(10))
            .Options;
        await using var migrator = new CatalogDbContext(migrationOptions);

        await migrator.Database.MigrateAsync(cancellation.Token);
        await migrator.Database.MigrateAsync(cancellation.Token);
        var applied = await migrator.Database.GetAppliedMigrationsAsync(cancellation.Token);
        Assert.Equal(migrator.Database.GetMigrations(), applied);
        Assert.Empty(await migrator.Database.GetPendingMigrationsAsync(cancellation.Token));
        Assert.False(migrator.Database.HasPendingModelChanges());
        Assert.True(await migrator.Database.SqlQueryRaw<bool>(
            "SELECT tableowner = current_user AS \"Value\" FROM pg_tables WHERE schemaname = 'public' AND tablename = '__EFMigrationsHistory'")
            .SingleAsync(cancellation.Token));

        var runtimeOptions = new DbContextOptionsBuilder<CatalogDbContext>()
            .UseNpgsql(Environment.GetEnvironmentVariable("CATALOG_TEST_RUNTIME_CONNECTION"),
                postgres => postgres.CommandTimeout(10))
            .Options;
        await using var runtime = new CatalogDbContext(runtimeOptions);
        Assert.Equal(1, await runtime.Database.SqlQueryRaw<int>("SELECT 1 AS \"Value\"").SingleAsync(cancellation.Token));
        Assert.False(await runtime.Database.SqlQueryRaw<bool>(
            "SELECT has_schema_privilege(current_user, 'public', 'CREATE') AS \"Value\"")
            .SingleAsync(cancellation.Token));
        Assert.False(await runtime.Database.SqlQueryRaw<bool>(
            "SELECT has_database_privilege(current_user, current_database(), 'CREATE') AS \"Value\"")
            .SingleAsync(cancellation.Token));
    }
}

public sealed class LocalPostgresFactAttribute : FactAttribute
{
    public LocalPostgresFactAttribute()
    {
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("CATALOG_TEST_MIGRATION_CONNECTION"))
            || string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("CATALOG_TEST_RUNTIME_CONNECTION")))
        {
            Skip = "Set CATALOG_TEST_MIGRATION_CONNECTION and CATALOG_TEST_RUNTIME_CONNECTION for a provisioned local Catalog database.";
        }
    }
}
