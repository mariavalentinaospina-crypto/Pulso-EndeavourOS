'use client'
import {useEffect,useRef,useState} from 'react'

const scenarios=[
  ['HTTP','Cálculo local en Node.js'],
  ['Consulta','JOIN y percentil por zona'],
  ['Lote','Escrituras en PostgreSQL'],
  ['Bloqueo','Actualización de una fila compartida']
]
function Test({mode,detail,stop}:{mode:string,detail:string,stop:number}){
  const [threads,setThreads]=useState(2),[seconds,setSeconds]=useState(30),[batch,setBatch]=useState(25)
  const [running,setRunning]=useState(false),[status,setStatus]=useState('En reposo')
  const job=useRef<AbortController|null>(null)
  useEffect(()=>()=>job.current?.abort(),[stop])
  async function start(){
    if(job.current)return
    const controller=new AbortController()
    job.current=controller
    const signal=controller.signal, end=Date.now()+seconds*1000
    let ok=0,errors=0,total=0,last=''
    setRunning(true);setStatus('Iniciando…')
    const timer=setTimeout(()=>controller.abort(),seconds*1000)
    // Una solicitud pendiente por trabajador y pausa entre muestras.
    async function worker(){
      while(!signal.aborted && Date.now()<end){
        const t=performance.now()
        try{
          const r=await fetch('/api/lab',{method:'POST',signal,headers:{'x-pulso':'local','Content-Type':'application/json'},body:JSON.stringify({mode,batch})})
          if(!r.ok){last='HTTP '+r.status;errors++;if(r.status===422)controller.abort()}
          else{ok++;total+=performance.now()-t}
        }catch{if(!signal.aborted){errors++;last='Red'}}
        setStatus(ok+' correctas · '+(ok?(total/ok).toFixed(1)+' ms':'—')+' · '+errors+' errores '+last)
        await new Promise(resolve=>setTimeout(resolve,150))
      }
    }
    await Promise.all(Array.from({length:threads},worker))
    clearTimeout(timer);job.current=null;setRunning(false)
  }
  return <article>
    <small>{running?'● EN CURSO':'○ INACTIVO'}</small><h2>{mode}</h2><p>{detail}</p>
    <fieldset disabled={running}>
      <label>Concurrencia<select value={threads} onChange={e=>setThreads(+e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Segundos<select value={seconds} onChange={e=>setSeconds(+e.target.value)}>{[15,30,60,120,360,480].map(n=><option key={n}>{n}</option>)}</select></label>
      {mode==='Lote'&&<label>Filas<select value={batch} onChange={e=>setBatch(+e.target.value)}>{[10,25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>}
    </fieldset>
    <footer><button onClick={()=>running?job.current?.abort():start()}>{running?'Detener':'Iniciar'}</button><span>{status}</span></footer>
  </article>
}
export default function Page(){
  const [stop,setStop]=useState(0),[stats,setStats]=useState(['—','—','—','—'])
  useEffect(()=>{
    let prev:{total:number,idle:number}|undefined,closed=false
    async function sample(){
      try{
        const t=performance.now(),r=await fetch('/api/lab',{cache:'no-store',signal:AbortSignal.timeout(6000)})
        const s=await r.json()
        if(closed)return
        const cpu=prev&&s.total>prev.total?(100*(1-(s.idle-prev.idle)/(s.total-prev.total))).toFixed(1)+'%':'—'
        setStats([cpu,s.ram.toFixed(1)+'%',String(s.active),Math.round(performance.now()-t)+' ms'])
        prev=s
      }catch{if(!closed)setStats(['Sin datos','—','—','—'])}
      if(!closed)setTimeout(sample,2000)
    }
    sample();return ()=>{closed=true}
  },[])
  return <main><header><div><small>ENDEAVOUROS / SISTEMAS OPERATIVOS</small><h1>Pulso</h1></div>
    <button onClick={()=>setStop(v=>v+1)}>Detener todo</button></header>
    <section>{['CPU · Linux','RAM · Linux','SQL activas','Sonda web + BD'].map((k,i)=><div key={k}>{k}<strong>{stats[i]}</strong></div>)}</section>
    <div className="grid">{scenarios.map(([mode,detail])=><Test key={mode} {...{mode,detail,stop}}/>)}</div>
    <p>Estaciones ambientales · Datos sintéticos · Latencia media de las operaciones correctas</p></main>
}
