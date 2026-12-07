# Release signing

This project is FSL-1.1-Apache-2.0 and uses **Yuze_Edward** as the copyright/author identity.

## Current status

- Git for Windows includes GnuPG 2.4.4 at `C:\Program Files\Git\usr\bin\gpg.exe`
- Local signing key exists:
  - `Yuze_Edward <yuze_edward@163.com>`
  - Fingerprint `0DB574FAA30C920A8BB009DD712B32177862F0EC`
  - Ed25519, expires 2028-12-05
  - Public key: `PUBLIC-KEY.asc`
- Commits/tags created **before** signing configuration remain unsigned.
- New commits/tags can be signed with this key.

## Before signing, choose an identity

A useful public signature needs the same email that will be added to the GitHub account (or a key whose UID matches the commit email).

The current key uses only `Yuze_Edward <yuze_edward@163.com>`. Upload `PUBLIC-KEY.asc` to GitHub and add that email to the account. The previous key is retained only to verify older release signatures and is not used for new signatures.

1. Create or import a GPG key with the identity, for example:
   `Yuze_Edward <your-public-email>`
2. Publish the public key to GitHub/GPG keyserver.
3. Configure this checkout:

   ```powershell
   git config user.name "Yuze_Edward"
   git config user.email "yuze_edward@163.com"
   git config user.signingkey "0DB574FAA30C920A8BB009DD712B32177862F0EC"
   git config gpg.program "C:\Program Files\Git\usr\bin\gpg.exe"
   git config commit.gpgsign true
   git config tag.gpgsign true
   ```

4. Create new signed commits and tags:

   ```powershell
   git commit -S -m "..."
   git tag -s v1.2.6 -m "v1.2.6"
   git verify-commit HEAD
   git verify-tag v1.2.6
   ```

5. Publish the public key and release SHA-256 alongside the release.

## Important

- GPG signs **who made the commit/tag**; it does not prevent copying code.
- FSL-1.1-Apache-2.0 requires retaining copyright/attribution notices.
- For strong legal evidence, also consider copyright registration and trademark registration.
- Do not commit private keys.
