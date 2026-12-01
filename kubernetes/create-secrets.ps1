$ErrorActionPreference = 'Stop'

function ConvertFrom-SecureInput {
    param([Parameter(Mandatory = $true)][Security.SecureString]$Value)

    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToGlobalAllocUnicode($Value)
    try {
        return [Runtime.InteropServices.Marshal]::PtrToStringUni($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeGlobalAllocUnicode($pointer)
    }
}

$namespace = 'task-management'
$database = Read-Host 'Database name [taskmanagement]'
if ([string]::IsNullOrWhiteSpace($database)) { $database = 'taskmanagement' }
$username = Read-Host 'Database username [taskapp]'
if ([string]::IsNullOrWhiteSpace($username)) { $username = 'taskapp' }
$databasePasswordSecure = Read-Host 'Database password (at least 32 URL-safe characters)' -AsSecureString
$secretKeySecure = Read-Host 'JWT signing key (at least 32 characters)' -AsSecureString

$databasePassword = ConvertFrom-SecureInput -Value $databasePasswordSecure
$secretKey = ConvertFrom-SecureInput -Value $secretKeySecure

try {
    if ($database -notmatch '^[A-Za-z0-9_]+$' -or $username -notmatch '^[A-Za-z0-9_]+$') {
        throw 'Database name and username may contain only letters, digits, and underscores.'
    }
    if ($databasePassword.Length -lt 32 -or $databasePassword -notmatch '^[A-Za-z0-9_-]+$') {
        throw 'Database password must be at least 32 URL-safe characters (letters, digits, underscore, hyphen).'
    }
    if ($secretKey.Length -lt 32) {
        throw 'JWT signing key must be at least 32 characters.'
    }

    $values = [ordered]@{
        POSTGRES_DB       = $database
        POSTGRES_USER     = $username
        POSTGRES_PASSWORD = $databasePassword
        SECRET_KEY        = $secretKey
    }
    $encoded = [ordered]@{}
    foreach ($entry in $values.GetEnumerator()) {
        $bytes = [Text.Encoding]::UTF8.GetBytes([string]$entry.Value)
        $encoded[$entry.Key] = [Convert]::ToBase64String($bytes)
        [Array]::Clear($bytes, 0, $bytes.Length)
    }

    $secret = @{
        apiVersion = 'v1'
        kind       = 'Secret'
        metadata   = @{
            name      = 'task-management-secrets'
            namespace = $namespace
        }
        type       = 'Opaque'
        data       = $encoded
    } | ConvertTo-Json -Depth 8 -Compress

    $secret | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) {
        throw "kubectl failed to apply the Secret (exit code $LASTEXITCODE)."
    }
    Write-Host "Secret task-management-secrets created in namespace $namespace."
}
finally {
    $databasePassword = $null
    $secretKey = $null
    $values = $null
    $encoded = $null
    $secret = $null
    $databasePasswordSecure.Dispose()
    $secretKeySecure.Dispose()
}
