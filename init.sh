#!/bin/bash
set -e
psql -v ON_ERROR_STOP=1 -U postgres -d pulso -v clave="$APP_PASS" <<'SQL'
CREATE ROLE panel LOGIN PASSWORD :'clave' CONNECTION LIMIT 8;
CREATE TABLE estaciones(id int PRIMARY KEY, zona text);
INSERT INTO estaciones SELECT i, 'Zona ' || (i%12) FROM generate_series(1,1200) i;
CREATE TABLE lecturas(id int PRIMARY KEY, estacion int REFERENCES estaciones, valor int);
INSERT INTO lecturas SELECT i, 1+i%1200, i%701 FROM generate_series(1,120000) i;
CREATE TABLE muestras(ts timestamptz DEFAULT now(), valor float8);
CREATE TABLE turno(id int PRIMARY KEY, contador bigint);
INSERT INTO turno VALUES (1,0);
GRANT SELECT ON estaciones,lecturas,turno TO panel;
GRANT INSERT ON muestras TO panel;
GRANT UPDATE ON turno TO panel;
ANALYZE;
SQL
