param(
    [string]$WorldAssets,
    [string]$CharacterZip,
    [string]$Engine = "$env:USERPROFILE\Epic Games\UE_5.9"
)
$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$Project = Join-Path $ProjectRoot 'Blackwater.uproject'
$Editor = Join-Path $Engine 'Engine\Binaries\Win64\UnrealEditor.exe'
$Build = Join-Path $Engine 'Engine\Build\BatchFiles\Build.bat'
if (!(Test-Path $Editor) -or !(Test-Path $Build)) { throw "UE 5.9 not found at $Engine; use -Engine with its installed folder." }
if (Get-Process UnrealEditor -ErrorAction SilentlyContinue) { throw 'Close Unreal Editor before rebuilding. Save any unsaved maps first.' }
$MapAsset = '/Game/BlackwaterWorldPort/RecoveryR4/Source_40a5704f/Maps/NativeLooks_world_Dressed'
$MapFile = Join-Path $ProjectRoot 'Content\BlackwaterWorldPort\RecoveryR4\Source_40a5704f\Maps\NativeLooks_world_Dressed.umap'
$HD = Join-Path $ProjectRoot 'Content\BlackwaterCharacterPort\Tanglewraith_HD_Review'
$HDInstalled = (Test-Path (Join-Path $HD 'Mesh\SK_Tanglewraith.uasset')) -and (Test-Path (Join-Path $HD 'Motion\A_Tanglewraith_Walk.uasset')) -and (Test-Path (Join-Path $HD 'Motion\A_Tanglewraith_Run.uasset'))
function Find-SourceFile([string]$Name, [string]$Title) {
    $folders = @((Join-Path $env:USERPROFILE 'Downloads'), (Join-Path $env:USERPROFILE 'Google Drive\My Drive\Meshy'), (Join-Path $ProjectRoot 'SourceAssets'))
    foreach ($drive in Get-PSDrive -PSProvider FileSystem) {
        $folders += Join-Path $drive.Root 'My Drive\Meshy'
        $folders += Join-Path $drive.Root 'My Drive'
    }
    foreach ($folder in $folders) {
        $candidate = Join-Path $folder $Name
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { return $candidate }
    }
    Add-Type -AssemblyName System.Windows.Forms
    $dialog = New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Title = $Title
    $dialog.Filter = 'ZIP archives (*.zip)|*.zip'
    $dialog.InitialDirectory = Join-Path $env:USERPROFILE 'Downloads'
    if ($dialog.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { throw "Missing $Name" }
    return $dialog.FileName
}
if (!(Test-Path $MapFile) -and !$WorldAssets) { $WorldAssets = Find-SourceFile 'Blackwater_UE_World_Assets_R2.zip' 'Select the Blackwater R2 world archive' }
if (!$HDInstalled -and !$CharacterZip) { $CharacterZip = Find-SourceFile 'Meshy_AI_Tanglewraith_20261218_animate.zip' 'Select the Meshy HD character archive' }
if ($WorldAssets) { $env:BW_WORLD_ASSETS = (Resolve-Path -LiteralPath $WorldAssets).Path }
if ($CharacterZip) { $env:BW_CHARACTER_ZIP = (Resolve-Path -LiteralPath $CharacterZip).Path }
Write-Host 'Compiling Blackwater Editor...'
& $Build BlackwaterEditor Win64 Development "-Project=$Project" -WaitMutex
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed. Keep the output for the next fix.' }
if (!(Test-Path $MapFile) -or !$HDInstalled) {
    $Installer = Join-Path $PSScriptRoot 'install_visual_assets.py'
    Write-Host 'Installing the character and world into the Unreal project...'
    $p = Start-Process -FilePath $Editor -ArgumentList @('"' + $Project + '"', '-ExecutePythonScript="' + $Installer + '"', '-Unattended', '-NoSplash') -Wait -PassThru
    if ($p.ExitCode -ne 0) {
        $log = Join-Path $ProjectRoot 'Saved\Logs\Blackwater.log'
        if (!(Test-Path $MapFile) -or !(Test-Path $log) -or !(Select-String -LiteralPath $log -SimpleMatch 'Python script executed successfully' -Quiet)) { throw "Unreal asset installation exited $($p.ExitCode)." }
        Write-Warning "Editor returned $($p.ExitCode) after reporting successful Python execution; generated map exists. Check the log for any engine shutdown warnings."
    }
}
if (!(Test-Path $MapFile)) { throw 'Imported level was not created. See unreal\Saved\Logs\Blackwater.log.' }
foreach ($asset in @('Mesh\SK_Tanglewraith.uasset','Motion\A_Tanglewraith_Walk.uasset','Motion\A_Tanglewraith_Run.uasset')) {
    if (!(Test-Path (Join-Path $HD $asset))) { throw "Character import missing $asset. See Unreal log." }
}
Write-Host 'Opening the integrated Blackwater world. Press Alt+P to play.'
& $Editor $Project $MapAsset
