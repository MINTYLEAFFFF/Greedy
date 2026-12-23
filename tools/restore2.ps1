Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W7 {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SwitchToThisWindow(IntPtr h, bool alt);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowLong(IntPtr h, int idx);
}
"@
$h = [IntPtr]265058
"style=0x$([W7]::GetWindowLong($h,-16).ToString('X8'))  iconic=$([W7]::IsIconic($h))"

# Method 1: SW_RESTORE
[W7]::ShowWindow($h, 9) | Out-Null
Start-Sleep -Milliseconds 600
"after SW_RESTORE iconic=$([W7]::IsIconic($h))"

# Method 2: minimize then restore
if ([W7]::IsIconic($h)) {
  [W7]::ShowWindow($h, 6) | Out-Null  # SW_MINIMIZE
  Start-Sleep -Milliseconds 300
  [W7]::ShowWindow($h, 9) | Out-Null  # SW_RESTORE
  Start-Sleep -Milliseconds 600
  "after min+restore iconic=$([W7]::IsIconic($h))"
}

# Method 3: SwitchToThisWindow
if ([W7]::IsIconic($h)) {
  [W7]::SwitchToThisWindow($h, $true) | Out-Null
  Start-Sleep -Milliseconds 600
  "after SwitchToThisWindow iconic=$([W7]::IsIconic($h))"
}

# Method 4: ShowWindowAsync
[W7]::ShowWindowAsync($h, 9) | Out-Null
Start-Sleep -Milliseconds 600
[W7]::SetForegroundWindow($h) | Out-Null
"final iconic=$([W7]::IsIconic($h))  fg=$([W7]::GetForegroundWindow())"