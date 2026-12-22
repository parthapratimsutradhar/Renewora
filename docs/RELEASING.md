# Releasing Renewora

Renewora releases are produced only from a version tag. Normal pushes and pull
requests run CI but never publish installers.

## Version convention

Use semantic versions in both `package.json` and the Git tag:

- Stable: `v2.0.0`
- Patch: `v2.0.1`
- Minor: `v2.1.0`
- Major: `v3.0.0`

The release workflow rejects tags that do not match the exact package version.
It also requires a tag matching `vMAJOR.MINOR.PATCH` (prerelease suffixes are
accepted by the validation script).

## Run checks locally

```bash
npm ci
npm test
npm run build
node --check electron/main.cjs
node --check electron/preload.cjs
node --check electron/reminders.cjs
node --check electron/backup.cjs
git diff --check
```

## Build locally

Build and package for the current platform:

```bash
npm run desktop:dist
```

Artifacts are written to `release/`. The configured targets are Windows NSIS,
macOS x64 DMG, and Linux AppImage. The initial macOS build is Intel x64 only;
it is not a universal or Apple Silicon build. A separate ARM64 build or matrix
entry can be added when hosted Apple Silicon runner availability permits.

## Create a release

1. Update `"version"` in `package.json` and commit the intended source changes.
2. Run the local checks and verify the generated application behavior.
3. Create the matching version tag locally:

```bash
git tag v2.0.0
git push origin v2.0.0
```

The example above assumes `package.json` already has `"version": "2.0.0"`.
Replace the tag and package version with the actual release version.

Do not create a tag with `git tag -a` unless the repository team also adopts
signed tags. Pushing a tag is what starts the release workflow.

## Monitor the release

Open the repository's **Actions** tab and select **Release**. The workflow
first verifies the tag, builds the renderer, and runs the regression suite on
Ubuntu. It then builds Windows, macOS, and Linux in separate jobs before
collecting and publishing the assets.

Inspect releases at:

https://github.com/parthapratimsutradhar/Renewora/releases

The workflow attaches installers, update metadata, and blockmaps when generated:

- Windows: `.exe`, `.exe.blockmap`, `latest.yml`
- macOS: `.dmg`, optional `.dmg.blockmap` and `latest-mac.yml`
- Linux: `.AppImage`, optional `.AppImage.blockmap`, `latest-linux.yml`
- Every release: `SHA256SUMS.txt`

The application currently does not implement an in-app updater. The metadata
files are included for a future updater but do not by themselves enable
automatic updates.

## Failed or rerun releases

A failed build does not publish a release because the publish job only runs after
all three build jobs succeed.

To retry infrastructure or workflow failure:

1. Open the failed workflow run.
2. Fix the repository/workflow issue if necessary.
3. Use **Re-run failed jobs** or **Re-run all jobs** for the existing tag.

For an existing tag whose prior run cannot complete (for example, a build
workflow was fixed after the tag was pushed), use **Run workflow** on the
`Release` workflow, enter that existing tag, and start the run. The workflow
checks out that tag, verifies its package version, and uses `gh release create
--verify-tag` so it will not create or move a Git tag.

The publish job reuses an existing tag release and uploads matching asset names
with `--clobber`, so reruns replace stale assets rather than creating duplicates.
It creates a missing release as a draft, adds and verifies assets, and only then
publishes it. Asset verification prevents an incomplete set of installers from
being published.

For a source fix, create a new commit and bump to a new patch version/tag;
do not move or rewrite an existing release tag.

## Release notes

The workflow creates or updates a GitHub release title and brief release notes.
Edit the release description on GitHub if developer-written notes or change
summaries are required.

## Code signing

This repository has no signing certificates or Apple notarization credentials.
Unsigned builds may produce warnings:

- Windows may show SmartScreen warnings.
- macOS may show an unidentified-developer warning.
- Linux AppImage permissions are set by Electron Builder.

Signing credentials must be configured as GitHub Actions secrets and should
never be committed to the repository. Apple signing also requires the Apple
Developer certificates and provisioning configuration expected by electron-
builder. Windows signing similarly requires the certificate and password/thumb-
print configuration. Add signing only after validating the certificate setup.

## Native dependencies

The `postinstall` script runs `electron-builder install-app-deps`, rebuilding
`better-sqlite3` for the Electron ABI and architecture of each hosted build
runner. The macOS job verifies the packaged module is x64 and can load under the
bundled Electron runtime. Do not bundle a real user SQLite database or
credentials. Runtime databases are created inside Electron's per-user
application-data directory.
