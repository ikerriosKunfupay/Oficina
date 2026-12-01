\set ON_ERROR_STOP on
\getenv reader_role OFICINA_READER_ROLE
\getenv reader_verifier OFICINA_READER_VERIFIER
\getenv workspace_id OFICINA_WORKSPACE_ID

begin;

create role :"reader_role" login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls
  connection limit 4 password :'reader_verifier';
grant oficina_consulta to :"reader_role";
alter role :"reader_role" set default_transaction_read_only to on;
alter role :"reader_role" set statement_timeout to '20s';
alter role :"reader_role" set search_path to oficina_lectura, pg_catalog;

insert into oficina_private.reader_workspaces (login_role, workspace_id)
values (:'reader_role', :'workspace_id');

commit;
