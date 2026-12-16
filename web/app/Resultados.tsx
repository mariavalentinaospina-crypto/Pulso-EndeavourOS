'use client'
import {useEffect,useState} from 'react'

const labels=['Escenario','Muestras','CPU %','RAM %','SQL activas','Media ms','P95 ms','Errores','Lotes IA','s/lote','RSS MiB']
const names:Record<string,string>={http:'HTTP',consulta:'Consulta',reposo:'Reposo',lote:'Lote',bloqueo:'Bloqueo',ia:'Solo IA',simultaneo:'Simultáneo',optimizado:'Optimizado',recuperacion:'Recuperación'}
function title(id:string){return names[id.slice(16)]||id.slice(16).replaceAll('_',' ')}
function date(id:string){return id.slice(6,8)+'/'+id.slice(4,6)+'/'+id.slice(0,4)+' · '+id.slice(9,11)+':'+id.slice(11,13)+':'+id.slice(13,15)}
const tests=['Prueba','Inicio UTC','Duración s','Concurrencia','Filas/lote','Correctas','Errores','Media ms']
function download(rows:string[][],headers=labels){
  const csv=[headers,...rows].map(row=>row.join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  a.download=headers===labels?'pulso-resultados.csv':'pulso-pruebas.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export default function Resultados({runs,storageError}:{runs:string[][],storageError:boolean}){
  const [rows,setRows]=useState<string[][]>([]),[team,setTeam]=useState<string[]>([])
  const [editing,edit]=useState(false),[draft,setDraft]=useState('')
  const [metric,choose]=useState(2),[message,setMessage]=useState('Consultando registros…')
  useEffect(()=>{
    let closed=false
    async function update(){
      try{
        const r=await fetch('/api/resultados',{cache:'no-store',signal:AbortSignal.timeout(6000)})
        const data=await r.json()
        if(closed)return
        if(!r.ok)throw new Error()
        setRows(data.rows)
        setTeam(JSON.parse(localStorage.getItem('pulso-team')||'null')??data.team)
        setMessage('')
      }catch{if(!closed)setMessage('No se pudo actualizar el resumen. Se conservan los últimos datos disponibles.')}
    }
    update()
    const timer=setInterval(update,10000)
    return ()=>{closed=true;clearInterval(timer)}
  },[])
  const max=Math.max(metric===2||metric===3?100:1,...rows.map(r=>Number(r[metric]||0)))
  return <>
    <aside id="equipo">
      <div><small>INTEGRANTES · UNIVERSIDAD DEL VALLE</small>
        {team.length?<ul>{team.map((name,i)=>{
          const parts=name.match(/^(.+) (\d{7})$/)
          return <li key={i}>{parts?parts[1]:name}{parts&&<span>{parts[2]}</span>}</li>
        })}</ul>:<p>Agrega los nombres del equipo para la presentación.</p>}</div>
      <button className="secondary" onClick={()=>{setDraft(team.join('\n'));edit(!editing)}}>{editing?'Cancelar':'Editar equipo'}</button>
      {editing&&<form onSubmit={e=>{
        e.preventDefault()
        const list=Array.from(new Set(draft.split('\n').map(x=>x.trim()).filter(Boolean)))
        if(list.length)localStorage.setItem('pulso-team',JSON.stringify(list))
        else localStorage.removeItem('pulso-team')
        setTeam(list);edit(false)
      }}>
        <label>Un nombre por línea. Se guardan en este navegador.
          <textarea rows={4} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)}/>
        </label><button>Guardar nombres</button>
      </form>}
    </aside>
    <article id="resultados">
      <header><div><small>HISTORIAL DEL NAVEGADOR</small><h2>Pruebas del panel</h2></div>
        <nav>{runs.length>0&&<button onClick={()=>download(runs,tests)}>Descargar pruebas</button>}
        <button className="secondary" onClick={()=>window.print()}>Imprimir</button></nav>
      </header>
      {storageError&&<p role="alert">El navegador no permite conservar las pruebas. Descarga el CSV antes de cerrar.</p>}
      {runs.length===0?<p>Al detener o terminar una prueba, su resultado aparecerá aquí.</p>:
        <div className="scroll"><table><thead><tr>{tests.map(t=><th key={t}>{t}</th>)}</tr></thead>
        <tbody>{runs.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v||'—'}</td>)}</tr>)}</tbody></table></div>}
      <hr/>
      <header><div><small>HISTORIAL DEL LABORATORIO</small><h2>Resultados por escenario</h2></div>
        {rows.length>0&&<button className="secondary" onClick={()=>download(rows)}>Descargar escenarios</button>}
      </header>
      {message&&<p role="status">{message}</p>}
      {!message&&!rows.length&&<div className="empty"><b>Aún no hay capturas</b>
        <p>En la carpeta del proyecto, ejecuta <code>bash medir.sh reposo 60</code> para registrar un minuto. Los resultados aparecerán al finalizar.</p></div>}
      {rows.length>0&&<>
        <p>De la captura más reciente a la más antigua · Actualización cada 10 segundos</p>
        <label>Comparar por<select value={metric} onChange={e=>choose(Number(e.target.value))}>
          {[2,3,4,5,6,7,8,9,10].map(i=><option key={i} value={i}>{labels[i]}</option>)}
        </select></label>
        <div className="bars">{rows.map(r=><div className="bar" key={r[0]}>
          <div>{title(r[0])}<span>{date(r[0])}</span></div>
          <div className="track"><i style={{width:100*Number(r[metric]||0)/max+'%'}}/></div>
          <b>{r[metric]||'—'}</b></div>)}</div>
        <div className="scroll"><table><thead><tr>{labels.map(x=><th key={x}>{x}</th>)}</tr></thead>
          <tbody>{rows.map(r=><tr key={r[0]}><th scope="row">{title(r[0])}<span>{date(r[0])}</span></th>
            {labels.slice(1).map((x,i)=><td key={x}>{r[i+1]||'—'}</td>)}</tr>)}</tbody></table></div>
        <p>CPU, RAM y sesiones SQL son promedios. La media y el percentil 95 corresponden a la sonda web. Para IA se muestran la mediana de segundos por lote y el máximo de memoria residente. Un guion indica que falta la medición.</p>
      </>}
    </article>
  </>
}
