param(
    [int]$MaxVersionsToKeep = 3,
    [switch]$RemoveDuplicateV120 = $false
)

$ErrorActionPreference = "Stop"
$rootDir = $PSScriptRoot
$chengpinName = ([string][char]0x6210 + [string][char]0x54C1)

$targetDirs = @(
    (Join-Path $rootDir "dist-android"),
    (Join-Path $rootDir "release-builds"),
    (Join-Path $rootDir $chengpinName)
)

function Get-ParsedSemanticVersion([string]$fileName) {
    if ($fileName -match 'v(\d+\.\d+\.\d+)') {
        try {
            return [version]$Matches[1]
        } catch {
            return [version]"0.0.0"
        }
    }
    return [version]"0.0.0"
}

foreach ($dir in $targetDirs) {
    if (-not (Test-Path $dir)) { continue }

    # 1. Remove -debug.apk, temporary files, and duplicate unversioned app-release.apk / app-release.aab
    Get-ChildItem -Path $dir -File | Where-Object {
        $_.Name -like "*-debug.apk" -or
        $_.Name -in @("app-release.apk", "app-release.aab", "app-debug.apk", "reordered.aab") -or
        ($RemoveDuplicateV120 -and $_.Name -like "ChibiMate-v1.2.0-*")
    } | ForEach-Object {
        Write-Host "[Clean] Removing redundant file: $($_.FullName)"
        Remove-Item $_.FullName -Force
    }

    # 2. For versioned -release.apk and -release.aab, sort descending by LastWriteTime & version, keep only last 3 builds
    foreach ($ext in @("apk", "aab")) {
        $versionedFiles = @(Get-ChildItem -Path $dir -Filter "ChibiMate-v*-release.$ext" -File |
            Sort-Object -Property @{
                Expression = { $_.LastWriteTime }
                Descending = $true
            }, @{
                Expression = { Get-ParsedSemanticVersion $_.Name }
                Descending = $true
            })

        if ($versionedFiles.Count -gt $MaxVersionsToKeep) {
            $toDelete = $versionedFiles | Select-Object -Skip $MaxVersionsToKeep
            foreach ($oldFile in $toDelete) {
                Write-Host "[Retention] Removing old $ext beyond last $MaxVersionsToKeep versions: $($oldFile.FullName)"
                Remove-Item $oldFile.FullName -Force
            }
        }
    }
}

Write-Host "===> Android build directories cleaned (Kept at most last $MaxVersionsToKeep versions per folder)."
