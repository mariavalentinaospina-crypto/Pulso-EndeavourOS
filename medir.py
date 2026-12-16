"""Sonda HTTP de lectura fija. Registra también errores para evitar sesgo."""
import csv, datetime, json, pathlib, sys, time, urllib.request
out=pathlib.Path(sys.argv[1])
end=time.monotonic()+int(sys.argv[2])
def ticks():
    with open('/proc/stat') as f:
        a=list(map(int,f.readline().split()[1:9]))
    return sum(a),a[3]+a[4]
t,i=ticks()
with (out/'metricas.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['hora','cpu_pct','ram_pct','sql_activas','ms','error','fin'])
    while time.monotonic()<end:
        start=time.monotonic()
        stamp=datetime.datetime.now().astimezone().isoformat()
        active=ms=err=''
        try:
            with urllib.request.urlopen('http://127.0.0.1:3000/api/lab',timeout=5) as r:
                active=json.load(r)['active']
            ms=round(1000*(time.monotonic()-start),2)
        except Exception as e:
            err=str(e)
        time.sleep(max(0, min(2+start,end)-time.monotonic()))
        total,idle=ticks()
        mem={k.rstrip(':'):int(v) for k,v,*_ in map(str.split,open('/proc/meminfo'))}
        cpu=round(100*(1-(idle-i)/(total-t)),2) if total>t else ''
        w.writerow([stamp,cpu,round(100*(1-mem['MemAvailable']/mem['MemTotal']),2),active,ms,err,
                    datetime.datetime.now().astimezone().isoformat()])
        f.flush()
        t,i=total,idle
