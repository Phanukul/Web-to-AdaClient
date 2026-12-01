$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$bundle = Join-Path $root 'artifacts\pos6-workshop-v3'
$exe = Join-Path $root 'tauri-shell\src-tauri\target\debug\drawer-bridge-workshop.exe'
if (-not (Test-Path -LiteralPath $exe)) { throw 'Build Tauri before packaging' }
foreach ($dir in @('runtime','AdaClient.App\publish','ada-gateway\dist','ada-gateway\data','Docs')) {
    New-Item -ItemType Directory -Path (Join-Path $bundle $dir) -Force | Out-Null
}
Copy-Item -LiteralPath $exe -Destination (Join-Path $bundle 'POS6-Workshop.exe') -Force
Copy-Item -LiteralPath (Join-Path $root 'hardware-config.json') -Destination $bundle -Force
Copy-Item -LiteralPath (Join-Path $root 'ada-gateway\dist\main.runtime.cjs') -Destination (Join-Path $bundle 'ada-gateway\dist') -Force
Copy-Item -LiteralPath (Join-Path $root 'ada-gateway\data\ej-mock.json') -Destination (Join-Path $bundle 'ada-gateway\data') -Force
Copy-Item -Path (Join-Path $root 'AdaClient.App\publish\*') -Destination (Join-Path $bundle 'AdaClient.App\publish') -Recurse -Force
Copy-Item -LiteralPath (Get-Command node.exe).Source -Destination (Join-Path $bundle 'runtime\node.exe') -Force
Copy-Item -LiteralPath (Join-Path $root 'README.md') -Destination $bundle -Force
Copy-Item -LiteralPath (Join-Path $root 'Docs\drawer-workshop-architecture.html') -Destination (Join-Path $bundle 'Docs') -Force
Copy-Item -LiteralPath (Join-Path $root 'Docs\pos6-source-manifest.json') -Destination (Join-Path $bundle 'Docs') -Force
@'
POS6 Workshop v3 — Drawer + POS JSON EJ + web JSON EJ
1. Close the old POS workshop.
2. Extract the entire ZIP into a NEW folder. Keep runtime/, AdaClient.App/, ada-gateway/ and hardware-config.json.
3. Start POS6-Workshop.exe on the POS. Gateway and AdaClient start automatically.
4. Restart npm.cmd run dev:web on the developer PC (172.16.100.91).
5. Click either in the POS app or http://localhost:1421 on the developer PC.
6. POS must allow private LAN TCP 1422. The developer relay targets 172.16.100.19:1422.
7. WebView2 Runtime and the Windows printer queue in hardware-config.json are required.
8. Original EJ button: ada-gateway/data/ej-mock.json on POS. New web EJ button: JSON from developer web. Both TEST ONLY.
Read README.md and Docs/drawer-workshop-architecture.html for architecture and differences from full POS6.
Never distribute hardware-config.json tokens publicly.
'@ | Set-Content -LiteralPath (Join-Path $bundle 'START-HERE.txt') -Encoding utf8
Compress-Archive -Path (Join-Path $bundle '*') -DestinationPath (Join-Path $root 'artifacts\pos6-workshop-v3.zip') -Force
Get-Item -LiteralPath (Join-Path $root 'artifacts\pos6-workshop-v3.zip') | Select-Object FullName,Length
