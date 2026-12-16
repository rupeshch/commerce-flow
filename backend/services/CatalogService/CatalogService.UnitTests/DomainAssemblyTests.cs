using System.Reflection;

namespace CatalogService.UnitTests;

public class DomainAssemblyTests
{
    [Fact]
    public void DomainDependsOnlyOnTheBaseClassLibrary()
    {
        // Domain is intentionally empty in Sprint 0. Guard its boundary until
        // feature tickets introduce business types and invariant tests.
        var domain = Assembly.Load("CatalogService.Domain");

        Assert.All(domain.GetReferencedAssemblies(), reference =>
            Assert.True(reference.Name is "System.Runtime" or "netstandard"
                || reference.Name!.StartsWith("System.", StringComparison.Ordinal),
                $"Domain must remain independent, but references {reference.Name}."));
    }
}
