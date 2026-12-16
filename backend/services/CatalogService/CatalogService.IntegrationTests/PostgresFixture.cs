using DotNet.Testcontainers.Builders;
using Npgsql;
using Testcontainers.PostgreSql;

namespace CatalogService.IntegrationTests;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly string _runtimePassword = Guid.NewGuid().ToString("N");
    private readonly string _migrationPassword = Guid.NewGuid().ToString("N");
    private readonly PostgreSqlContainer _container;

    public PostgresFixture()
    {
        _container = new PostgreSqlBuilder("postgres:18.7-alpine3.25")
            .WithDatabase(DatabaseName)
            .WithUsername("test_admin")
            .WithPassword(Guid.NewGuid().ToString("N"))
            .WithEnvironment("POSTGRES_INITDB_ARGS", "--auth-host=scram-sha-256")
            .WithEnvironment("POSTGRES_HOST_AUTH_METHOD", "scram-sha-256")
            .WithEnvironment("CATALOG_APP_USER", "catalog_app")
            .WithEnvironment("CATALOG_APP_PASSWORD", _runtimePassword)
            .WithEnvironment("CATALOG_MIGRATION_USER", "catalog_migrator")
            .WithEnvironment("CATALOG_MIGRATION_PASSWORD", _migrationPassword)
            // Exercise the same role provisioning as local development, on a fresh database.
            .WithResourceMapping(FilePath.Of(Path.Combine(AppContext.BaseDirectory, "Database", "init-catalog.sh")),
                FilePath.Of("/docker-entrypoint-initdb.d/10-init-catalog.sh"))
            .WithCommand("-c", "shared_buffers=64MB", "-c", "max_connections=30")
            .WithCreateParameterModifier(parameters =>
            {
                parameters.HostConfig ??= new();
                parameters.HostConfig.Memory = 512 * 1024 * 1024;
                parameters.HostConfig.NanoCPUs = 1_000_000_000;
                parameters.HostConfig.ShmSize = 128 * 1024 * 1024;
            })
            .Build();
    }

    public string DatabaseName { get; } = $"catalog_tests_{Guid.NewGuid():N}";
    public string RuntimeConnection => CreateConnectionString("catalog_app", _runtimePassword);
    public string MigrationConnection => CreateConnectionString("catalog_migrator", _migrationPassword);

    public async Task InitializeAsync()
    {
        using var cancellation = new CancellationTokenSource(TimeSpan.FromMinutes(3));
        try
        {
            await _container.StartAsync(cancellation.Token);
        }
        catch
        {
            await _container.DisposeAsync();
            throw;
        }
    }

    public Task DisposeAsync() => _container.DisposeAsync().AsTask();

    private string CreateConnectionString(string username, string password) =>
        new NpgsqlConnectionStringBuilder(_container.GetConnectionString())
        {
            Username = username,
            Password = password,
            Timeout = 5,
            CommandTimeout = 10,
            Pooling = false,
            IncludeErrorDetail = false,
            LogParameters = false
        }.ConnectionString;
}
