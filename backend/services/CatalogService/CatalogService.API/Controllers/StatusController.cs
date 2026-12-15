using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;

namespace CatalogService.API.Controllers;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/status")]
public sealed class StatusController : ControllerBase
{
    /// <summary>Returns the Catalog service identity and API version, without querying dependencies.</summary>
    [HttpGet]
    [ProducesResponseType<ServiceStatusResponse>(StatusCodes.Status200OK)]
    public ActionResult<ServiceStatusResponse> Get()
    {
        return Ok(new ServiceStatusResponse("Catalog", "1.0"));
    }
}

public sealed record ServiceStatusResponse(string Service, string ApiVersion);
