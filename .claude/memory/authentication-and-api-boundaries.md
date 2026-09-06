# Authentication and API boundaries

The former app's durable product intent is site-wide identity: a person should
not need separate re-login flows when moving between authenticated surfaces,
and logout must end the authenticated session consistently.

The rewrite may use a different session and OAuth implementation, but every
protected API action must authorize on the server and scope reads and writes to
the current identity. Test anonymous, wrong-owner, expired, and successful
cases; treat callback URLs and public API shapes as explicit review decisions.

If frontend and API origins differ, design CORS, SameSite cookies, CSRF,
redirects, and TLS together. Do not make a cross-origin request the default
workaround for an unverified deployment topology.

