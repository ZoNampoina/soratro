import {useEffect,useRef,useState} from 'react';
import {SIGNATURES,TONICS,noteName,type Project,type Signature,type Tonic} from '../music/model';
import {midiToSolfa} from '../solfa/converter';
import {DEFAULT_GEMINI_MODEL,projectFromMedia,transcribeYouTube,type MediaResult} from '../media/transcription';
import {transcribeLocal} from '../media/local';
import {Dialog} from './Dialog';

export default function MediaScoreDialog({onClose,onCreate}:{onClose:()=>void;onCreate:(p:Project)=>Promise<void>}){
 const [mode,setMode]=useState<'file'|'youtube'>('file');
 const [file,setFile]=useState<File>(),[url,setUrl]=useState(''),[key,setKey]=useState(''),[model,setModel]=useState(DEFAULT_GEMINI_MODEL);
 const [result,setResult]=useState<MediaResult>(),[error,setError]=useState(''),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[progress,setProgress]=useState(0);
 const [title,setTitle]=useState(''),[tempo,setTempo]=useState('120'),[tonic,setTonic]=useState<Tonic>('C'),[signature,setSignature]=useState<Signature>('4/4');
 const active=useRef<AbortController|undefined>(undefined); const mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;active.current?.abort();};},[]);
 async function analyze(){
  if(active.current||(!file&&mode==='file')||saving)return;
  const controller=new AbortController();active.current=controller;
  const timer=mode==='youtube'?setTimeout(()=>controller.abort(new Error('Gemini n’a pas répondu à temps. Réessayez ou utilisez un fichier audio.')),180000):undefined;
  setError('');setResult(undefined);setProgress(0);setBusy(true);
  try{
   const draft=mode==='file'?await transcribeLocal(file!,controller.signal,setProgress):await transcribeYouTube(url,key,model.trim(),controller.signal);
   if(!mounted.current||controller.signal.aborted)return;
   setResult(draft);if(mode==='youtube')setKey('');if(draft.tonic)setTonic(draft.tonic);if(draft.signature)setSignature(draft.signature);
   if(draft.bpm)setTempo(String(Math.round(draft.bpm)));
   setTitle(mode==='file'?(file!.name.replace(/\.[^.]+$/,'').slice(0,120)||'Transcription audio'):'Transcription YouTube');
  }catch(e){if(mounted.current)setError(e instanceof Error?e.message:'Analyse impossible.');}
  finally{if(timer!==undefined)clearTimeout(timer);active.current=undefined;if(mounted.current)setBusy(false);}
 }
 async function save(){
  if(saving||!result)return;
  setSaving(true);setError('');
  try{await onCreate(projectFromMedia(result,{title,bpm:Number(tempo),tonic,signature}));}
  catch(e){if(mounted.current){setError(e instanceof Error?e.message:'Enregistrement impossible.');setSaving(false);}}
 }
 return <Dialog title="Nouvelle partition à partir de média" subtitle="Transcrire, relire, puis créer une partition modifiable." onClose={()=>{if(!saving)onClose();}}>
  <form className="project-form media-score-form" onSubmit={e=>{e.preventDefault();void (result?save():analyze());}}>
   <label>Source<select aria-label="Source" value={mode} disabled={busy||saving} onChange={e=>{setMode(e.target.value as typeof mode);setResult(undefined);setError('');}}>
    <option value="file">Fichier audio local</option><option value="youtube">Lien YouTube public</option></select></label>
   {mode==='file'?<>
    <label>Fichier audio<input type="file" accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac,.opus" disabled={busy||saving} onChange={e=>{setFile(e.target.files?.[0]);setResult(undefined);setError('');}}/></label>
    <p className="layout-help">Sans Internet ni clé. Idéal pour un sax, une voix ou une mélodie isolée, une note à la fois. Jusqu’à 15 min et 80 Mo.</p>
   </>:<>
    <label>Lien YouTube<input type="url" value={url} onChange={e=>{setUrl(e.target.value);setResult(undefined);setError('');}} disabled={busy||saving} required placeholder="https://www.youtube.com/watch?v=…"/></label>
    {!result&&<>
    <label>Clé API Gemini<input type="password" spellCheck={false} autoComplete="off" required value={key} onChange={e=>setKey(e.target.value)} disabled={busy}/></label>
    <details><summary>Modèle Gemini</summary><label>Identifiant du modèle<input value={model} onChange={e=>setModel(e.target.value)} disabled={busy}/></label></details>
    </>}
    <p className="layout-help">Le lien public est envoyé à Google Gemini avec votre clé, qui n’est pas enregistrée. Le résultat est un brouillon à relire, surtout pour les accords et les mixes.</p>
   </>}
   {busy&&<div role="status">{mode==='file'?<>Analyse locale… <progress max={1} value={progress}/></>:'Gemini analyse la vidéo…'}</div>}
   {result&&<section className="media-score-review" aria-label="Aperçu des notes">
    <p><strong>{result.notes.length} notes</strong> · Dernière note à {result.notes.reduce((t,n)=>Math.max(t,n.end),0).toFixed(1)} s</p>
    <label>Titre de la partition<input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={120}/></label>
    <div className="form-grid">
     <label>Tonalité Solfa<select value={tonic} onChange={e=>setTonic(e.target.value as Tonic)}>{TONICS.map(t=><option key={t} value={t}>Do = {t}</option>)}</select></label>
     <label>Mesure<select value={signature} onChange={e=>setSignature(e.target.value as Signature)}>{SIGNATURES.map(s=><option key={s}>{s}</option>)}</select></label>
    </div>
    <label>Tempo (noires/min)<input type="number" required min={20} max={300} value={tempo} onChange={e=>setTempo(e.target.value)}/></label>
    <p className="layout-help">{result.tonic?'Tonalité proposée à vérifier.':'Tonalité non déterminée : choisissez le Do de référence.'} Ce réglage change les syllabes Solfa, pas les hauteurs du piano roll.</p>
    <ol className="media-note-list">{result.notes.slice(0,8).map((n,i)=><li key={i}><time>{n.start.toFixed(2)} s</time><span>{noteName(n.pitch)} → <strong>{midiToSolfa(n.pitch,tonic)}</strong></span>{n.part&&<span>{n.part}</span>}</li>)}</ol>
   </section>}
   {error&&<p role="alert">{error}</p>}
   <div className="dialog-actions">
    <button type="button" onClick={onClose} disabled={saving}>Annuler</button>
    <button className="primary-button" disabled={busy||saving||(!result&&mode==='file'&&!file)}>{saving?'Enregistrement…':result?'Créer la partition':'Analyser'}</button>
   </div>
  </form>
 </Dialog>;
}
