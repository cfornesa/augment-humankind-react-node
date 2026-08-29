# Legacy Source Snapshot

Generated from the read-only `legacy/` reference on 2026-08-29. These hashes
make the discovery artifacts reproducible; they are not a release lock and
must be refreshed if the legacy source changes.

## Key source hashes

| Source file | SHA-256 |
|---|---|
| `legacy/public/app/router.php` | `e12907e95568efc616e47112c1b628a8843a7e7cc202f31feae30ab676accc44` |
| `legacy/docs/api.md` | `733fef4c7c9ed9d24e7af3a2b3b6e77e634983af69bcb90585029446502be7a1` |
| `legacy/schema.sql` | `d55599202c320e99715b0e14796be33936ac8cdb87604424b51c4e35b336c031` |
| `legacy/scripts/setup-database.php` | `683e52eeff9591af30a75c7da29a0af5cb214db7a1efe489d1ee7ec3beed5ca9` |
| `legacy/public/app/helpers/features.php` | `320750806064934d42d93cfbe0dfe117780a82bb5b3facacf66c9e5081240d46` |
| `legacy/migrations/2026-06-14-platform-assimilation.sql` | `f423cce1524c9ede3027bce0ff7179671a258d4529b6ddcd08ef7aebb75980b7` |

## Inventory counts

- Router declarations: 323
- Dated records in `legacy/docs/migrations/`: 28 SQL files
- Additional records in `legacy/migrations/`: 4 SQL files
- Algorithm specifications: 14 Markdown files
- Legacy test files: 17

## Refresh procedure

Run the following from the legacy reference directory after any authorized
source update, without loading `.env` or connecting to a database:

```sh
sha256sum public/app/router.php docs/api.md schema.sql \
  scripts/setup-database.php public/app/helpers/features.php \
  migrations/2026-06-14-platform-assimilation.sql
```

If a hash changes, regenerate the route catalogs and review the inventory,
crosswalk, API baseline, and migration mapping before implementation or
cutover work continues.
