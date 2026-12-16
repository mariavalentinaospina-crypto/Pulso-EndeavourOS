# Pulso | Servidor de aplicaciones bajo estrés
Universidad del Valle · Sede Tuluá · Sistemas Operativos

Pulso simula una red de 1.200 estaciones ambientales. Next.js 14 (App Router, TypeScript y pg) consulta 120.000 lecturas sintéticas en PostgreSQL 16. JupyterLab entrena una CNN en CPU y pgAdmin permite observar la actividad SQL. Todo se ejecuta en una misma máquina Linux. Solo se publican puertos de loopback. Usa el navegador dentro de EndeavourOS.

## 1. Instalación en EndeavourOS x86_64

Usa una VM de laboratorio con 4 vCPU, preferiblemente 12–16 GiB de RAM y 25 GiB de disco libre. Comprueba que quedan al menos 8 GiB disponibles antes de la actividad de IA, como recomienda la guía. Extrae el ZIP en tu carpeta personal, dentro del sistema de archivos Linux. Abre una terminal en Pulso como usuario normal y usa Bash.

```bash
bash
sudo pacman -Syu --needed docker docker-compose docker-buildx htop sysstat procps-ng python openssl git
sudo systemctl enable --now docker
bash preparar.sh
sudo docker compose config --quiet
sudo docker compose up -d --build
sudo docker compose ps
sudo docker network ls
free -h
nproc
df -h /
vmstat 1 5
curl -fsS http://127.0.0.1:3000/api/lab
```

Espera a que finalicen las descargas y arranquen los servicios. Ante un error usa `sudo docker compose logs --tail 50 web db jupyter pgadmin`. Si se actualizó el kernel y Docker falla al crear redes, reinicia la VM y repite el arranque. El archivo .env se crea una vez. Consérvalo junto a los volúmenes. Evita mostrarlo en video.

| Servicio | Acceso desde EndeavourOS |
|---|---|
| Pulso | http://127.0.0.1:3000 |
| JupyterLab | http://127.0.0.1:8888 · consulta el valor de TOKEN con `grep '^TOKEN=' .env` |
| pgAdmin | http://127.0.0.1:5050 · admin@pulso.edu.co y valor de ADMIN_PASS |
| PostgreSQL | En pgAdmin registra el servidor Pulso, host db, puerto 5432, base pulso, usuario postgres y valor de DB_PASS. Usa el editor SQL para abrir actividad.sql. |

El proyecto es independiente porque los adjuntos no incluyen un Compose previo. Para integrarlo en una pila existente haz copia del YAML, comprueba puertos y nombres y conserva sus servicios. Añade web en la misma red que PostgreSQL, configura PGHOST con el nombre del servicio y usa una base pulso vacía dedicada. Un administrador debe inicializar esa base con el SQL de init.sh y la variable psql clave. El directorio de inicialización solo se procesa al crear un volumen nuevo. Los scripts de captura presuponen los nombres de este paquete. Evita ejecutar la práctica sobre datos reales.

## 2. Ensayo y captura

Mantén abierta una sola pestaña del panel. Las operaciones tienen duración y concurrencia finitas. Los trabajadores del navegador esperan cada respuesta y descansan 150 ms. El navegador puede limitar conexiones o ralentizar pestañas en segundo plano. La concurrencia solicitada difiere de las sesiones SQL activas. La sonda excluye su propio PID. No expongas el panel fuera del equipo.

1. Terminal A, ejecuta `htop -d 5`. F5 muestra el árbol y F4 filtra. Busca node, next-server, postgres y python. Compara PID con `sudo docker compose top`. El filtro docker puede ocultarlos.
2. Terminal B, ejecuta `sudo docker compose stats`. Terminal C, ejecuta `vmstat -t -y 2`. Terminal D, ejecuta `iostat -txz -y 2`. Captura pantallas legibles de las cuatro vistas por escenario.
3. Desde otra terminal en Pulso, usa `bash medir.sh reposo 60`. El recopilador solicita sudo solo para Docker si hace falta. Los archivos incluyen fecha, fase, procesos, contenedores, bloqueos, WAL y métricas CSV. El muestreo también tiene un coste, por lo que se mantiene en reposo.
4. Repite la captura cambiando la etiqueta y los segundos según la tabla. Inicia cada prueba antes de la captura. Espera a que se estabilice el sistema entre pruebas independientes. Registra hora, duración, concurrencia, errores y tamaño del lote.

| Etiqueta | Captura (s) | Acción |
|---|---:|---|
| reposo | 60 | Panel abierto, sin pruebas |
| http | 30 | HTTP durante 60 s, 2 trabajadores. El cálculo local ocupa el hilo de Node. |
| consulta | 30 | Consulta durante 60 s. PostgreSQL combina tablas y ordena valores para el percentil. |
| lote | 30 | Lote durante 60 s, 25 filas. Compara el incremento de wal_bytes y la escritura del dispositivo. |
| bloqueo | 30 | Bloqueo durante 60 s, 2 trabajadores. Una sesión conserva la fila 250 ms. Busca wait_event_type = Lock y el PID bloqueador. |
| ia | 60 | Solo Pulso.ipynb, secciones 1–4. Interrumpe y reinicia el kernel al finalizar esta fase. |
| simultaneo | 300 | HTTP y Consulta a 480 s con dos trabajadores cada una. Ejecuta enseguida el cuaderno, de la sección 1 a la 4 sin pausa. Empieza a medir cuando veas lotes. |
| optimizado | 60 | Mantén ambas cargas y aplica el límite indicado abajo. Verifica que siguen avanzando los lotes. |
| recuperacion | 60 | Detén todo desde el panel, interrumpe el kernel y espera dos minutos antes de medir. |

Para limitar Jupyter mientras entrena y luego restaurar la cuota, ejecuta en Bash lo siguiente. Mantén visibles las pruebas durante toda la captura. Si se interrumpen, repite la comparación con iguales parámetros.

```bash
id_ia=$(sudo docker compose ps -q jupyter)
sudo docker update --cpus 1 "$id_ia"
bash medir.sh optimizado 60
sudo docker update --cpus 2 "$id_ia"
```

Si cae la memoria disponible, aparecen errores reiterados o la interfaz pierde respuesta, detén las pruebas y el kernel. Como alternativa usa `sudo docker compose stop web jupyter`. Interrumpir vmstat solo detiene el monitor. El panel deja de emitir solicitudes al parar, una sentencia ya enviada puede concluir. Hay cinco operaciones simultáneas por proceso web, cuatro segundos de límite SQL y un máximo de 250.000 filas solicitadas por proceso (422 al alcanzar el límite). El contador se reinicia al reiniciar web. Comprueba espacio libre y conserva los datos antes de repetir.

## 3. Lectura de resultados

Ejecuta `python resumen.py` y consulta registros/resumen.csv. CPU se calcula por diferencias en /proc/stat, descontando idle e iowait. RAM es 100 × (1 − MemAvailable/MemTotal). Los porcentajes son del Linux de la VM. Docker informa por contenedor y puede superar 100 % de CPU. La sonda mide el GET local que consulta pg_stat_activity, separado de la latencia media de cada tarjeta. El p95 usa rango superior y excluye errores, que se cuentan aparte. La CPU y RAM corresponden al intervalo iniciado en la hora registrada.

El notebook original está en original/ y queda fuera del montaje. Su IMG_SIZE es 5000. La primera matriz densa tiene 262144 × 4096 pesos float32. Reducir solo la imagen deja intactos esos 4 GiB. Pulso.ipynb conserva tres convoluciones, retropropagación y Adam, cambia pooling a 8 × 8, capas densas a 512, imagen a 512, lote a 1 y trabajadores a 0. El bucle se detiene al comprobar 480 s entre lotes. cuadernos/tiempos.csv añade por lote tiempo Unix, época, índice, segundos y RSS en bytes. Separa las corridas por hora. El perfil es una adaptación que debes declarar. No garantiza saturación ni reproduce el coste del original.

## 4. Entrega

- E1 y E3. Revisa los archivos antes de publicar. Limpia las salidas del cuaderno y comprueba los permisos de redistribución del material docente. Dentro de Pulso ejecuta `git init -b main`, `git add .`, `git status` y `git commit -m "Laboratorio Pulso en EndeavourOS"`. Con tu repositorio vacío creado, usa `git remote add origin URL_DEL_REPOSITORIO` y `git push -u origin main`. Sustituye la URL por la real.
- E2. Sigue VIDEO.md. Revisa audio, participantes, duración y permisos del enlace antes de entregar.
- E4. Abre informe.tex en un proyecto LaTeX con IEEEtran y compila con pdfLaTeX dos veces. Completa los campos, añade capturas y verifica al menos cuatro páginas finales.
- E5. En cada carpeta de registros guarda htop.png, vmstat.png, iostat.png y docker.png y un archivo de texto con la explicación de cada imagen (por ejemplo htop.txt). Ejecuta `python evidencias.py`, abre registros/evidencias.html e imprime a PDF en horizontal. Adjunta todos los TXT y CSV. Revisa que no aparezcan credenciales.
- Para cerrar usa `sudo docker compose down`. Los volúmenes persisten.

Paquetes de referencia en [Arch Linux](https://archlinux.org/packages/extra/x86_64/docker-compose/) y documentación técnica en las referencias del informe.
