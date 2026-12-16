#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
motor=(docker)
if ! docker info >/dev/null 2>&1; then
  sudo -v
  motor=(sudo docker)
fi
[[ ${1:-} =~ ^[a-z0-9_]+$ && ${2:-} =~ ^[1-9][0-9]*$ ]] || { echo 'Uso: bash medir.sh reposo 60'; exit 1; }
dir="registros/$(date +%Y%m%d_%H%M%S)_$1"
mkdir -p "$dir"
echo "Guardando en $dir"
{ date -Is; cat /etc/os-release; uname -r; free -h; nproc; df -h /; "${motor[@]}" compose ps; "${motor[@]}" network ls; } > "$dir/equipo.txt"
n=$(( ($2 + 1)/2 ))
vmstat -t -y 2 "$n" > "$dir/vmstat_$1.txt" & vm=$!
iostat -txz -y 2 "$n" > "$dir/iostat.txt" & io=$!
fin=$((SECONDS+$2))
(
  while (( SECONDS < fin )); do
    date -Is
    "${motor[@]}" compose stats --no-stream
    "${motor[@]}" compose top
    "${motor[@]}" compose exec -T db psql -U postgres -d pulso < actividad.sql
    sleep 2
  done
) > "$dir/servicios.txt" 2>&1 & sv=$!
trap 'kill "$vm" "$io" "$sv" 2>/dev/null || true; exit 130' INT TERM
python medir.py "$dir" "$2"
wait "$vm" "$io" "$sv"
python resumen.py
echo "Captura finalizada en $dir"
