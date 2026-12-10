# Development and release

## Verify

```bash
npm ci
npm run typecheck
npm run test:unit -- --runInBand
python3 -m unittest discover -s tests/release
npm run build
npm pack --dry-run
```

Use Node.js 22+ and Python 3.9+ for the changelog script tests. On Windows, use
`npm.cmd` and `python` if PowerShell blocks `npm.ps1`.

Unit tests mock HTTP and require no API key. Real API tests are a separate check
and use the settings documented in [tests/README.md](tests/README.md):

```bash
npm run test:integration -- --runInBand
```

The existing Tests workflow also runs its integration job on pull requests.
Configured solve tests spend account balance; do not run the full integration
suite locally as a packaging check.

Tests build `dist/` with source maps for coverage. Run `npm run build` before packing
so the package contains no `.map` files. Direct `npm publish` runs the same unit tests
and production build through `prepublishOnly`.

## Prepare a release

1. Choose the next unused version. A new backwards-compatible task type uses a
   minor version.
2. Run `npm version <version> --no-git-tag-version --ignore-scripts` and set
   `src/version.ts` to the same value. `package.json`, both root version entries in
   `package-lock.json` and the exported `__version__` must agree.
3. Describe the release under `Unreleased` in `CHANGELOG.md`. The publishing workflow
   moves these reviewed notes into a dated version section and uses them as the
   GitHub release notes.
4. Push these changes in the feature PR and wait for CI. Run the Publish to npm
   workflow manually on that branch to dry-run unit tests, type checks, package
   checks and tarball creation. Manual branch runs skip publication, GitHub
   release creation and changelog updates.

## Publish after merge

1. Merge the reviewed PR into `main` and wait for the merged commit to pass CI.
2. Confirm that the existing `NPM_TOKEN` repository secret is configured.
3. On that checked commit, create and push its version tag:

   ```bash
   release_version=$(node -p "require('./package.json').version")
   git tag "v$release_version"
   git push origin "v$release_version"
   ```

4. The tag workflow verifies the version, tests and builds once, then publishes
   that exact tarball to npm and attaches it to the GitHub release. Only tag runs
   can publish.
5. In a new empty directory, install the published version and check ESM and
   CommonJS imports of `CaptchaClient`, `Tasks` and `__version__`.

Published npm versions cannot be reused. Fix a broken release with a new patch
version rather than moving its tag or attempting to overwrite it.
