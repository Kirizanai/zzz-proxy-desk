'use strict';

const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);

async function repairShortcuts(executable, desktop, appData) {
  if (process.platform !== 'win32' || !process.env.SystemRoot) return;
  const powershell = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const script = await fs.readFile(path.join(__dirname, 'repair-shortcuts.ps1'), 'utf8');
  const command = script + `
$ErrorActionPreference = 'Stop'
Repair-ZzzShortcuts -Executable $env:ZZZ_SHORTCUT_EXE -Locations @(
    $env:ZZZ_SHORTCUT_DESKTOP,
    (Join-Path $env:ZZZ_SHORTCUT_APPDATA 'Microsoft/Windows/Start Menu/Programs'),
    (Join-Path $env:ZZZ_SHORTCUT_APPDATA 'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar')
)
`;
  const { stdout } = await run(powershell, [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64'),
  ], {
    windowsHide: true,
    timeout: 20000,
    env: {
      ...process.env,
      ZZZ_SHORTCUT_EXE: executable,
      ZZZ_SHORTCUT_DESKTOP: desktop,
      ZZZ_SHORTCUT_APPDATA: appData,
    },
  });
  return Number(stdout.trim()) || 0;
}

module.exports = { repairShortcuts };
