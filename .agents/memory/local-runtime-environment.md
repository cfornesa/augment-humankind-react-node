# Local rewrite runtime environment

The documented root `npm run dev` command must load the repository's intended
non-production `.env` for the API and web processes. Starting the launcher
without that environment can make the API report `database_not_configured` and
the public React shell render a misleading empty/error state even when the
configured CMS database is reachable by the PHP reference launcher.

Keep environment precedence explicit, do not print secrets, and verify both
configured populated data and intentional empty/error fixtures. This is a
workflow/infrastructure constraint linked to GitHub issue #68; it is not a
license to use the live/shared database for automated mutations.
