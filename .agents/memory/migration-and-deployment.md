# Migration and deployment discipline

The original project is duplicated across deployments with environment and
database differences. Keep rewrite migrations reviewable and reproducible,
separate development, test, and production databases, and never use a
production connection for local acceptance tests.

Hostinger is a requirement, not evidence that every requested runtime is
available on the active plan. Verify the plan before choosing a Node process
model, database, reverse proxy, object storage, or external service, and record
what breaks if that service changes or becomes unavailable.

Deployment checks must fail closed on missing secrets, unsafe origins, weak
cookie/TLS settings, incompatible schema, or an unverified runtime. A green
local test suite does not prove the deployed topology is secure.

