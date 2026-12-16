using CatalogService.Infrastructure;
using CatalogService.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace CatalogService.UnitTests;

public class PersistenceConfigurationTests
{
    [Theory]
    [InlineData(null, "Configure ConnectionStrings:CatalogDb")]
    [InlineData("", "Configure ConnectionStrings:CatalogDb")]
    [InlineData("Host=localhost;Password=secret-marker", "requires Host, Database and Username")]
    [InlineData("Host=localhost;Port=secret-marker", "not a valid Npgsql connection string")]
    public void RejectsInvalidRuntimeConfigurationWithoutExposingValues(string? connectionString, string expectedMessage)
    {
        using var configuration = CreateConfiguration(connectionString);
        var error = Assert.Throws<InvalidOperationException>(() =>
            new ServiceCollection().AddCatalogInfrastructure(configuration));

        Assert.Contains(expectedMessage, error.Message);
        Assert.DoesNotContain("secret-marker", error.ToString());
        Assert.Null(error.InnerException);
    }

    [Fact]
    public void RegistersScopedPostgresContextWithSafeSettingsAndNoBusinessEntities()
    {
        using var configuration = CreateConfiguration(
            "Host=localhost;Database=catalog_db;Username=catalog_app;Password=test-only;Timeout=0;Command Timeout=0;Include Error Detail=true;Log Parameters=true");
        var services = new ServiceCollection().AddCatalogInfrastructure(configuration);
        using var provider = services.BuildServiceProvider(new ServiceProviderOptions { ValidateScopes = true });
        using var firstScope = provider.CreateScope();
        using var secondScope = provider.CreateScope();
        var context = firstScope.ServiceProvider.GetRequiredService<CatalogDbContext>();

        Assert.Same(context, firstScope.ServiceProvider.GetRequiredService<CatalogDbContext>());
        Assert.NotSame(context, secondScope.ServiceProvider.GetRequiredService<CatalogDbContext>());
        Assert.Equal("Npgsql.EntityFrameworkCore.PostgreSQL", context.Database.ProviderName);
        Assert.Empty(context.Model.GetEntityTypes());
        Assert.Equal("public", context.Model.GetDefaultSchema());
        Assert.False(context.Database.HasPendingModelChanges());
        Assert.Single(context.Database.GetMigrations());
        var settings = new NpgsqlConnectionStringBuilder(context.Database.GetConnectionString());
        Assert.Equal(5, settings.Timeout);
        Assert.Equal(30, settings.CommandTimeout);
        Assert.False(settings.IncludeErrorDetail);
        Assert.False(settings.LogParameters);
        Assert.False(context.GetService<IDbContextOptions>().FindExtension<CoreOptionsExtension>()!.IsSensitiveDataLoggingEnabled);
    }

    [Fact]
    public void DesignTimeFactoryRequiresDedicatedMigrationConfiguration()
    {
        const string key = "ConnectionStrings__CatalogMigrations";
        var original = Environment.GetEnvironmentVariable(key);
        try
        {
            Environment.SetEnvironmentVariable(key, null);
            var factory = new CatalogDbContextFactory();
            var error = Assert.Throws<InvalidOperationException>(() => factory.CreateDbContext([]));
            Assert.Contains(key, error.Message);

            Environment.SetEnvironmentVariable(key, "Host=localhost;Database=catalog_db;Username=catalog_migrator;Password=test-only");
            using var context = factory.CreateDbContext([]);
            var settings = new NpgsqlConnectionStringBuilder(context.Database.GetConnectionString());
            Assert.Equal("catalog_migrator", settings.Username);
        }
        finally
        {
            Environment.SetEnvironmentVariable(key, original);
        }
    }

    private static ConfigurationManager CreateConfiguration(string? connectionString)
    {
        var configuration = new ConfigurationManager();
        configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:CatalogDb"] = connectionString
        });
        return configuration;
    }
}
