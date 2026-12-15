param(
    [Parameter(Mandatory)]
    [ValidatePattern('^[A-Za-z][A-Za-z0-9]*$')]
    [string]$Service
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$projectName = "${Service}Service.Infrastructure"
$project = Join-Path $root "backend/services/${Service}Service/$projectName/$projectName.csproj"
if (-not (Test-Path -LiteralPath $project -PathType Leaf)) {
    throw "Migration project not found: $project"
}

$envFile = Join-Path $root 'infrastructure/docker/.env'
if (-not (Test-Path -LiteralPath $envFile -PathType Leaf)) {
    throw 'Provision the local PostgreSQL database with CF-004 first. Its infrastructure/docker/.env file is required.'
}

# Let Compose interpret quoting, interpolation and defaults just as it does at startup.
# Reading configuration works even in a checkout without the CF-004 Compose file.
$settingsTemplate = @'
services:
  migration:
    image: scratch
    environment:
      Port: ${POSTGRES_PORT:-5433}
      Database: ${PREFIX_DB:-default_db}
      Username: ${PREFIX_MIGRATION_USER:?Missing PREFIX_MIGRATION_USER}
      Password: ${PREFIX_MIGRATION_PASSWORD:?Missing PREFIX_MIGRATION_PASSWORD}
'@
$settingsTemplate = $settingsTemplate.Replace('PREFIX', $Service.ToUpperInvariant()).Replace('default_db', ($Service.ToLowerInvariant() + '_db'))
$connectionKey = "ConnectionStrings__${Service}Migrations"
$previousConnection = [Environment]::GetEnvironmentVariable($connectionKey)
Push-Location $root
try {
    $config = $settingsTemplate | docker compose --env-file $envFile -f - config --format json
    if ($LASTEXITCODE -ne 0) { throw 'Could not read local migration settings with Docker Compose.' }
    $settings = ($config -join "`n" | ConvertFrom-Json).services.migration.environment
    $connection = [System.Data.Common.DbConnectionStringBuilder]::new()
    $connection['Host'] = '127.0.0.1'
    foreach ($key in 'Port', 'Database', 'Username', 'Password') {
        $connection[$key] = $settings.$key
    }
    [Environment]::SetEnvironmentVariable($connectionKey, $connection.ConnectionString)
    dotnet ef database update --project $project --startup-project $project --configuration Release
    if ($LASTEXITCODE -ne 0) { throw "$Service migration failed. See the EF output above." }
} finally {
    [Environment]::SetEnvironmentVariable($connectionKey, $previousConnection)
    Pop-Location
}
