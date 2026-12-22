-- Run as the postgres superuser. Change the password before real use.
CREATE USER oa_user WITH PASSWORD 'oa_password';
CREATE DATABASE order_assignment OWNER oa_user ENCODING 'UTF8' TEMPLATE template0;
