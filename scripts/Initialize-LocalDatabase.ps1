$ErrorActionPreference = 'Stop'

$dockerDirectory = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../infrastructure/docker'))
$environmentPath = Join-Path $dockerDirectory '.env'
if (Test-Path -LiteralPath $environmentPath) {
    throw 'infrastructure/docker/.env already exists. Keep its credentials or edit it explicitly; initialization will not overwrite it.'
}

$environmentText = [System.IO.File]::ReadAllText((Join-Path $dockerDirectory '.env.example'))
$random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try {
    foreach ($passwordKey in @('POSTGRES_PASSWORD', 'CATALOG_APP_PASSWORD', 'CATALOG_MIGRATION_PASSWORD')) {
        $passwordBytes = New-Object byte[] 32
        $random.GetBytes($passwordBytes)
        $password = ([System.BitConverter]::ToString($passwordBytes)).Replace('-', '').ToLowerInvariant()
        $environmentText = $environmentText.Replace("$passwordKey=", "$passwordKey=$password")
    }
} finally {
    $random.Dispose()
}

[System.IO.File]::WriteAllText($environmentPath, $environmentText, [System.Text.UTF8Encoding]::new($false))
Write-Output 'Created infrastructure/docker/.env with separate generated local passwords. Values were not displayed.'
Write-Output 'Start PostgreSQL: docker compose -f infrastructure/docker/compose.yaml up -d --wait'
