using CatalogService.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CatalogService.Infrastructure;

public static class Extensions
{
    public static IServiceCollection AddCatalogInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = CatalogDatabaseConfiguration.ValidateConnectionString(
            configuration.GetConnectionString("CatalogDb"), "ConnectionStrings:CatalogDb");

        services.AddDbContext<CatalogDbContext>(options =>
            CatalogDatabaseConfiguration.Configure(options, connectionString));
        return services;
    }
}
