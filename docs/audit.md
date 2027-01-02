# Repository and deployment audit

Audit reference: main ac6d414273d7b50d8fe209afa4a629f82857d9bb.

The repository contained architecture/roadmap/security documents and an isolated CommonJS web routing prototype, with no native application/toolchain or production web source. The live website returned HTTP 200 and the HAVEN title. Its existing local static source, prior tests, resource directory, quiet readings and consent-loaded videos were recovered from the earlier workspace and preserved under apps/care/public rather than rewritten.

The new workspace separates Care, Shield, shared core/design and narrow native adapters. The public website remains statically hosted and has no evidence endpoint. Download status is data-backed and every unavailable platform has no download URL. No placeholder installers/signatures or fabricated scans are supplied.

Original repository history and current tracked paths are checked for common token/private-key patterns without printing values. This limited check does not establish absence of all secrets. No exposed credentials were identified during the scoped audit. Existing Vercel login material remains outside the repository and is never copied into artifacts. The saved Vercel CLI session expired; a new explicit login is required before publication.

Development tools installed/downloaded into workspace-local tool/cache directories rather than committed. Upstream dependency/asset locks are pinned; native GNU checks supplement but do not replace Windows MSVC acceptance. Mac/iOS/Android toolchains and official release signing are unavailable on this host. These gaps are reflected in release-status.json and the public hub.
