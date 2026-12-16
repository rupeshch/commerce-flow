using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace CatalogService.Infrastructure.Persistence;

public sealed class CatalogDbContextFactory : IDesignTimeDbContextFactory<CatalogDbContext>
{
    public CatalogDbContext CreateDbContext(string[] args)
    {
        var connectionString = CatalogDatabaseConfiguration.ValidateConnectionString(
            Environment.GetEnvironmentVariable("ConnectionStrings__CatalogMigrations"),
            "ConnectionStrings__CatalogMigrations (the Catalog migration role)");
        var options = new DbContextOptionsBuilder<CatalogDbContext>();
        CatalogDatabaseConfiguration.Configure(options, connectionString);
        return new CatalogDbContext(options.Options);
    }
}
