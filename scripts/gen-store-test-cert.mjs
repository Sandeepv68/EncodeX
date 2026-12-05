import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const options = {
    publisher: 'CN=EncodeX Test Publisher',
    out: 'certs/store-test-cert.pfx',
    days: '365',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help') return null;
    if (arg === '--publisher' || arg === '--out' || arg === '--days') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      options[arg.slice(2)] = value;
      index += 1;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

function resolveFromRoot(value) {
  return path.isAbsolute(value) ? value : path.resolve(root, value);
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    process.stdout.write(
      `Usage: node scripts/gen-store-test-cert.mjs [--publisher "CN=..."] [--out certs/store-test-cert.pfx] [--days 365]\n\n`,
    );
    process.stdout.write('Set STORE_TEST_CERT_PASSWORD before running. The password is never printed.\n');
    return;
  }

  if (process.platform !== 'win32') throw new Error('This script requires Windows PowerShell.');
  if (!options.publisher.startsWith('CN=')) throw new Error('--publisher must be in CN=... form.');

  const password = process.env.STORE_TEST_CERT_PASSWORD;
  if (!password) throw new Error('Set STORE_TEST_CERT_PASSWORD to a non-empty value before running this script.');

  const days = Number(options.days);
  if (!Number.isInteger(days) || days <= 0) throw new Error('--days must be a positive integer.');

  const pfxPath = resolveFromRoot(options.out);
  const cerPath = pfxPath.replace(/\.pfx$/i, '.cer');
  if (cerPath === pfxPath) throw new Error('--out must end in .pfx.');

  mkdirSync(path.dirname(pfxPath), { recursive: true });

  const script = [
    "$ErrorActionPreference = 'Stop'",
    '$subject = $env:ENCODEX_CERT_SUBJECT',
    '$pfx = $env:ENCODEX_CERT_PFX',
    '$cer = $env:ENCODEX_CERT_CER',
    '$days = [int]$env:ENCODEX_CERT_DAYS',
    '$password = ConvertTo-SecureString -String $env:ENCODEX_CERT_PASSWORD -AsPlainText -Force',
    "$cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject $subject -CertStoreLocation 'Cert:\\CurrentUser\\My' -KeyUsage DigitalSignature -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 -NotAfter (Get-Date).AddDays($days) -FriendlyName 'EncodeX Store Test'",
    'Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $password -Force | Out-Null',
    'Export-Certificate -Cert $cert -FilePath $cer -Force | Out-Null',
    "Import-Certificate -FilePath $cer -CertStoreLocation 'Cert:\\CurrentUser\\TrustedPeople' | Out-Null",
    'Write-Output $cert.Thumbprint',
  ].join('\n');

  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ENCODEX_CERT_SUBJECT: options.publisher,
      ENCODEX_CERT_PFX: pfxPath,
      ENCODEX_CERT_CER: cerPath,
      ENCODEX_CERT_DAYS: String(days),
      ENCODEX_CERT_PASSWORD: password,
    },
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout || `PowerShell exited with code ${result.status}.\n`);
    process.exit(result.status ?? 1);
  }

  const thumbprint = (result.stdout || '').trim();
  process.stdout.write(`Wrote ${path.relative(root, pfxPath)}\n`);
  process.stdout.write(`Wrote ${path.relative(root, cerPath)}\n`);
  process.stdout.write(`Installed test certificate in CurrentUser\\TrustedPeople${thumbprint ? ` (${thumbprint})` : ''}.\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
