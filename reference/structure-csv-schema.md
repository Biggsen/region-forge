# Structure CSV — Schema for ExplorationBuild and Region Forge

This document defines the structure CSV format. **ExplorationBuild** writes the file. **Region Forge** imports it through the existing per-type structure CSV button.

Village, heart, nerve, and soul CSVs keep using `parseVillageCSV`. This schema applies to structure imports only.

---

## 1. Overview

- **Format:** semicolon-separated CSV
- **Encoding:** UTF-8
- **Preamble:** optional `Sep=;` and `#` comment lines, matching seed-map exports
- **Delimiter:** `;`. `vertices` uses commas inside the cell, so the file must stay semicolon-separated
- **Headers:** read by column name, not by position

Unknown columns are ignored. Column names are case-insensitive.

---

## 2. Headers

### 2.1 Legacy cuboid, no `y`

```
seed;structure;x;z;details
```

Existing imports without a `y` column still work.

### 2.2 Cuboid with `y`

```
seed;structure;x;y;z;details
```

Ruined portal exports may append `netherrack_x`, `netherrack_y`, and `netherrack_z` after `details`. Those columns are ignored. Nether ruined portal rows use `structure=ruined_portal_nether` and stay cuboid.

### 2.3 Polygonal

```
seed;structure;x;y;z;details;minY;maxY;vertices
```

The three polygon columns come **after** `details`. Mixed files use this header. Cuboid rows in a mixed file leave `minY`, `maxY`, and `vertices` empty.

A header that contains only some of `minY`, `maxY`, and `vertices` is invalid.

---

## 3. Columns

| Column | Required | Description |
|--------|----------|-------------|
| `seed` | Yes | World seed. Region Forge does not use it for placement. |
| `structure` | Yes | Structure family, for example `bastion_remnant`, `fortress`, `stronghold`, `trial_chambers`, or `ruined_portal_nether`. The import button still selects the family. |
| `x` | Yes | Locator X. Parent region, marker, ping, teleport, and `regions-meta.yml` coords use this. |
| `y` | No | Locator Y / teleport height. Empty is allowed. Cuboid WorldGuard export still requires a locator `y`. |
| `z` | Yes | Locator Z. |
| `details` | Yes | Free text. May be empty. Structure `details` is stored and otherwise unused. |
| `minY` | Polygonal rows | Inclusive WorldGuard `min-y`. |
| `maxY` | Polygonal rows | Inclusive WorldGuard `max-y`. Must be `>= minY`. |
| `vertices` | Polygonal rows | Open X/Z ring. See §4. |

Locator `x` and `z` must be integers. Locator `y`, when present, must be an integer.

---

## 4. `vertices`

Encoding:

```
x,z|x,z|x,z
```

Example: `-2,-1007|49,-1007|49,-956|-2,-956`

Rules:

- At least 3 points
- Open ring: do not repeat the first vertex at the end
- Integers only
- Comma between `x` and `z`, pipe between vertices
- Surrounding spaces are trimmed
- Clockwise or counter-clockwise both accepted
- Consecutive duplicate vertices are invalid
- Self-intersecting rings are invalid
- Zero-area rings are invalid, including rings whose vertices are entirely collinear

---

## 5. Row rules

- All of `minY`, `maxY`, and `vertices` empty → cuboid. Region Forge uses the default cuboid for that structure type.
- All three present and valid → polygonal boundary. Region Forge uses that geometry instead of the default cuboid.
- Only some of the three present, or any of them invalid → reject that row. Do not fall back to a cuboid.
- Mixed files are allowed.
- Polygon height lives in `minY`/`maxY`. Locator `y` is independent and may be empty.
- A polygonal row with valid `minY`/`maxY` can export without locator `y`. A cuboid row still needs locator `y` for WorldGuard export.

Rejected rows are skipped. Other valid rows in the same file still import.

---

## 6. What the file omits

Do not include display names, structure IDs, parent region, or cuboid min/max XZ. Region Forge generates names, assigns IDs, and finds the parent from the locator.

---

## 7. Examples

### 7.1 Legacy cuboid, no `y`

```
seed;structure;x;z;details
1094103210;bastion_remnant;-704;-608;bridge
```

### 7.2 Cuboid with `y`

```
seed;structure;x;y;z;details
1094103210;bastion_remnant;-704;64;-608;bridge
```

### 7.3 Polygonal

```
Sep=;
#X1;-1000
#Z1;-1000
#X2;1000
#Z2;1000
seed;structure;x;y;z;details;minY;maxY;vertices
1094103210;bastion_remnant;0;;-976;hoglin_stable;29;77;-2,-1007|49,-1007|49,-956|30,-956|30,-957|29,-958|19,-958|17,-956|-2,-956
```

Current ExplorationBuild Bastion and Fortress samples use an empty locator `y` and a padded piece-union ring. Fortress rows use `structure=fortress`. Stronghold rows use `structure=stronghold` and the same polygonal header. Trial Chamber rows use `structure=trial_chambers`, empty locator `y`, and the same polygonal header. Locator-only stronghold or trial chamber files without `y` still import as markers; cuboid WorldGuard export still needs a locator `y`.

### 7.4 Mixed

```
seed;structure;x;y;z;details;minY;maxY;vertices
1094103210;bastion_remnant;-704;64;-608;bridge;;;
1094103210;bastion_remnant;0;;-976;hoglin_stable;29;77;-2,-1007|49,-1007|49,-956|-2,-956
```

The first data row is cuboid. The second is polygonal.

---

## 8. Compatibility

- Older Region Forge builds that split on `;` and read `x`/`y`/`z` by position still import locators from a polygonal file.
- Because the new columns follow `details`, those older builds keep the original `details` prefix and append the extra cells.
- Region Forge structure import must parse by header name so `details` stays intact.

---

*Schema for ExplorationBuild structure CSV. Region Forge should import files conforming to this document.*
