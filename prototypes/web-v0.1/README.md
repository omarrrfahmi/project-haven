# Web v0.1 — Archived routing prototype

This directory contains an isolated, dependency-free JavaScript module extracted from Haven's original local web prototype, and synthetic routing tests.

It is **not** the latest deployed website source, an endpoint protection engine, a release candidate, or a clinical assessment tool. The full original HTML is intentionally withheld pending review of its support content and confirmation against the deployed version.

## Purpose

The module maps user-provided safety answers and event categories to general guidance tiers. It processes inputs in memory and does not perform networking, persistence, device inspection or automatic intervention. It cannot determine whether someone is safe, whether a crime occurred, or predict an offender's actions.

The tests exercise routing behavior only, not clinical validity, accessibility, platform compatibility or real-world outcomes. Use synthetic data and authorized test environments.

## Run the tests

With Node.js available, from this directory:

```sh
node test.js
```

No dependency installation is required. The module and tests are an archival engineering reference, not a supported downloadable product.
