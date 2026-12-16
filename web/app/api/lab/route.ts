import { Pool } from 'pg'
import { readFile } from 'node:fs/promises'
import { pbkdf2Sync } from 'node:crypto'

export const dynamic = 'force-dynamic'
const db = new Pool({max:6, application_name:'pulso',statement_timeout:4000,connectionTimeoutMillis:3000})
db.on('error', e=>console.error(e.message))

// /proc refleja el Linux anfitrión. El navegador calcula CPU entre dos lecturas.
export async function GET(){
  const [stat,mem]=await Promise.all(['stat','meminfo'].map(f=>readFile('/proc/'+f,'utf8')))
  const ticks=stat.split('\n')[0].trim().split(/\s+/).slice(1,9).map(Number)
  const kb=(key:string)=>Number(mem.match(new RegExp(key+':\\s+(\\d+)'))?.[1])
  const result=await db.query("SELECT count(*)::int AS active FROM pg_stat_activity WHERE application_name='pulso' AND state='active' AND pid<>pg_backend_pid()")
  return Response.json({total:ticks.reduce((a,b)=>a+b,0),idle:ticks[3]+ticks[4],
    ram:100*(1-kb('MemAvailable')/kb('MemTotal')),active:result.rows[0].active})
}

// Solo cuatro operaciones cerradas sobre datos sintéticos del laboratorio.
let pending=0, written=0
export async function POST(req:Request){
  if(req.headers.get('x-pulso')!=='local' || req.headers.get('sec-fetch-site')!=='same-origin'
    || !/^http:\/\/(localhost|127\.0\.0\.1):3000$/.test(req.headers.get('origin')||'')) return new Response(null,{status:403})
  const {mode,batch}=await req.json()
  if(pending>=5) return new Response(null,{status:429})
  pending++
  try{
    switch(mode){
      case 'HTTP':
        // Trabajo fijo del event loop, sin destinos externos.
        pbkdf2Sync('estacion','pulso',18000,32,'sha256')
        break
      case 'Consulta':
        await db.query('SELECT zona, avg(valor), percentile_cont(0.9) WITHIN GROUP (ORDER BY valor) FROM lecturas JOIN estaciones ON estacion=estaciones.id GROUP BY zona')
        break
      case 'Lote':
        if(!Number.isInteger(batch)||batch<1||batch>100||written+batch>250000)
          return new Response(null,{status:422})
        written+=batch
        await db.query('INSERT INTO muestras(valor) SELECT random() FROM generate_series(1,$1::int)',[batch])
        break
      case 'Bloqueo':
        // El UPDATE mantiene la fila ocupada hasta el final de esta sentencia.
        await db.query('WITH t AS (UPDATE turno SET contador=contador+1 WHERE id=1 RETURNING id) SELECT pg_sleep(0.25) FROM t')
        break
      default:return new Response(null,{status:400})
    }
    return new Response(null,{status:204})
  }catch(e){console.error(e);return new Response(null,{status:503})}
  finally{pending--}
}
