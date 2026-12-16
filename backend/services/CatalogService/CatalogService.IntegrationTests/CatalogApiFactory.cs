using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace CatalogService.IntegrationTests;

internal sealed class CatalogApiFactory(
    string environment = "Development",
    string connectionString = "Host=127.0.0.1;Port=1;Database=cf008_database_marker;Username=cf008_user_marker;Password=cf008_password_marker")
    : WebApplicationFactory<Program>
{
    protected override IHost CreateHost(IHostBuilder builder)
    {
        // Supply settings before the minimal-host entry point validates database configuration.
        builder.ConfigureHostConfiguration(configuration =>
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                [HostDefaults.EnvironmentKey] = environment,
                ["ConnectionStrings:CatalogDb"] = connectionString
            }));
        return base.CreateHost(builder);
    }
}
