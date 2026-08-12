# PME Release Script - Build and upload to GitHub Releases
# Usage:
#   .\scripts\release.ps1                    # Build + upload
#   .\scripts\release.ps1 -SkipBuild         # Upload only (skip build)
#   .\scripts\release.ps1 -DryRun            # Preview mode, no actual upload
#   npm run release:build                    # Via npm (build + upload)
#   npm run release:upload                   # Via npm (upload only)

param(
    [switch]$SkipBuild,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$oldEAP = $ErrorActionPreference

# 1. Read version
$pkgJson = Get-Content "$ProjectRoot\package.json" -Raw | ConvertFrom-Json
$Version = $pkgJson.version
$Tag = "v$Version"
$Repo = "xujh1969/PME"

Write-Host "====== PME Release Script ======" -ForegroundColor Cyan
Write-Host "  Version: $Version" -ForegroundColor White
Write-Host "  Tag:     $Tag" -ForegroundColor White
Write-Host "  Repo:    $Repo" -ForegroundColor White
Write-Host ""

# 2. Build
if (-not $SkipBuild) {
    Write-Host "[1/3] Building PME..." -ForegroundColor Yellow
    Push-Location $ProjectRoot
    try {
        npm run tauri:build
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Build failed!" -ForegroundColor Red
            exit 1
        }
    } finally {
        Pop-Location
    }
    Write-Host "Build done." -ForegroundColor Green
} else {
    Write-Host "[1/3] Skip build (-SkipBuild)" -ForegroundColor Yellow
}

# 3. Collect build artifacts
$BundleDir = "$ProjectRoot\src-tauri\target\release\bundle"
$NsisFile = Get-ChildItem "$BundleDir\nsis\PME_${Version}_x64-setup.exe" -ErrorAction SilentlyContinue
$MsiFile = Get-ChildItem "$BundleDir\msi\PME_${Version}_x64_en-US.msi" -ErrorAction SilentlyContinue

$Assets = @()
if ($NsisFile) { $Assets += $NsisFile.FullName }
if ($MsiFile)  { $Assets += $MsiFile.FullName }

if ($Assets.Count -eq 0) {
    Write-Host "No build artifacts found! Run npm run tauri:build first." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "[2/3] Files to upload:" -ForegroundColor Yellow
foreach ($f in $Assets) {
    $fileSize = [math]::Round((Get-Item $f).Length / 1MB, 2)
    $fileName = Split-Path $f -Leaf
    Write-Host "  $fileName ($fileSize MB)" -ForegroundColor White
}

# 4. Upload to GitHub Releases
Write-Host ""
Write-Host "[3/3] Uploading to GitHub Releases..." -ForegroundColor Yellow

if ($DryRun) {
    Write-Host "[DryRun] Preview mode, would execute:" -ForegroundColor Magenta
    Write-Host "  # Ensure release exists for tag $Tag" -ForegroundColor Magenta
    $assetArgs = ($Assets | ForEach-Object { "`"$_`"" }) -join ", "
    Write-Host "  gh release upload $Tag --repo $Repo --clobber $assetArgs" -ForegroundColor Magenta
    Write-Host "[DryRun] Done, no actual upload." -ForegroundColor Magenta
    exit 0
}

# Check gh CLI
$ghCmd = Get-Command gh -ErrorAction SilentlyContinue
if (-not $ghCmd) {
    Write-Host "Error: gh CLI not found. Install from: https://cli.github.com/" -ForegroundColor Red
    exit 1
}

# Check auth
$ErrorActionPreference = "Continue"
$null = gh auth status 2>&1 | Out-Null
$authOk = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $oldEAP
if (-not $authOk) {
    Write-Host "Error: gh not logged in. Run: gh auth login" -ForegroundColor Red
    exit 1
}

# Ensure release exists (create if not)
$ErrorActionPreference = "Continue"
$null = gh release view $Tag --repo $Repo --json tagName 2>$null
$releaseExists = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $oldEAP

if (-not $releaseExists) {
    Write-Host "  Creating new release $Tag..." -ForegroundColor Gray
    $ErrorActionPreference = "Continue"
    $null = gh release create $Tag --repo $Repo --title "PME $Version" 2>&1
    $createOk = ($LASTEXITCODE -eq 0)
    $ErrorActionPreference = $oldEAP
    if (-not $createOk) {
        Write-Host "Failed to create release!" -ForegroundColor Red
        exit 1
    }
}

# Upload assets with --clobber to overwrite same-named files
$ErrorActionPreference = "Continue"
$ghUploadArgs = @(
    "release", "upload", $Tag,
    "--repo", $Repo,
    "--clobber"
)
$ghUploadArgs += $Assets
& gh @ghUploadArgs
$uploadOk = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $oldEAP

if (-not $uploadOk) {
    Write-Host "Upload failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "====== Release done! ======" -ForegroundColor Green
Write-Host "  Version: $Version" -ForegroundColor White
Write-Host "  URL:     https://github.com/$Repo/releases/tag/$Tag" -ForegroundColor White
Write-Host ""