# Contributing

This is a curated collection of Indonesian financial institution logos. Contributions are welcome but reviewed manually — please open an issue first if you're proposing more than a single logo update.

## Reporting a logo issue (most common)

Open an issue at https://github.com/hafidznoor/idn-finlogos/issues with:

- **Brand name** as it should display.
- **Category** (one of the slugs in [`data/categories.yml`](./data/categories.yml)).
- **Trademark holder** — the parent company.
- **Source** — where the vector came from (official press kit, brand guidelines page, etc.). The source matters because trademark holders may push back on unauthorized reproductions.
- **What's wrong** — outdated logo, wrong category, blurry export, etc.

If you're a trademark holder asking for a logo to be removed or updated, please say so explicitly in the issue. Removals are processed quickly.

## Deciding which logos to add next (maintainers)

Two signals, neither of which requires guessing.

**What people already fetch.** jsDelivr publishes per-file hit counts for every
version it serves, so demand is measurable without shipping any tracking code:

```bash
npm run stats                # busiest logos this month
npm run stats -- --zero      # catalog entries nobody fetched
npm run stats -- --period year
```

Read `--zero` with care: bundler users who `import` from npm never touch the
CDN, so a cold entry is a weak signal of "unused", not proof. The report also
flags **retired slugs still receiving traffic** — each of those is a missing
`aliases` entry worth adding.

`.github/workflows/stats.yml` snapshots this weekly to `data/stats.json` on `usage-stats`, so the
trend survives jsDelivr's rolling retention window.

**What people look for and don't find.** The CLI reports search terms that
matched no logo (see [PRIVACY.md](./PRIVACY.md)). That queue is the most direct
input to this list — a brand appearing there repeatedly is one people expect the
catalog to carry.

## Adding a new logo (for maintainers)

1. Drop the SVG into [`icons/`](./icons/) named with the kebab-case slug rule (see [`scripts/slugify.mjs`](./scripts/slugify.mjs)). Examples: `bca-digital.svg`, `j-and-t-cargo.svg`.
2. Add an entry to [`data/logos.yml`](./data/logos.yml):
   ```yaml
   - slug: new-bank
     name: New Bank
     category: bank-logo
     aliases: [bank-baru]     # optional
     tags: ['digital-bank']    # optional
     brandInfo:
       status: current
       source: https://new-bank.example/brand
   ```
3. Run validation:
   ```bash
   npm run validate -- HEAD
   ```
4. **Regenerate every platform's output** — this is required for SPM and JitPack consumers, which clone the tagged commit directly and have no regeneration step of their own:
   ```bash
   npm run build:all
   git add platforms Sources/IdnFinLogos dist
   ```
5. Check the npm package, mobile assets, and compatibility with the previous commit (use the PR base revision instead of `HEAD` after committing):
   ```bash
   npm run check:compatibility -- HEAD
   ```

CI (`ci.yml`) runs `npm run build:all` on every PR and fails if the committed `platforms/` or `Sources/IdnFinLogos/` files don't match what the generators would emit — so the regeneration is enforced, not optional.

## Brand information

For each new or changed entry, including an SVG-only change, add `brandInfo.status` and `brandInfo.source`. Replace the example URL with an official HTTPS source for the artwork and any change. Untouched legacy entries may omit `brandInfo`. Use `npm run validate -- HEAD` before committing, or pass the PR base commit after committing. CI compares against the base revision. Without a revision, validation checks the current catalogue and supplied metadata.

| Status | Optional event | Required lookup behavior |
| --- | --- | --- |
| `current` | `name_change` | Keep the old slug as an alias of the latest logo. Record `previousName` and `previousSlug` when known. |
| `replaced` | `logo_refresh` | Archive the previous artwork under its own slug and set `successor` to the next logo. |
| `merged` | `merger` | Keep the original artwork and set `successor` to the absorbing brand's logo. |
| `discontinued` | `closure` | Keep the original artwork and omit `successor`. |

Use canonical slugs for `successor` and optional `predecessor`. Do not create replacement cycles. Use a single predecessor only when there is one incoming link. Keep the same opaque `brandId` across refreshes, renames and alternate designs. A merger connects different brand IDs.

Quote `changedOn` (effective date) and `verifiedOn` (last evidence check) as `"YYYY-MM-DD"`. Use a quoted `firstRelease` for the first package version containing the artwork. Omit unknown values.

## SVG hygiene

- For every new or updated logo, keep `xmlns="http://www.w3.org/2000/svg"` on the root `<svg>`. Standalone SVGs need it for `<img src>` and CSS `background-image`. Omit `removeXMLNS` from the SVGO plugins because SVGO 3 ignores `active: false`.
- Run `npm run validate` and `npm run build:all`. The checks enforce the namespace in the source and optimized SVG. Preview the changed `dist/icons/<slug>.svg` in a browser using both `<img>` and CSS `background-image`.

- Keep the original `viewBox` on the root `<svg>`. Set numeric `width` and `height` so the longer side is 80 px and the shorter side preserves the aspect ratio. Use 80 × 80 for square logos. Round fractional dimensions to six decimal places. `npm run validate` checks these values.
- Don't mangle clip-path IDs (SVGO is configured to leave IDs alone).
- Don't inline raster `<image>` tags — this is a vector-only library.
- Preserve the brand's official colors. Don't recolor for "monochrome" variants.
- Reasonable file size: aim for under 30 KB raw. If a logo is much larger, simplify gradients/paths rather than over-detailing.

## Slug conventions

- **The bare brand slug always carries the newest official logo** (`bri` = current BRI logo). When a brand rebrands, the new art takes over the bare slug and the previous art moves to `<brand>-old`. Never add a `-new` suffix — "new" goes stale the moment the next rebrand lands.
- Superseded art gets `-old` (or `-old-alt` for its alternates). Alternate lockups of the current logo use `-alt`.
- When a published slug changes, keep the previous slug and all existing aliases on the new entry in `data/logos.yml`. Add the previous canonical slug to [data/retired-slugs.yml](./data/retired-slugs.yml) permanently. The build uses this list to preserve PNG and mobile SVG paths without adding duplicate catalog entries. Do not add search-only aliases such as SWIFT codes. Update the [migration table](./MIGRATION.md) with the old, current and historical slugs.

### Aliases

Aliases are alternate lookup keys, kebab-case, sharing the slug namespace. Add only **genuine** keys a developer might actually type — no filler. `npm run validate` prints a coverage report (`N/total canonical logos have ≥1 alias`) but never fails on gaps; a brand with no real alternate name (most global brands) is correctly left alias-less.

- **Banks** get their **SWIFT/BIC** code (lowercased, e.g. `cenaidja`) and **3-digit kode bank** (as a string with leading zeros, e.g. `'014'`). Numeric/SWIFT input resolves because `getLogo('CENAIDJA')`/`getLogo('014')` slugify to the alias. Verify both against ≥2 published sources (Bank Indonesia / SWIFT directory / reputable kode-bank lists); **skip when in doubt** rather than guess — wrong routing codes mislead. Regional banks (BPD) may also carry their common trade name (`bank-bpd-jateng` → `bank-jateng`). Attach codes only to the canonical `bank-logo` entry, not sibling app/card entries.
- **Other logos**: spelling/spacing variants (`shopee-pay` → `shopeepay`), Indonesian official long forms (`pln` → `perusahaan-listrik-negara`, `ojk` → `otoritas-jasa-keuangan`), or well-known abbreviations (`bca-flazz` → `flazz`).

## Slug collisions

If two logos would slugify to the same value (e.g. one brand appearing in multiple categories), see how the v1 → v2 migration handled this in [`scripts/bootstrap.mjs`](./scripts/bootstrap.mjs) under `OVERRIDES`. Same pattern applies:

- **Visually distinct** variants → keep both with a category suffix (`-app`, `-direct-debit`).
- **Near-duplicates** → keep one, drop the other; pick the more authoritative category.

## License obligations

- **Code contributions** are licensed MIT (see [LICENSE](./LICENSE)).
- **SVG contributions** are licensed CC-BY-NC-4.0 (see [LICENSE-ASSETS](./LICENSE-ASSETS)). By contributing, you confirm the SVG is yours to contribute or is publicly available, and the trademark holder has not objected.

## Release process (maintainers)

One version tag triggers the release workflow for npm, GitHub Packages, Maven Central and pub.dev. Swift Package Manager and JitPack consume the tag directly.

```bash
# 1. Bump version everywhere in package.json and package-lock.json.
npm version <major|minor|patch> --no-git-tag-version

# 2. Regenerate every platform's output with the new version baked in.
npm run build:all

# 3. Commit + tag + push.
git add package.json package-lock.json platforms Sources/IdnFinLogos README.md CHANGELOG.md PRIVACY.md CONTRIBUTING.md
version=$(node -p 'require("./package.json").version')
git commit -m "release: v$version"
git tag "v$version"
git push --atomic origin main "v$version"
```

The `release.yml` workflow waits for a reviewer in the `publish` environment before starting the publishing jobs.

| Job | Registry | Required secrets |
|---|---|---|
| `publish-npm` | npm | Trusted publishing via OIDC |
| `publish-npm-ghp` | GitHub Packages (npm) | `GITHUB_TOKEN` |
| `publish-android` | Maven Central and GitHub Packages (Maven) | `GITHUB_TOKEN`, `MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`, `SIGNING_KEY`, `SIGNING_PASSWORD` |
| `publish-flutter` | pub.dev | Trusted publishing via OIDC |
| `github-release` | GitHub Releases | (uses `GITHUB_TOKEN`) |

**JitPack** builds the Android AAR from the tag using [`jitpack.yml`](./jitpack.yml). After approval, the release workflow requests the public POM and AAR using the version without the leading `v` and checks the version and bundled files. The Android generator updates the JitPack examples in both READMEs.

### One-time setup before the first release

1. **Sonatype Central Portal** ([central.sonatype.com](https://central.sonatype.com)) — register, verify the `io.github.hafidznoor` namespace by adding the assigned TXT record to your domain or via the GitHub-handle proof.
2. **GPG signing key** — generate (`gpg --gen-key`), publish to `keys.openpgp.org`, then export the private key as ASCII-armored (`gpg --armor --export-secret-keys <KEY_ID>`) and store its contents in the `SIGNING_KEY` secret. Store the key's passphrase in `SIGNING_PASSWORD`.
3. **pub.dev** — configure trusted publishing for this repository and `release.yml`.
4. **npm** — in the [package settings](https://www.npmjs.com/package/idn-finlogos/access), configure GitHub Actions as a trusted publisher for owner `hafidznoor`, repository `idn-finlogos` and workflow `release.yml`. Leave the environment blank because only the approval job uses `publish`. Allow direct `npm publish`. The npm job uses Node 24 and npm 11.5.1 or later. It publishes through OIDC after the GitHub approval, without an npm token or per-release npm verification.

Check each publishing job after approval. The GitHub release depends on npm success and can be created even if a mobile publication failed.

## Why the platform files are committed

Generated platform sources (`platforms/android/.../Catalog.kt`, `Sources/IdnFinLogos/Catalog.generated.swift`, `platforms/flutter/lib/src/catalog.g.dart`) and the duplicated SVG assets are committed to the repo, *not* gitignored.

This is deliberate: **SPM and JitPack consumers clone the tagged commit and build directly** — they have no Node.js step that could regenerate. The committed files are the only way those ecosystems get a working package. CI enforces that the committed files match what the generators would emit, so they can never drift.
