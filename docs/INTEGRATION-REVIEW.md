# AloBisim Admin Panel — Merge Review

## Chosen baseline

This review candidate uses `complete-alobisim-admin-panel (1).zip` as its baseline because it contains the broader set of dedicated commerce administration pages and service modules. Selected improvements from `complete-alobisim-admin-panel.zip` were integrated where they complemented that baseline without replacing its existing feature implementations.

## Integrated improvements

- Added Vitest and the test suite for API client behavior, permission matching, and sidebar menu behavior.
- Added reusable permission matching helpers (`access.ts`) and the `useCan` hook.
- Changed route permission handling to fail closed when the permission endpoint cannot be loaded, with a retry action.
- Added a centralized 403 callback to the API client.
- Preserved the baseline's existing commerce pages, services, authentication flow, routes, and UI components.

## Important verification limits

- Dependency installation and automated checks could not be completed in the review environment. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` locally before deployment.
- The two supplied archives contain only frontend code. Backend endpoint names, DTOs, and permission identifiers have not been re-verified against the current backend repository in this task. Treat the endpoint registry as a candidate contract until checked against the deployed backend.
- The language switcher supports `fa`, `en`, and `ar`, and the document direction changes for RTL/LTR. However, `src/lib/i18n/ar.ts` in both supplied archives is only a small partial dictionary, while Persian and English dictionaries are much larger. Missing Arabic keys currently fall back to Persian. Therefore, Arabic is selectable but the application is **not yet fully translated into Arabic**. Do not describe this build as having complete three-language translation until every translation key and every hardcoded user-facing string is covered.
- No production API connection, browser-based end-to-end test, or live permission test was possible from these archives alone.

## Deployment recommendation

Use this archive as a consolidated review candidate, not as a production-certified release. First validate the frontend against the exact backend branch and environment, complete Arabic translations, then run the verification commands above.
