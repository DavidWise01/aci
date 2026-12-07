# Seals

| sealed (UTC, from the TSA's signed token) | what | digest (SHA-256) | TSA |
|---|---|---|---|
| 2026-12-07 23:07:30 | manifest of every file in standard/ (`manifest.json`) | `d14abd7e1de116a3d9e0730fbd255c89897ba74167bdce25b056d77d4d9b1f81` | DigiCert, http://timestamp.digicert.com |
| 2026-12-07 23:07:30 | registry HEAD (`registry/HEAD`) | `b6b64e8fa5fb7433de4a496f11daf44d6daa6f7364c6b0678be6784466b971e4` | DigiCert, http://timestamp.digicert.com |

Check: `node tests/seal_verify.js`, or by hand:

    openssl ts -verify -digest <digest> -in <file>.tsr -CAfile /etc/ssl/certs/ca-certificates.crt

A seal proves that these exact bytes existed no later than the time shown. It does not prove authorship or publication; for priority, also cite the digests in a defensive-publication filing. Re-seal after every release with `npm run seal`.
