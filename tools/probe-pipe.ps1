$ErrorActionPreference = 'Continue'
# Probe the executor pipe \\.\pipe\madium
foreach ($pipe in @('madium', 'madium-mcp-bridge')) {
    Write-Output "=== pipe: $pipe ==="
    try {
        $client = New-Object System.IO.Pipes.NamedPipeClientStream('.', $pipe, [System.IO.Pipes.PipeDirection]::InOut)
        $client.Connect(2000)
        Write-Output "CONNECTED to $pipe"
        # Try to read whatever the host sends first (with timeout)
        $buf = New-Object byte[] 512
        $readTask = $client.ReadAsync($buf, 0, 512, [System.Threading.CancellationToken]::None)
        $done = $readTask.Wait(2500)
        if ($done -and $readTask.Result -gt 0) {
            $n = $readTask.Result
            Write-Output "HOST SENT $n bytes: $($buf[0..([Math]::Min($n,32)-1)] | ForEach-Object { $_.ToString('x2') })"
            Write-Output "ASCII: $([System.Text.Encoding]::ASCII.GetString($buf, 0, [Math]::Min($n,64)))"
        } elseif ($done) {
            Write-Output "host closed/returned 0"
        } else {
            Write-Output "no data from host within timeout (pipe accepted connection)"
        }
        $client.Dispose()
    } catch {
        Write-Output "ERROR: $($_.Exception.Message)"
    }
}
