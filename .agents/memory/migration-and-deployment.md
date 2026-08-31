# Migration and deployment discipline

The PHP application and React/Node replacement may coexist as clients of the
same MySQL backend. Keep rewrite migrations reviewable and reproducible, make
the shared runtime target explicit, and use a separate disposable database for
automated destructive acceptance tests. Pool sizing must account for every
concurrent Node process plus the PHP process within the MySQL connection
ceiling.

Hostinger is a requirement, not evidence that every requested runtime is
available on the active plan. Verify the plan before choosing a Node process
model, database, reverse proxy, object storage, or external service, and record
what breaks if that service changes or becomes unavailable.

Deployment checks must fail closed on missing secrets, unsafe origins, weak
cookie/TLS settings, incompatible schema, or an unverified runtime. A green
local test suite does not prove the deployed topology is secure.
