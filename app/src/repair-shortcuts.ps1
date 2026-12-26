function Repair-ZzzShortcuts {
    param(
        [string] $Executable,
        [string[]] $Locations
    )

    if ([IO.Path]::GetFileName($Executable) -ne 'ZZZ - Proxy Desk.exe' -or
        -not (Test-Path -LiteralPath $Executable -PathType Leaf)) { return }

    $shell = New-Object -ComObject WScript.Shell
    $names = 'ZZZ - Proxy Desk.exe', 'ZZZ Score.exe'
    $workingDirectory = [IO.Path]::GetDirectoryName($Executable)
    $changed = 0

    foreach ($location in $Locations) {
        if (-not $location) { continue }
        foreach ($file in Get-ChildItem -LiteralPath $location -Filter '*.lnk' -File -Recurse -ErrorAction SilentlyContinue) {
            try {
                $shortcut = $shell.CreateShortcut($file.FullName)
                $target = $shortcut.TargetPath
                if (-not $target -or $names -notcontains [IO.Path]::GetFileName($target)) { continue }
                # A disconnected share or removable drive does not make a shortcut obsolete.
                $root = [IO.Path]::GetPathRoot($target)
                if ($root -notmatch '^[a-z]:\\$' -or [IO.DriveInfo]::new($root).DriveType -ne 'Fixed') { continue }
                if (Test-Path -LiteralPath $target -ErrorAction Stop) { continue }

                $shortcut.TargetPath = $Executable
                if ($shortcut.WorkingDirectory -eq [IO.Path]::GetDirectoryName($target)) {
                    $shortcut.WorkingDirectory = $workingDirectory
                }
                if ($shortcut.IconLocation -match '^(.*),(-?\d+)$') {
                    $iconPath = [Environment]::ExpandEnvironmentVariables($Matches[1].Trim('"'))
                    if ($iconPath -eq $target) {
                        $shortcut.IconLocation = "$Executable,$($Matches[2])"
                    }
                }
                $shortcut.Save()
                $changed++
            } catch {
                # Locked links and paths outside the user's permissions can be retried on the next launch.
                continue
            }
        }
    }
    return $changed
}
