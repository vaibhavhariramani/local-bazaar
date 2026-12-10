# Changelog

All notable changes to this repository are documented here. Each app keeps
its own changelog in its own repository. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- README screenshots of all three apps, captured from their emulator demos
  with seeded sample data.
- Landing page container image (nginx), published to GHCR.
- CI (local link check, submodule check, image build), release-on-tag,
  GitHub Pages and container workflows; Dependabot.
- Code of conduct, issue and PR templates and this changelog.

### Changed
- Licensed under MIT (previously all rights reserved).
- Security policy: report vulnerabilities privately instead of in issues.
- Docs no longer link to the removed `docs/firebase/` folder; the shared
  rules live in the admin panel repository.

### Already here before this changelog started
- Submodules for the admin panel, customer app and rider app, tracking each
  repo's `main` with an hourly sync workflow.
- Architecture, multi-tenancy, order lifecycle and delivery radius docs, the
  landing page, the blog, the web deploy script and the Playwright smoke tests.
