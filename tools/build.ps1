# Builds the upload folder "dist" with ONLY the public website files.
# docs/, screenshots/, tools/ and .claude/ are never copied.
# Usage:  powershell -ExecutionPolicy Bypass -File tools/build.ps1
#         powershell -ExecutionPolicy Bypass -File tools/build.ps1 -Domain https://verdant-restaurant-xi.vercel.app
# Live site: Vercel deploys dist/ automatically on every push to GitHub (main branch).
param([string]$Domain = '')

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'

if (Test-Path $dist) { Remove-Item $dist -Recurse -Force }
New-Item -ItemType Directory -Path $dist | Out-Null

# Public files only
Get-ChildItem $root -File | Where-Object { $_.Extension -eq '.html' -or $_.Name -in @('robots.txt', 'sitemap.xml', '_headers', 'vercel.json') } |
  ForEach-Object { Copy-Item $_.FullName $dist }
Copy-Item (Join-Path $root 'assets') (Join-Path $dist 'assets') -Recurse

# Optional: put the real site address in place of the www.example.com placeholder
if ($Domain) {
  $Domain = $Domain.TrimEnd('/')
  if ($Domain -notmatch '^https://[a-z0-9.-]+$') { throw "Domain must look like https://my-site.vercel.app" }
  Get-ChildItem $dist -File | Where-Object { $_.Extension -in @('.html', '.xml', '.txt') } | ForEach-Object {
    $c = [IO.File]::ReadAllText($_.FullName)
    $n = $c.Replace('https://www.example.com', $Domain)
    if ($n -ne $c) { [IO.File]::WriteAllText($_.FullName, $n, (New-Object Text.UTF8Encoding $false)) }
  }
}

$files = Get-ChildItem $dist -Recurse -File
$left = ($files | Where-Object { $_.Extension -in @('.html', '.xml', '.txt') } | Select-String -Pattern 'https://www.example.com' -SimpleMatch).Count
"dist ready: {0} files, {1:N0} KB" -f $files.Count, (($files | Measure-Object Length -Sum).Sum / 1KB)
if ($left) { "Note: www.example.com still appears $left times (run again with -Domain when the address is known)" }
