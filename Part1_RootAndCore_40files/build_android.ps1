$ErrorActionPreference = "Stop"

$rootDir = $PSScriptRoot
$androidDir = Join-Path $rootDir "android"
$androidSdk = if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA "Android\Sdk" }
$buildTools = Join-Path $androidSdk "build-tools\36.0.0"
$jbr = "C:\Program Files\Android\Android Studio\jbr"

$env:JAVA_HOME = $jbr
$env:ANDROID_HOME = $androidSdk
$env:ANDROID_SDK_ROOT = $androidSdk
$env:PATH = "$jbr\bin;" + $env:PATH

$java = Join-Path $jbr "bin\java.exe"
$keytool = Join-Path $jbr "bin\keytool.exe"
$jarsigner = Join-Path $jbr "bin\jarsigner.exe"
$apksigner = Join-Path $buildTools "apksigner.bat"
$wrapperJar = Join-Path $androidDir "gradle\wrapper\gradle-wrapper.jar"

$keyPropsPath = Join-Path $androidDir "key.properties"
$storeFileRel = "chibimate-release.keystore"
$keystorePass = $env:CHIBIMATE_KEYSTORE_PASSWORD
$keyAlias = "chibimate"
$keyPass = $env:CHIBIMATE_KEY_PASSWORD

if (Test-Path $keyPropsPath) {
    Get-Content $keyPropsPath | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $idx = $line.IndexOf("=")
            $k = $line.Substring(0, $idx).Trim()
            $v = $line.Substring($idx + 1).Trim()
            if ($k -eq "storeFile" -and $v) { $storeFileRel = $v }
            elseif ($k -eq "storePassword" -and $v) { $keystorePass = $v }
            elseif ($k -eq "keyAlias" -and $v) { $keyAlias = $v }
            elseif ($k -eq "keyPassword" -and $v) { $keyPass = $v }
        }
    }
}
if (-not $keyPass) { $keyPass = $keystorePass }
$keystore = Join-Path (Join-Path $androidDir "app") $storeFileRel
if (-not $keystorePass) {
    throw "Missing signing credentials. Please place android/key.properties (untracked) or set CHIBIMATE_KEYSTORE_PASSWORD."
}

# Automatically read versionName from android/app/build.gradle
$buildGradlePath = Join-Path $androidDir "app\build.gradle"
$appVersion = "1.2.3"
if (Test-Path $buildGradlePath) {
    $gradleContent = Get-Content $buildGradlePath -Raw
    if ($gradleContent -match 'versionName\s+"([^"]+)"') {
        $appVersion = $Matches[1]
    }
}

if (-not (Test-Path $keystore)) {
    Write-Host "===> Generating release keystore for ChibiMate..."
    & $keytool -genkeypair -v -keystore $keystore -alias $keyAlias -keyalg RSA -keysize 2048 -validity 10000 -storepass $keystorePass -keypass $keystorePass -dname "CN=ChibiMate, OU=Mobile, O=ChibiMate, L=City, S=State, C=US"
}

& powershell -ExecutionPolicy Bypass -File (Join-Path $rootDir "generate_icons.ps1")

$releaseBuildsDir = Join-Path $rootDir "release-builds"
$distDir = Join-Path $rootDir "dist-android"
$chengpinName = ([string][char]0x6210 + [string][char]0x54C1)
$chengpinDir1 = Join-Path $rootDir $chengpinName

foreach ($d in @($releaseBuildsDir, $distDir, $chengpinDir1)) {
    try {
        if (-not (Test-Path $d -ErrorAction SilentlyContinue)) {
            New-Item -ItemType Directory -Path $d -Force -ErrorAction SilentlyContinue | Out-Null
        }
    } catch {
        # ignore external permission limitations
    }
}

Write-Host "===> Step 1: Syncing latest dist/ web assets exclusively to android/app/src/main/assets/public/ (eliminating duplicate root assets)..."
$webBuildDir = Join-Path $rootDir "dist"
$assetsDir = Join-Path $androidDir "app\src\main\assets"
$assetsPublicDir = Join-Path $assetsDir "public"
if (Test-Path $assetsDir) {
    Get-ChildItem -Path $assetsDir -Force | Where-Object { $_.Name -ne "capacitor.config.json" -and $_.Name -ne "capacitor.plugins.json" } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
}
New-Item -ItemType Directory -Force -Path $assetsPublicDir | Out-Null
Copy-Item "$webBuildDir\*" $assetsPublicDir -Recurse -Force

Write-Host "===> Step 2: Running Gradle build (assembleRelease, bundleRelease) for v$appVersion..."
Push-Location $androidDir
try {
    & $java "-Dorg.gradle.appname=gradlew" -classpath $wrapperJar org.gradle.wrapper.GradleWrapperMain assembleRelease bundleRelease --no-daemon
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle build failed with exit code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

$releaseApkSrc = Join-Path $androidDir "app\build\outputs\apk\release\app-release.apk"
$releaseAabSrc = Join-Path $androidDir "app\build\outputs\bundle\release\app-release.aab"

$releaseApkName = "ChibiMate-v$appVersion-release.apk"
$releaseAabName = "ChibiMate-v$appVersion-release.aab"

$releaseApkDst = Join-Path $releaseBuildsDir $releaseApkName
$releaseAabDst = Join-Path $releaseBuildsDir $releaseAabName

Copy-Item $releaseApkSrc $releaseApkDst -Force
Copy-Item $releaseAabSrc $releaseAabDst -Force

Write-Host "===> Step 3: Signing & normalizing AAB and APK for Google Play Console..."
& $apksigner sign --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled false --v3-signing-enabled false --v4-signing-enabled false --ks $keystore --ks-key-alias $keyAlias --ks-pass "pass:$keystorePass" --key-pass "pass:$keyPass" $releaseAabDst

$tmpAab = Join-Path $releaseBuildsDir "reordered.aab"
if (Test-Path $tmpAab) { Remove-Item $tmpAab -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$srcZip = [System.IO.Compression.ZipFile]::OpenRead($releaseAabDst)
$dstStream = [System.IO.File]::Create($tmpAab)
$dstZip = New-Object System.IO.Compression.ZipArchive($dstStream, [System.IO.Compression.ZipArchiveMode]::Create)
$firstNames = @("META-INF/MANIFEST.MF", "META-INF/CHIBIMAT.SF", "META-INF/CHIBIMAT.RSA")
$orderedEntries = @()
foreach ($fn in $firstNames) {
    $e = $srcZip.GetEntry($fn)
    if ($e) { $orderedEntries += $e }
}
foreach ($e in $srcZip.Entries) {
    if ($firstNames -notcontains $e.FullName) {
        $orderedEntries += $e
    }
}
foreach ($e in $orderedEntries) {
    $newEntry = $dstZip.CreateEntry($e.FullName, [System.IO.Compression.CompressionLevel]::Optimal)
    $newEntry.LastWriteTime = [System.DateTimeOffset]::new(2025, 1, 1, 0, 0, 0, [System.TimeSpan]::Zero)
    $inS = $e.Open()
    $outS = $newEntry.Open()
    $inS.CopyTo($outS)
    $outS.Close()
    $inS.Close()
}
$dstZip.Dispose()
$dstStream.Close()
$srcZip.Dispose()
Move-Item $tmpAab $releaseAabDst -Force
Copy-Item $releaseAabDst $releaseAabSrc -Force

foreach ($targetFolder in @($distDir, $chengpinDir1)) {
    try {
        if (Test-Path $targetFolder -ErrorAction SilentlyContinue) {
            Copy-Item $releaseApkDst (Join-Path $targetFolder $releaseApkName) -Force -ErrorAction SilentlyContinue
            Copy-Item $releaseAabDst (Join-Path $targetFolder $releaseAabName) -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # ignore external folder sync errors
    }
}

& $apksigner verify --verbose $releaseApkDst
& $jarsigner "-J-Duser.language=en" -verify $releaseAabDst

Write-Host "===> Step 4: Enforcing 'Keep Last 3 Versions Only' & removing redundant debug/duplicate files..."
& powershell -ExecutionPolicy Bypass -File (Join-Path $rootDir "clean_android_builds.ps1") -MaxVersionsToKeep 3

Write-Host "`n========================================================"
Write-Host "CHIBIMATE v$appVersion ANDROID BUILD COMPLETED SUCCESSFULLY!"
Write-Host "--- dist-android/ ---"
Get-ChildItem $distDir | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
Write-Host "--- release-builds/ ---"
Get-ChildItem $releaseBuildsDir | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
Write-Host "========================================================"
