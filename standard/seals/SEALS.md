# Seals

Every seal has its own dated manifest (`<date>-manifest.json`), so older seals keep verifying after the files change.
Check them all with `node tests/seal_verify.js`. Re-seal with `npm run seal`.

## What each layer proves

| layer | proves | status |
|---|---|---|
| RFC 3161 tokens from **5 independent TSAs**: DigiCert, Sectigo, GlobalSign, SSL.com, Entrust | these exact bytes existed no later than each token's time. No single company has to be trusted. | done, all verify against the system CA bundle (Apple's TSA also answered, but its root isn't in that bundle, so it is not counted) |
| **OpenTimestamps** (`*.ots`) | the same, anchored in Bitcoin and independent of every company | pending: run `ots upgrade seals/<file>.ots` after a few hours, then `ots verify` |
| **Author signature** (`<date>-manifest.json.sig`), made with your own SSH key | that *you* vouch for these files. Only your private key can produce it, and anyone can check it against https://github.com/DavidWise01.keys | **your action (R18)**: `sh tools/author_sign.sh ~/.ssh/id_ed25519` |
| **Publication**: cite the manifest digest in a public filing | priority: the public was told, not just that the files existed | **your action (R19)** |

## Honest note on authorship

The commits on branch `standard-v0.4` were pushed through Claude's GitHub session under the account name, and each one carries a `Co-Authored-By: Claude` line. The git history shows the work as co-authored; it does not on its own show who wrote what. Your claim rests on your author signature (R18) and your filing (R19), not on the commit log.

## Seals so far

| sealed (UTC, from each TSA's signed token) | what | digest (SHA-256) |
|---|---|---|
| 2026-12-07 23:07:30 | `20261207T230730Z-manifest.json` (DigiCert) | `d14abd7e1de116a3d9e0730fbd255c89897ba74167bdce25b056d77d4d9b1f81` |
| 2026-12-07 23:07:30 | registry HEAD (DigiCert) | `b6b64e8fa5fb7433de4a496f11daf44d6daa6f7364c6b0678be6784466b971e4` |
| 2026-12-07 23:26:23–25 | the same manifest (Sectigo, GlobalSign, SSL.com, Entrust) | `d14abd7e…` |
| Dec  7 23:28:31 2026 GMT (newest; 5 TSAs + OpenTimestamps pending) | `20261207T232831Z-manifest.json`: the files as pushed in this commit | `553af26c2191fbaab23c3fd26e291ed160595c2a3067b54cbf6be8191a460a85` |
| Dec  7 23:33:34 2026 GMT (5 TSAs + OpenTimestamps pending) | `20261207T233334Z-manifest.json`: v2.0 as pushed | `b2197a591c074771af402fb6bac1046942fb3aeca8e5fdd2b6d730680ee93d28` |
| Dec  8 00:07:09 2026 GMT (5 TSAs + OpenTimestamps pending) | `20261208T000709Z-manifest.json`: v2.1 as pushed; holographic shards in `holo/20261208T000709Z/` | `f60198c9ad8790fab9740383ba2b8b9e5dd3ccba1f82bfaf53b95c14456beb91` |
| Dec  8 00:13:59 2026 GMT (5 TSAs + OpenTimestamps pending) | `20261208T001359Z-manifest.json`: v2.2 as pushed; shards in `holo/20261208T001359Z/` | `916086f8e413ea2e2f3c5114f346fff625ab9bfb9bcc3b86638602a80b8155eb` |
| Dec  8 00:47:05 2026 GMT (5 TSAs + OpenTimestamps pending) | `20261208T004705Z-manifest.json`: v2.3 as pushed; shards in `holo/20261208T004705Z/` | `86e6804e1e89bbcf08aed26128dd73186d2f4144b2d77ac751d93c4f6efed6e3` |

**Bitcoin:** the first three seals above are anchored in block 979215 (2026-12-08 00:08 UTC); check with `python3 tests/ots_verify.py`.
| Dec  8 00:54:50 2026 GMT (5 TSAs + OpenTimestamps pending) | `20261208T005450Z-manifest.json`: v2.4 as pushed; shards in `holo/20261208T005450Z/` | `389c063d858d24faac8a7f4a5d5c54acc4096027e10cffd83091527d4067ae17` |
| 20261208T005845Z (5 TSAs + OpenTimestamps pending) | `20261208T005845Z-manifest.json`: v2.4 + filing draft notes | `4255b5d85cc7134daf4b1f6738b3e122bf0b02f146aed16e1d4656cc37615697` |

**Bitcoin, update 2026-12-08:** the seals of 20261208T000709Z and 20261208T001359Z are anchored in block 979217 (00:28 UTC). Check with `python3 tests/ots_verify.py`.
| 20261208T012440Z (5 TSAs + OpenTimestamps pending) | `20261208T012440Z-manifest.json`: **main** after the merge, tagged aci-standard-v2.4.0 | `4255b5d85cc7134daf4b1f6738b3e122bf0b02f146aed16e1d4656cc37615697` |

**Bitcoin, update 2026-12-08 (v0+n, append-only):** the last four seals (20261208T004705Z, 005450Z, 005845Z and 012440Z) are anchored in block 979227 (02:37 UTC). **All 9 OpenTimestamps proofs are now complete**, spread over blocks 979215, 979217 and 979227. Each one was checked against two independent block explorers (`python3 tests/ots_verify.py`), and a known-bad control (one flipped byte) still fails. The word "pending" in the rows above is historical, and those rows are left unedited. Correction to the 012440Z row: the published release `aci-standard-v2.4.0` points at 03a486b, which is main plus the homepage link. The `standard/` files are identical at both commits, so this seal covers the release.

**Seal 20261208T133232Z (v0+n, append-only):** manifest `7477a8839c532de68754b00822d3f655b1a9021c64cdac4c6a6598f3d28dabc2`. It covers main for release v2.4.1 plus R37, the first manifest without build caches. Signed by all 5 TSAs (DigiCert, Entrust, GlobalSign, Sectigo, SSL.com), for both the manifest and the registry HEAD. OpenTimestamps submitted and pending until Bitcoin confirms. Registry HEAD unchanged (`b6b64e8f…`). Shards are in `holo/20261208T133232Z/`.

**Bitcoin, update 2026-12-08 (v0+n):** seal 20261208T133232Z (manifest `7477a883…`, release v2.4.1) is anchored in block 979288 (13:51 UTC), verified against two explorers. All 10 OpenTimestamps proofs are now complete, across blocks 979215, 979217, 979227 and 979288.

**Seal 20261208T200156Z (v0+n) · release v2.5.0:** manifest `be48029390ad658209bd414a5777d79439231c67feedd2622be3fbc835888110`, registry HEAD `f2d6ed10807975b2ebc266093b3b6efa054f25d937986ef5f95e5cd1dc903a3a`. It covers the converged state: DACI registered against daci@4d9c7ea with all five Core principles, and its suite run by the author (registry entry 11); the stone at v0+6; package version 2.5.0. Signed by the timestamp services whose tokens sit beside the manifest. OpenTimestamps submitted; pending until Bitcoin confirms. Shards in `holo/20261208T200156Z/` (any 3 of 9 rebuild).
