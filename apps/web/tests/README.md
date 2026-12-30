# Playwright tests

The public suites use an already-running web app and API with the normal
database and catalog configuration. No login, specific inventory, test
credentials, contact submissions, or other data mutations are required.
Catalog and discovery API failures will cause dependent tests to fail.

On the testing machine, start the app and its required services using the
project's existing setup. The tests default to `http://localhost:3000`; set
`PLAYWRIGHT_BASE_URL` to the web origin if it differs. Run from the project root:

```powershell
pnpm test:web
```

The existing Playwright configuration selects Chromium. Browser binaries must
already be available on the testing machine. The generated `example.spec.ts`
is excluded by the Playwright configuration because it tests an external site.

## Protected workspaces

The separate protected suite signs in as the seeded demo customer, owner and
provider. The test API captures sign-in emails in memory; the real password,
single-use code, session and authorization checks still run. It does not send
email. The suite reads data but sign-in creates sessions and audit records.
Admin workspace tests are not included yet.

Use only a disposable local database with synthetic demo data. The test API
refuses non-loopback databases and database names not ending in `_playwright`
or `_e2e`. It binds to loopback, accepts only `@example.test` email recipients,
and requires a separate secret to read the in-memory inbox. Never use this
test server with production data, production secrets or a public interface.

On the testing machine, use Node 24 or newer and the existing dependencies.
Copy the root `.env.playwright.example` to `.env.playwright` and fill in the
empty values. The copy is Git-ignored; never commit it. The seed and tests use
the same demo password and the web and API use the same proxy secret from this
file. Variables already set in a terminal take precedence over the file, so
check for conflicting values before running these commands.

Create an empty disposable database first. In a seed terminal at the project
root, load its URL from the file and verify it targets that database before
running either database command:

```powershell
$testDatabaseUrl = node --env-file=.env.playwright -p "process.env.PLAYWRIGHT_TEST_DATABASE_URL"
if ($LASTEXITCODE -ne 0) { throw "Could not load the test database URL." }
$testDatabase = [uri]$testDatabaseUrl
if ($testDatabase.Scheme -notin @("postgres", "postgresql") -or
    $testDatabase.Host -notin @("localhost", "127.0.0.1", "::1", "[::1]") -or
    $testDatabase.AbsolutePath -notmatch '_(playwright|e2e)$') {
  throw "Use a local disposable database ending in _playwright or _e2e."
}
$env:DATABASE_URL = $testDatabaseUrl
node --env-file=.env.playwright --run db:setup
node --env-file=.env.playwright --run db:seed:demo
pnpm --filter api... build
```

In a separate API terminal at the project root:

```powershell
$env:NODE_ENV = "test"
node --env-file=.env.playwright apps\api\test\playwright-api.mjs
```

In another terminal, start a separate web server. Ensure the web workspace
dependencies are built according to the normal project setup:

```powershell
Set-Location apps\web
node --env-file=..\..\.env.playwright --run dev
```

The protected tests cannot verify which API the web server is configured to
use. Ensure it uses the test API at the `API_BASE_URL` in the file.

With both servers running, execute from the project root:

```powershell
node --env-file=.env.playwright --run test:web:protected
```

`pnpm test:web` continues to run the public suite only. The protected suite is
single-worker and disables traces, screenshots and video to reduce credential
exposure. Authentication rate limits still apply; wait before rerunning if they
are reached. Browser state, test reports and process environments may still
contain sensitive test information and should not be shared.
