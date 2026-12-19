"""Genera el segundo anexo de Pulso (requiere reportlab y Pillow)."""
from pathlib import Path
import csv
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit

base=Path(__file__).resolve().parent
caps=base/'capturas-2026-12-18'
with (caps/'indice.csv').open(encoding='utf-8') as f:
    rows=list(csv.DictReader(f))
c=canvas.Canvas(str(base/'Evidencias-Pulso-2026-12-18.pdf'),pagesize=letter)
c.setTitle('Pulso - Anexo de evidencias del 18 de diciembre de 2026')
c.setAuthor('Universidad del Valle - Sistemas Operativos')
W,H=letter; L=40; R=W-40; width=R-L
names=['Reposo','Carga HTTP','Consulta SQL','Inserción por lotes','Bloqueo','Entrenamiento IA','Carga simultánea','Cuota reducida de IA','Recuperación']
tools={'docker':'Docker stats','htop':'htop','vmstat':'vmstat','iostat':'iostat'}
def center(s,y,size=10,font='Times-Roman'):
    c.setFont(font,size);c.drawCentredString(W/2,y,s)
def para(s,y,size=11,font='Times-Roman',x=L,w=width,leading=14):
    c.setFont(font,size)
    for line in simpleSplit(s,font,size,w):
        c.drawString(x,y,line);y-=leading
    return y
def footer(n):
    c.setLineWidth(.3);c.line(L,36,R,36)
    c.setFont('Times-Roman',8);c.drawString(L,22,'Universidad del Valle | Sistemas Operativos | 2026-2')
    c.drawRightString(R,22,str(n));c.showPage()
def fig(row,n,title,top,maxheight=245):
    path=caps/row['archivo']
    with Image.open(path) as im: iw,ih=im.size
    scale=min(width/iw,maxheight/ih);dw,dh=iw*scale,ih*scale
    c.drawImage(str(path),(W-dw)/2,top-dh,dw,dh)
    para(f"Fig. {n}. {title}. Captura: {row['hora_local']} (UTC-5).",top-dh-15,10,leading=12)
center('Anexo de evidencias de monitoreo de Pulso',748,21)
center('Registro complementario del 18 de diciembre de 2026',722,13)
center('Juan Alejandro Askar Patiño (2559797), Jhoan Sebastián López Gómez (2559762)',694,10)
center('Maria Valentina Ospina Espinosa (2559760)',680,10)
center('Ingeniería de Sistemas, Universidad del Valle, Sede Tuluá',663,10,'Times-Italic')
center('Sistemas Operativos, 2026-2',649,10,'Times-Italic')
y=para('Resumen—Se documentan nueve escenarios de operación de Pulso en Docker Desktop y WSL2. Este anexo reúne 36 capturas de las cuatro herramientas de monitoreo y cinco imágenes complementarias del cuaderno Jupyter. Las capturas son instantáneas sucesivas, no mediciones sincronizadas.',620,10,'Times-Bold')
y=para('Palabras clave—Docker, WSL2, PostgreSQL, PyTorch, monitoreo de recursos.',y-8,10,'Times-Italic')
center('I. ÍNDICE DE EVIDENCIAS',y-20,11)
y-=38
c.setLineWidth(.5);c.line(L,y+11,R,y+11)
for x,s in [(L+3,'Escenario'),(L+275,'Figuras'),(L+386,'Herramientas')]:
    c.setFont('Times-Bold',10);c.drawString(x,y,s)
c.line(L,y-5,R,y-5)
for i,name in enumerate(names):
    y-=19
    for x,s in [(L+3,name),(L+275,f'{4*i+1}–{4*i+4}'),(L+386,'4')]:
        c.setFont('Times-Roman',10);c.drawString(x,y,s)
y-=19
for x,s in [(L+3,'Cuaderno Jupyter'),(L+275,'37–41'),(L+386,'5 imágenes')]:
    c.drawString(x,y,s)
c.line(L,y-5,R,y-5)
center('II. ALCANCE DEL REGISTRO',y-30,11)
y=para('El material se conserva como registro visual del 18 de diciembre y no reemplaza los datos de las mediciones cuantitativas del día 16. Las etiquetas de los escenarios siguen la secuencia de entrega. No se repitieron las pruebas ni se recalcularon promedios, latencias o percentiles a partir de las imágenes. La ejecución en EndeavourOS no queda acreditada por este registro de WSL2.',y-53,10,leading=13)
footer(1)
for i,name in enumerate(names):
    for part in range(2):
        center(f'{i+1}. {name.upper()}' + (' (CONTINUACIÓN)' if part else ''),748,12,'Times-Roman')
        para('Capturas del escenario suministradas durante el registro manual.',722,10)
        for j,top in enumerate((688,365)):
            n=4*i+2*part+j
            row=rows[n]
            fig(row,n+1,f'{name} — {tools[row["herramienta"]]}',top)
        footer(2+2*i+part)
titles=['Configuración del sistema y monitor','Datos sintéticos: 50 imágenes de 512 × 512','Modelo neuronal: 9.027.722 parámetros','Primer intento: error NameError','Entrenamiento en ejecución: lote 2']
for part in range(3):
    center('III. EVIDENCIAS COMPLEMENTARIAS DE JUPYTER'+(' (CONT.)' if part else ''),748,12)
    para('Cuaderno Pulso.ipynb: configuración, modelo e inicio de entrenamiento.',722,10)
    for j,top in enumerate((688,365)):
        n=36+2*part+j
        if n<len(rows):
            fig(rows[n],n+1,titles[n-36],top)
    footer(20+part)
c.save()
