from pathlib import Path
from html import escape
root=Path('registros')
html=['<meta charset="utf-8"><title>Pulso · Evidencias</title><style>@page{size:A4 landscape;margin:12mm}body{font:16px system-ui;color:#152944}article{break-before:page}article:first-of-type{break-before:auto}img{display:block;max-width:100%;max-height:125mm}p{white-space:pre-wrap}</style>']
for file in sorted(root.glob('*/metricas.csv')):
    d=file.parent
    for key in ('htop','vmstat','iostat','docker'):
        img=d/(key+'.png')
        note=d/(key+'.txt')
        html.append('<article><h2>'+escape(d.name+' · '+key)+'</h2>')
        html.append('<img src="'+escape(img.relative_to(root).as_posix())+'">' if img.exists() else 'Falta captura')
        html.append('<p>'+escape(note.read_text(encoding='utf8') if note.exists() else 'Pendiente. Indica hora, PID, métrica, unidad, cambio frente al reposo y decisión.')+'</p></article>')
(root/'evidencias.html').write_text(''.join(html),encoding='utf8')
