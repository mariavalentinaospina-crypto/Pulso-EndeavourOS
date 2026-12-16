import csv, pathlib, statistics, math, datetime, tempfile
root=pathlib.Path('registros')
root.mkdir(exist_ok=True)
training=pathlib.Path('cuadernos/tiempos.csv')
batches=[]
if training.exists():
    with training.open() as source:
        for row in csv.reader(source):
            try:
                batches.append((float(row[0]),float(row[3]),int(row[4])))
            except (ValueError,IndexError):
                continue

# Publicar el CSV completo en un solo paso, incluso mientras la web lo lee.
with tempfile.NamedTemporaryFile(mode='w',dir=root,delete=False,newline='') as f:
    w=csv.writer(f)
    w.writerow(['escenario','n','cpu_media_pct','ram_media_pct','sql_media','ms_media','ms_p95','errores','lotes','mediana_s_lote','rss_max_mib'])
    for p in sorted(root.glob('*/metricas.csv')):
        with p.open() as source:
            rows=list(csv.DictReader(source))
        if not rows:
            continue
        start=datetime.datetime.fromisoformat(rows[0]['hora']).timestamp()
        # Las capturas antiguas solo registraban el inicio de cada intervalo.
        last=datetime.datetime.fromisoformat(rows[-1]['hora']).timestamp()
        end=datetime.datetime.fromisoformat(rows[-1]['fin']).timestamp() if rows[-1].get('fin') else last+2
        selected=[(s,rss) for stamp,s,rss in batches if start<=stamp<=end]
        def values(k):
            return sorted(float(r[k]) for r in rows if r[k]!='')
        def avg(k):
            a=values(k)
            return round(statistics.mean(a),2) if a else ''
        lat=values('ms')
        w.writerow([p.parent.name,len(rows),avg('cpu_pct'),avg('ram_pct'),avg('sql_activas'),avg('ms'),
                    lat[math.ceil(.95*len(lat))-1] if lat else '',len(rows)-len(lat),
                    len(selected),round(statistics.median(s for s,_ in selected),3) if selected else '',
                    round(max(r for _,r in selected)/1048576,1) if selected else ''])
tmp=pathlib.Path(f.name)
tmp.chmod(0o644)
tmp.replace(root/'resumen.csv')
print((root/'resumen.csv').read_text())
