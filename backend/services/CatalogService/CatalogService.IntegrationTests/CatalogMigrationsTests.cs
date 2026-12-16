using System.Net;
using CatalogService.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CatalogService.IntegrationTests;

[Trait("Category", "Database")]
public class CatalogMigrationsTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task AppliesBaselineIdempotentlyAndRuntimeRoleCannotCreateSchemaObjects()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(60));
        var migrationOptions = new DbContextOptionsBuilder<CatalogDbContext>()
            .UseNpgsql(postgres.MigrationConnection,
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
            .UseNpgsql(postgres.RuntimeConnection,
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
        Assert.Single(await runtime.Database.GetAppliedMigrationsAsync(cancellation.Token));
    }

    [Fact]
    public async Task ApiUsesTheIsolatedDatabaseWithTheRuntimeRole()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromSeconds(30));
        await using var factory = new CatalogApiFactory(connectionString: postgres.RuntimeConnection);
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });

        using var response = await client.GetAsync("/api/v1/status", cancellation.Token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // The skeleton endpoint deliberately does not query PostgreSQL. Exercise
        // its actual DI registration to verify the API's runtime database wiring.
        await using var scope = factory.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<CatalogDbContext>();
        Assert.Equal("catalog_app", await context.Database
            .SqlQueryRaw<string>("SELECT current_user::text AS \"Value\"")
            .SingleAsync(cancellation.Token));
        Assert.Equal(postgres.DatabaseName, await context.Database
            .SqlQueryRaw<string>("SELECT current_database()::text AS \"Value\"")
            .SingleAsync(cancellation.Token));
    }
}
