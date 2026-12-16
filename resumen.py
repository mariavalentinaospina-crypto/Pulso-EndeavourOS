import csv, pathlib, statistics, math
root=pathlib.Path('registros')
with (root/'resumen.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['escenario','n','cpu_media_pct','ram_media_pct','sql_media','ms_media','ms_p95','errores'])
    for p in sorted(root.glob('*/metricas.csv')):
        rows=list(csv.DictReader(p.open()))
        def values(k):
            return sorted(float(r[k]) for r in rows if r[k]!='')
        def avg(k):
            a=values(k)
            return round(statistics.mean(a),2) if a else ''
        lat=values('ms')
        w.writerow([p.parent.name,len(rows),avg('cpu_pct'),avg('ram_pct'),avg('sql_activas'),avg('ms'),
                    lat[math.ceil(.95*len(lat))-1] if lat else '',len(rows)-len(lat)])
print((root/'resumen.csv').read_text())
