# Releasing

Update versions and changelog, run the complete acceptance suite, and push a matching `v*` tag. The guarded release workflow verifies versions, builds, tests, generates an SBOM and checksums, and creates attestations. npm publication uses OIDC trusted publishing after package ownership and the protected `release` environment are configured; it is disabled by default. Never publish from a pull request or with a long-lived npm token.
