#!/bin/sh
set -eu

case "$POSTGRES_DB" in
    postgres|template0|template1)
        echo "Use a dedicated Catalog database name, not a PostgreSQL maintenance database." >&2
        exit 1
        ;;
esac

# Reject conflicting roles before creating anything. Never enable shell tracing here.
if [ "$POSTGRES_USER" = "$CATALOG_APP_USER" ] ||
   [ "$POSTGRES_USER" = "$CATALOG_MIGRATION_USER" ] ||
   [ "$CATALOG_APP_USER" = "$CATALOG_MIGRATION_USER" ]; then
    echo "Database admin, migration and application roles must be different." >&2
    exit 1
fi

# psql quotes identifiers/literals; passwords are read from the environment rather
# than command-line arguments. The official image runs this only on a fresh volume.
psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --no-password --set ON_ERROR_STOP=1 <<'SQL'
\getenv catalog_database POSTGRES_DB
\getenv application_user CATALOG_APP_USER
\getenv application_password CATALOG_APP_PASSWORD
\getenv migration_user CATALOG_MIGRATION_USER
\getenv migration_password CATALOG_MIGRATION_PASSWORD

BEGIN;
CREATE ROLE :"migration_user" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD :'migration_password';
CREATE ROLE :"application_user" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD :'application_password';

ALTER DATABASE :"catalog_database" OWNER TO :"migration_user";
REVOKE ALL ON DATABASE :"catalog_database" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"catalog_database" TO :"migration_user", :"application_user";
REVOKE CONNECT ON DATABASE postgres FROM PUBLIC;
REVOKE CONNECT ON DATABASE template1 FROM PUBLIC;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"application_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"application_user";
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_user" IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO :"application_user";
COMMIT;
SQL
