# Guion de sustentación · 15 minutos

Cada integrante se presenta y narra al menos una comparación con datos de la pantalla. Graba la máquina real, sin mostrar .env, URL con token ni contraseñas.

| Tiempo | Mostrar y explicar |
|---|---|
| 00:00–00:50 | Nombres, objetivo y por qué los contenedores compiten por recursos del mismo kernel. |
| 00:50–01:50 | EndeavourOS, vCPU, RAM disponible, docker compose ps, htop y docker stats en reposo. |
| 01:50–04:50 | Dedica 45 s a cada tarjeta por separado. Muestra Inicio y Detener, PID, métrica y efecto. Contrasta una espera por fila con una consulta que consume CPU. |
| 04:50–06:00 | Solo IA. Explica el cambio de la capa densa y muestra RSS y segundos por lote. Reinicia el kernel. |
| 06:00–06:40 | Inicia HTTP y Consulta, ejecuta el cuaderno y confirma solapamiento. |
| 06:40–11:40 | Mantén cinco minutos completos de carga conjunta. Muestra htop, vmstat, iostat, docker stats y actividad.sql. Relaciona un cambio con su hora y su proceso. |
| 11:40–12:40 | Aplica la cuota de una CPU y compara la latencia y el ritmo de entrenamiento. Restaura la cuota. |
| 12:40–15:00 | Detén cargas, interrumpe el kernel y analiza la evidencia durante la espera de dos minutos. Muestra recuperación y concluye. |

Amplía los tiempos si tarda en arrancar el modelo. Conserva cinco minutos de solapamiento efectivo. Si la sonda falla, explica cuántas muestras faltaron. Si no aparece swap o saturación, informa el resultado observado.
