# Security and release signing

## Signing key

- Owner: **Yuze_Edward**
- Email: **yuze_edward@163.com**
- Algorithm: Ed25519 (sign-only)
- Fingerprint: `0DB574FAA30C920A8BB009DD712B32177862F0EC`
- Key ID: `712B32177862F0EC`
- Created: 2026-12-06
- Expires: 2028-12-05
- Public key: [PUBLIC-KEY.asc](PUBLIC-KEY.asc)

## Verify

```powershell
gpg --import PUBLIC-KEY.asc
git verify-commit <commit>
git verify-tag v1.2.6
gpg --verify dsh-handoff-v1.2.6.zip.asc dsh-handoff-v1.2.6.zip
```

## Scope

- The key signs Git commits/tags and the release ZIP SHA-256 signature.
- It does **not** encrypt source code; the project is FSL-1.1-Apache-2.0 open source.
- Private key material is never stored in this repository.

## Important

- The key was generated locally for this release and currently has no passphrase. Add a passphrase with `gpg --edit-key 0DB574FAA30C920A8BB009DD712B32177862F0EC passwd` and back it up before public use.
- Upload `PUBLIC-KEY.asc` to GitHub and add `yuze_edward@163.com` to the GitHub account to display verified commits/tags.
- Already-created commits/tags before this key was configured are unsigned; only new commits/tags carry this signature.
