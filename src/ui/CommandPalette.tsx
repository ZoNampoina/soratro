import {useEffect,useRef,useState} from 'react';
import {Dialog} from './Dialog';

export type WorkshopCommand={label:string;group:string;keywords?:string;run:()=>void};
const normalized=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase();
export function CommandPalette({commands,close}:{commands:WorkshopCommand[];close:()=>void}){
  const [value,setValue]=useState('');
  const search=useRef<HTMLInputElement>(null);
  useEffect(()=>{search.current?.focus({preventScroll:true});},[]);
  const words=normalized(value).trim().split(/\s+/).filter(Boolean);
  const visible=commands.filter(c=>words.every(w=>normalized(c.label+' '+c.group+' '+(c.keywords??'')).includes(w)));
  const run=(c:WorkshopCommand)=>{close();c.run();};
  return <Dialog title="Commandes de l’atelier" subtitle="Tape une action, puis Entrée pour ouvrir le premier résultat." className="workshop-command-dialog" onClose={close}>
    <div className="workshop-command-body">
      <input ref={search} type="search" aria-label="Chercher une commande" placeholder="Ex. paroles, piano roll, PDF…" value={value} onChange={e=>setValue(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&visible[0]){e.preventDefault();run(visible[0]);}}}/>
      {visible.length===0&&<p role="status">Aucune commande ne correspond.</p>}
      <ul>{visible.map(c=><li key={c.label}><button onClick={()=>run(c)}>{c.label}<small>{c.group}</small></button></li>)}</ul>
    </div>
  </Dialog>;
}
