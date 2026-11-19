import { execFileSync } from 'node:child_process';
export function phpBinary() {
  for (const candidate of [process.env.PHP_BINARY, 'php', 'C:/xampp/php/php.exe'].filter(Boolean)) {
    try { execFileSync(candidate, ['-v'], { stdio: 'ignore', windowsHide: true }); return candidate; } catch { /* Try the next installed PHP. */ }
  }
  throw new Error('PHP 8.1+ is required for preview/tests. Set PHP_BINARY to its executable.');
}
