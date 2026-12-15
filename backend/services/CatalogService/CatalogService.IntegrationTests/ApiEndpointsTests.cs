using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace CatalogService.IntegrationTests;

public class ApiEndpointsTests
{
    private const string UnavailableDatabase =
        "Host=127.0.0.1;Port=1;Database=cf008_database_marker;Username=cf008_user_marker;Password=cf008_password_marker";

    [Fact]
    public async Task DevelopmentOpenApiDescribesTheVersionedStatusRoute()
    {
        await using var factory = CreateFactory();
        using var client = CreateClient(factory);
        using var response = await client.GetAsync("/openapi/v1.json");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = document.RootElement;
        Assert.Equal("CommerceFlow Catalog API", root.GetProperty("info").GetProperty("title").GetString());
        Assert.Equal("1.0", root.GetProperty("info").GetProperty("version").GetString());
        var paths = root.GetProperty("paths");
        Assert.True(paths.TryGetProperty("/api/v1/status", out var status));
        Assert.True(status.GetProperty("get").GetProperty("responses").TryGetProperty("200", out _));
        Assert.False(paths.TryGetProperty("/health/live", out _));
        Assert.False(paths.TryGetProperty("/health/ready", out _));
    }

    [Theory]
    [InlineData("/swagger/index.html", "Swagger UI")]
    [InlineData("/swagger/swagger-ui-bundle.js", "SwaggerUIBundle")]
    public async Task DevelopmentServesSwaggerUiAndItsAssets(string path, string expectedContent)
    {
        await using var factory = CreateFactory();
        using var client = CreateClient(factory);
        using var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains(expectedContent, await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task StatusReportsSupportedVersionWithoutQueryingTheDatabase()
    {
        await using var factory = CreateFactory();
        using var client = CreateClient(factory);
        using var response = await client.GetAsync("/api/v1/status");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("1.0", response.Headers.GetValues("api-supported-versions"));
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("Catalog", document.RootElement.GetProperty("service").GetString());
        Assert.Equal("1.0", document.RootElement.GetProperty("apiVersion").GetString());
    }

    [Theory]
    [InlineData("/api/v2/status")]
    [InlineData("/api/status")]
    public async Task UnsupportedOrMissingUrlVersionDoesNotSelectV1(string path)
    {
        await using var factory = CreateFactory();
        using var client = CreateClient(factory);
        using var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task LivenessRemainsHealthyWithAnUnavailableDatabaseAndReadinessIsNotExposed()
    {
        await using var factory = CreateFactory();
        using var client = CreateClient(factory);
        using var ready = await client.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.NotFound, ready.StatusCode);

        using var live = await client.GetAsync("/health/live");
        Assert.Equal(HttpStatusCode.OK, live.StatusCode);
        Assert.Equal("Healthy", await live.Content.ReadAsStringAsync());
        Assert.True(live.Headers.CacheControl?.NoStore);
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Staging")]
    public async Task NonDevelopmentEnvironmentsDoNotExposeDocumentation(string environment)
    {
        await using var factory = CreateFactory(environment);
        using var client = CreateClient(factory);
        foreach (var path in new[] { "/openapi/v1.json", "/swagger/index.html", "/swagger/swagger-ui-bundle.js" })
        {
            using var response = await client.GetAsync(path);
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        using var live = await client.GetAsync("/health/live");
        Assert.Equal(HttpStatusCode.OK, live.StatusCode);
    }

    private static WebApplicationFactory<Program> CreateFactory(string environment = "Development")
    {
        return new CatalogApiFactory(environment);
    }

    private sealed class CatalogApiFactory(string environment) : WebApplicationFactory<Program>
    {
        protected override IHost CreateHost(IHostBuilder builder)
        {
            // Supply settings before the minimal-host entry point validates database configuration.
            builder.ConfigureHostConfiguration(configuration =>
                configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    [HostDefaults.EnvironmentKey] = environment,
                    ["ConnectionStrings:CatalogDb"] = UnavailableDatabase
                }));
            return base.CreateHost(builder);
        }
    }

    private static HttpClient CreateClient(WebApplicationFactory<Program> factory)
    {
        return factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
    }
}

