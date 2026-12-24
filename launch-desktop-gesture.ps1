$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root 'assets\app'
if (-not (Test-Path -LiteralPath $app)) { $app = Join-Path $root 'shiguang-christmas-tree\assets\app' }
$ports = @(8090, 8095, 8096)

function Test-App([string]$u) {
    try {
        $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

# If a local preview is already running, just open it.
foreach ($port in $ports) {
    $u = "http://127.0.0.1:$port/"
    if (Test-App $u) {
        Start-Process $u
        exit 0
    }
}

$candidates = @()
foreach ($name in @('python', 'py', 'python3')) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($cmd) {
        $prefix = @()
        if ($cmd.Source -match '(?i)\\py\.exe$') { $prefix = @('-3') }
        $candidates += ,@($cmd.Source, ($prefix + @('-m', 'http.server', '8090', '--bind', '127.0.0.1', '--directory', $app)))
    }
}
$bundled = 'C:\Users\黄瑞宏\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe'
if (Test-Path -LiteralPath $bundled) {
    $candidates += ,@($bundled, @('-m', 'http.server', '8090', '--bind', '127.0.0.1', '--directory', $app))
}

if (-not (Test-Path -LiteralPath $app)) {
    Write-Host '未找到项目目录：' $app
    Read-Host '按回车退出'
    exit 1
}

foreach ($cand in $candidates) {
    $p = Start-Process -FilePath $cand[0] -ArgumentList $cand[1] -WorkingDirectory $app -WindowStyle Hidden -PassThru
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 300
        if (Test-App 'http://127.0.0.1:8090/') { break }
    }
    if (Test-App 'http://127.0.0.1:8090/') {
        Start-Process 'http://127.0.0.1:8090/'
        exit 0
    }
    if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force }
}

Write-Host '未能启动本地服务器（需要 Python 3 或本机 DSH 运行时）。'
Write-Host '你也可以直接双击 电脑版-拾光圣诞.html 查看离线单文件版（摄像头手势不可用）。'
Read-Host '按回车退出'
exit 1
