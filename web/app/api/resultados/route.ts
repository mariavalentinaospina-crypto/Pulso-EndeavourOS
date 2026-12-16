import {readFile} from 'node:fs/promises'

export const dynamic='force-dynamic'

// El cliente solo recibe los campos numéricos del resumen y el equipo configurado.
export async function GET(){
  const team=(process.env.INTEGRANTES||'Juan Alejandro Askar Patiño 2559797;Jhoan Sebastián López Gómez 2559762;Maria Valentina Ospina Espinosa 2559760').split(';').map(s=>s.trim()).filter(Boolean)
  try{
    const csv=await readFile('registros/resumen.csv','utf8')
    const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>line.split(','))
      .filter(([name,...values])=>/^\d{8}_\d{6}_[a-z0-9_]+$/.test(name) &&
        values.length>=7 && values.every(x=>x===''||Number.isFinite(Number(x))))
    return Response.json({team,rows:rows.reverse()})
  }catch(e){
    if((e as NodeJS.ErrnoException).code==='ENOENT')return Response.json({team,rows:[]})
    return Response.json({team,rows:[],error:true},{status:500})
  }
}
