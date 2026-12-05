# Microsoft Store Local Testing (Windows)

This documents the verified local workflow for building and sideloading an EncodeX APPX on Windows.

## Prerequisites

- Windows 10/11 with Developer Mode enabled (`Settings -> System -> For developers`).
- Windows SDK installed (provides `makeappx.exe` and `signtool.exe`). Example:
  - `C:\Program Files (x86)\Windows Kits\10\bin\10.0.28000.0\x64\signtool.exe`
  - `C:\Program Files (x86)\Windows Kits\10\bin\10.0.28000.0\x64\makeappx.exe`
- Node dependencies installed (`npm ci`).

## 1) Build the unsigned Store package

Use a fresh positive `BUILD_NUMBER` (4th APPX version field).

```powershell
$env:BUILD_NUMBER = "12"
npm run dist:store
```

Output (unsigned, real Partner Center identity/publisher from `package.json`):

- `release\EncodeX-<version>-x64.appx` (example: `release\EncodeX-1.0.0-beta.11-x64.appx`)

This artifact is the right shape for Store submission, but it is **not** sideload-installable until signed.

## 2) Create/install a local test signing certificate

`scripts/gen-store-test-cert.mjs` requires Windows PowerShell and `STORE_TEST_CERT_PASSWORD`.

```powershell
$env:STORE_TEST_CERT_PASSWORD = "use-a-strong-local-password"
npm run gen:store-test-cert -- --publisher "CN=EncodeX Test Publisher"
```

Outputs:

- `certs\store-test-cert.pfx`
- `certs\store-test-cert.cer`

The script imports the cert into `CurrentUser\TrustedPeople`. For APPX sideloading, also trust it machine-wide (elevated shell):

```powershell
# Run as Administrator
certutil -addstore TrustedPeople "C:\Users\sande\OneDrive\Desktop\opensource\EncodeX\certs\store-test-cert.cer"
```

If `Import-Certificate` into `Cert:\LocalMachine\TrustedPeople` fails with `The request is not supported`, use `certutil` as above.

## 3) Make a sideloadable test APPX

The Store package identity/publisher must match Partner Center for real submissions. For local sideload testing, repack the unsigned APPX with a test publisher that matches the local cert.

```powershell
$version = "1.0.0-beta.11"   # match package.json version
$build = "12"
$makeappx = "C:\Program Files (x86)\Windows Kits\10\bin\10.0.28000.0\x64\makeappx.exe"
$signtool = "C:\Program Files (x86)\Windows Kits\10\bin\10.0.28000.0\x64\signtool.exe"
$unsigned = "release\EncodeX-$version-x64.appx"
$work = "release\_local-sideload"
$out = "release\EncodeX-$version-x64-local-sideload.appx"

# Expand unsigned APPX (copy+expand because .appx is zip content)
Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
Copy-Item $unsigned "release\_tmp-store.zip" -Force
Expand-Archive -LiteralPath "release\_tmp-store.zip" -DestinationPath $work -Force
Remove-Item "release\_tmp-store.zip" -Force
Remove-Item "$work\AppxBlockMap.xml","$work\AppxSignature.p7x" -ErrorAction SilentlyContinue

# Replace publisher for local test cert
$manifest = Get-Content "$work\AppxManifest.xml" -Raw
$manifest = $manifest.Replace('Publisher="CN=635BAB0A-5264-4464-953A-A52AB92786B4"', 'Publisher="CN=EncodeX Test Publisher"')
Set-Content -LiteralPath "$work\AppxManifest.xml" -Value $manifest -Encoding utf8

# Repack + sign
Remove-Item -Force $out -ErrorAction SilentlyContinue
& $makeappx pack /d $work /p $out /o
& $signtool sign /fd SHA256 /a /f certs\store-test-cert.pfx /p $env:STORE_TEST_CERT_PASSWORD $out
```

Notes:
- Keep the Store-identity unsigned package separate; do not upload the test-publisher package to Partner Center.
- The repack/sign workaround avoids a local `makepri.exe` crash seen when rebuilding APPX via electron-builder with overridden APPX publisher config.

## 4) Install

```powershell
Add-AppxPackage "C:\Users\sande\OneDrive\Desktop\opensource\EncodeX\release\EncodeX-1.0.0-beta.11-x64-local-sideload.appx"
```

If install fails with `0x800B0109` ("root certificate ... must be trusted"), trust `certs\store-test-cert.cer` in `LocalMachine\TrustedPeople` (elevated `certutil` command above) and retry.

## 5) Cleanup

```powershell
Remove-Item -Recurse -Force release\_local-sideload -ErrorAction SilentlyContinue
```

Do not commit `certs/` or generated `release/*.appx` artifacts.
