-- Read-only login role for the Postgres MCP server (.mcp.json, dbhub.toml). Local database only.
--
-- Postgres runs this file once, when the `db` service starts with an empty data volume.
-- For a database that already exists, run it by hand (it is safe to run again):
--   docker compose exec -T db psql -U postgres -d ailab < docker/postgres/init/01-readonly-role.sql

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'readonly') THEN
    -- Throwaway local password, like postgres/postgres in docker-compose.yml.
    CREATE ROLE readonly LOGIN PASSWORD 'readonly';
  END IF;
END
$$;

-- Every transaction of this role is read-only, even if a tool forgets to ask for it.
ALTER ROLE readonly SET default_transaction_read_only = on;
ALTER ROLE readonly SET statement_timeout = '10s';

GRANT CONNECT ON DATABASE ailab TO readonly;
GRANT USAGE ON SCHEMA public TO readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO readonly;

-- Tables that `prisma migrate` (connected as postgres) creates later are readable too.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT ON TABLES TO readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT ON SEQUENCES TO readonly;
