# FINDEV-4 · Brand metadata proposal

[FINLOGO-5](https://app.notion.com/p/4437f391f016816eb704e0c64e641303) · [Decision record for review](https://app.notion.com/p/4437f391f016813fa9f4e74614ebcc8a) · [Shared sample entries](brand-metadata.yml)

Keep the existing catalogue list and add an optional `brandInfo` object per logo. A slug selects artwork. A brand ID groups related artwork across changes. A successor link explains what happened without changing lookup. Existing names, categories, aliases and tags retain their meaning.

## Fields

| Field | Meaning |
| --- | --- |
| `brandId` | Opaque, persistent string assigned once. Reuse it for refreshes, renames and alternate lockups. Never derive it from a mutable slug or reuse it for another brand. |
| `status` | `current` for an active identity, `replaced` for superseded artwork, `merged` for a brand absorbed by another, or `discontinued` for a closed brand. Omit unknown status. |
| `event` | `logo_refresh`, `name_change`, `merger` or `closure`. Record the change on the outgoing entry or on the surviving entry for a name-only change. |
| `changedOn` | Effective date of that event, quoted as `"YYYY-MM-DD"`. Omit when the exact date is unknown. |
| `successor`, `predecessor` | Immediate next and previous canonical logo slugs. Follow successor links to find the latest entry. A predecessor is a convenience for a single incoming link. For multiple incoming links, derive all predecessors from the outgoing records. |
| `source` | Official HTTPS URL supporting the artwork and, for an event, the change. Keep the evidence on the entry that records the event. |
| `verifiedOn` | Last date the evidence was checked, in the same format as `changedOn`. |
| `firstRelease` | Quoted package version in which this artwork first shipped. Preserve it when moving artwork to an archival slug. Omit until confirmed from release records. |
| `previousName`, `previousSlug` | Prior display name and lookup key for a rename that keeps the same artwork. |

Future optional entry fields can describe `theme` and `shape` independently of `brandInfo`. Reserve string fields for `bankCode` and `swift` to preserve leading zeros and avoid adding lookup aliases.

## Submission rules for FINDEV-43

Require `brandInfo.status` and `brandInfo.source` for new or changed logos. Assign a stable ID when known. Require a canonical successor for a replacement or merger and omit it for a closure. Untouched entries can omit the whole object. Never infer status from a name, suffix or missing metadata.

Compare submitted entries with the base catalogue by canonical slug, including changes to their SVGs and aliases. A new slug or moved artwork counts as a change. A standalone snapshot cannot distinguish an unchanged legacy entry from an incomplete submission. Validate supplied metadata in every snapshot, including calendar dates, missing targets and cycles. Quote dates so the YAML loader preserves strings.

## Expected results

| Event | Lookup and history |
| --- | --- |
| Refresh | `sample-pay` returns current artwork. `sample-pay-old` returns the previous artwork with status `replaced`. Both share an ID. On another refresh, give the outgoing art a distinct archival slug and update links to follow the artwork. |
| Name change | `sample-wallet` resolves to `sample-cash` with the same artwork and ID. The prior name remains visible in metadata. If artwork also changes, archive it separately using the refresh rule. |
| Merger | `sample-bank` returns its original logo with status `merged`. Its successor is Sample Union, resolved through `sample-union` with a different ID. |
| Closure | `sample-credit` returns its original logo with status `discontinued`. There is no current replacement. The unknown closure date is omitted. |
| Legacy | `sample-legacy` returns existing information with no claimed status. |

Use the same synthetic YAML for catalogue, web, CLI and mobile checks. Treat each canonical slug as a distinct test asset. Resolve aliases only for lookup. Keep the sample outside production data.

## Approved rename behavior

After a rename, the old slug remains an alias for the latest logo, even when the artwork changes. Follow [the existing slug convention](../CONTRIBUTING.md#slug-conventions) and preserve published paths through the retired slug list. If the artwork changes, give the previous artwork a separate archival slug and record both slugs in the migration table.

This proposal records transitions between catalogue entries and the latest name-only change. A full sequence of name-only changes would need a separate event history.
