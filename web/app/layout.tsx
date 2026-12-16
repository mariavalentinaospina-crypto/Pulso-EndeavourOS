import './style.css'
export const metadata = {title:'Pulso · Laboratorio de sistemas'}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="es"><body>{children}</body></html>
}
