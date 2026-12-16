SELECT clock_timestamp(),state,wait_event_type,wait_event,count(*)
FROM pg_stat_activity WHERE application_name='pulso' GROUP BY state,wait_event_type,wait_event;
SELECT pid,now()-query_start AS duracion,pg_blocking_pids(pid) AS bloqueadores,left(query,100)
FROM pg_stat_activity WHERE application_name='pulso' AND state='active' ORDER BY duracion DESC;
SELECT pid,locktype,mode,granted FROM pg_locks WHERE NOT granted;
SELECT wal_bytes FROM pg_stat_wal;
