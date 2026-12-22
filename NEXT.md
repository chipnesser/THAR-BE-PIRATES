# NEXT — Melee return to Field Guide

- Branched from latest `main` (`be96295`). Melee shows a 44px minimum “← Field Guide” link only with `?from=field-guide`, returning in the same tab to `https://tempest.hospitalityfuturism.com/field-guide/#reference`.
- The link has a separate layout row above the canvas. Direct/other-source visits keep the original full-height game and show no return link. Device-local progress code is unchanged.
- Added a locked Playwright test dependency and local test runner. This repo has no configured CI: the available GitHub OAuth credential lacks workflow scope, so no workflow was added. Browser checks passed at **320, 390 and 1440 px**, including actual return navigation, one tab, no game overlap or horizontal overflow, initialized canvas and hidden direct-entry controls. Screenshots: ignored `test-results/melee-{width}.png`.
- No migration, merge or deployment. **STOP for owner screenshot review and approval before merging: merging this repo may publish immediately.**
