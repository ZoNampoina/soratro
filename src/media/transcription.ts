import {createProject,makeNote,SIGNATURES,signatureInfo,TONICS,type Project,type Signature,type Tonic} from '../music/model.ts';
import {addVoice} from '../music/voices.ts';

export const MAX_MEDIA_SECONDS=900;
export const MAX_MEDIA_BYTES=80*1024*1024;
export const DEFAULT_GEMINI_MODEL='gemini-3.5-flash-lite';
export type MediaNote={pitch:number;start:number;end:number;part?:string};
export type MediaResult={notes:MediaNote[];bpm?:number;tonic?:Tonic;signature?:Signature};
export type MediaSettings={title:string;bpm:number;tonic:Tonic;signature:Signature};

export function publicYouTubeLink(input:string):string {
 const url=new URL(input.trim());
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw new Error('Utilisez un lien YouTube public en HTTPS.');
 const path=url.pathname.split('/').filter(Boolean);
 const id=url.hostname==='youtu.be'&&path.length===1?path[0]:
  ['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)?
   url.pathname==='/watch'?url.searchParams.get('v'):['shorts','live','embed'].includes(path[0])&&path.length===2?path[1]:null:null;
 if(!id||!/^[-_a-zA-Z0-9]{11}$/.test(id))throw new Error('Lien vidéo YouTube invalide.');
 return 'https://www.youtube.com/watch?v='+id;
}

export function suggestedTonic(notes:MediaNote[]):Tonic|undefined{
 if(new Set(notes.map(n=>n.pitch%12)).size<4)return;
 const bins=Array<number>(12).fill(0); for(const n of notes)bins[n.pitch%12]+=Math.min(3,n.end-n.start);
 const profile=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
 const ranked=TONICS.map((tonic,k)=>({tonic,score:bins.reduce((a,b,i)=>a+b*profile[(i-k+12)%12],0)})).sort((a,b)=>b.score-a.score);
 if(ranked[0].score>ranked[1].score*1.035)return ranked[0].tonic;
}

export function normalizeMedia(raw:unknown):MediaResult{
 if(!raw||typeof raw!=='object')throw new Error('Réponse de transcription illisible.');
 const x=raw as Record<string,unknown>;
 if(!Array.isArray(x.notes)||x.notes.length>5000)throw new Error('Nombre de notes invalide ou trop élevé (5 000 maximum).');
 const notes:MediaNote[]=x.notes.flatMap(n=>{
  if(!n||typeof n!=='object'||!Number.isInteger(n.pitch)||n.pitch<0||n.pitch>127||
     !Number.isFinite(n.start)||!Number.isFinite(n.end)||n.start<0||n.end<=n.start||
     n.end>MAX_MEDIA_SECONDS||n.end-n.start<.015)return [];
  return [{pitch:n.pitch,start:n.start,end:n.end,part:typeof n.part==='string'?n.part.trim().slice(0,40)||undefined:undefined}];
 }).sort((a,b)=>a.start-b.start||a.end-b.end||a.pitch-b.pitch);
 if(!notes.length)throw new Error('Aucune note exploitable. Essayez une piste où la mélodie est bien isolée.');
 const seen=new Set<string>();
 const unique=notes.filter(n=>{const id=JSON.stringify([n.pitch,n.start,n.end,n.part]);if(seen.has(id))return false;seen.add(id);return true;});
 return {notes:unique,bpm:typeof x.bpm==='number'&&x.bpm>=20&&x.bpm<=300?x.bpm:undefined,
  tonic:TONICS.includes(x.tonic as Tonic)?x.tonic as Tonic:suggestedTonic(unique),
  signature:SIGNATURES.includes(x.signature as Signature)?x.signature as Signature:undefined};
}

export function projectFromMedia(result:MediaResult,settings:MediaSettings):Project{
 const {notes}=normalizeMedia(result);
 const {title,bpm,tonic,signature}=settings;
 if(!Number.isFinite(bpm)||bpm<20||bpm>300||!TONICS.includes(tonic)||!SIGNATURES.includes(signature))throw new Error('Vérifiez le tempo, la tonalité et la mesure.');
 const p=createProject({title:title.slice(0,180),tempo:bpm,tonic,timeSignature:signature});
 p.tracks=[]; const lanes=new Map<string,{index:number;end:number}[]>();
 for(const n of notes){
  const part=n.part||'Transcription'; const group=lanes.get(part)??[];
  if(!lanes.has(part))lanes.set(part,group);
  let lane=group.find(l=>l.end<=n.start+1e-7);
  if(!lane){addVoice(p,part+(group.length?' '+(group.length+1):''));lane={index:p.tracks.length-1,end:0};group.push(lane);}
  const t=p.tracks[lane.index]; const event=makeNote(t.id,n.pitch,n.start*bpm/60,(n.end-n.start)*bpm/60,bpm);
  t.events.push(event);lane.end=n.end;
 }
 p.settings.rehearsalVoice=p.tracks[0].id;
 const latest=notes.reduce((a,n)=>Math.max(a,n.end),0)*bpm/60;
 p.settings.measureCount=Math.max(1,Math.ceil(latest/signatureInfo(signature).barBeats-1e-9));
 p.settings.loopEnd=Math.max(signatureInfo(signature).barBeats,latest);
 return p;
}

export async function transcribeYouTube(input:string,key:string,model:string,signal?:AbortSignal):Promise<MediaResult>{
 let url:string;try{url=publicYouTubeLink(input);}catch{throw new Error('Collez l’adresse HTTPS d’une vidéo YouTube publique.');}
 if(!key.trim()||!/^gemini-[a-z0-9.-]{3,65}$/i.test(model))throw new Error('Indiquez une clé Gemini et un modèle Gemini valides.');
 const instruction='Listen to the audio and make a draft transcription of the clearly audible pitches. Return MIDI integers (C4=60) and start/end seconds from the beginning, covering the full video up to 900 seconds, max 5000 notes. Keep different instruments in different short part names; overlapping notes are allowed. Mark uncertain global fields by omitting them, and do not invent unclear notes. bpm in quarter-note beats per minute; tonic is the movable-do major reference, allowed C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B. signature should be one of 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8, 12/8.';
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
  method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':key.trim()},
  body:JSON.stringify({model,store:false,input:[{type:'text',text:instruction},{type:'video',uri:url}],
   response_format:{type:'text',mime_type:'application/json',schema:{type:'object',required:['notes'],properties:{
    notes:{type:'array',items:{type:'object',required:['pitch','start','end'],properties:{pitch:{type:'integer'},start:{type:'number'},end:{type:'number'},part:{type:'string'}}}},
    bpm:{type:'number'},tonic:{type:'string'},signature:{type:'string'}}}}})
 });
 if(!response.ok){
  if(response.status===429)throw new Error('Quota Gemini atteint (429). Réessayez après le renouvellement ou importez un fichier audio en local.');
  if([401,403].includes(response.status))throw new Error('Gemini a refusé la clé ou l’accès au modèle. Vérifiez les autorisations de votre clé.');
  if(response.status===404)throw new Error('Ce modèle Gemini est indisponible pour cette clé. Choisissez un modèle compatible avec les liens YouTube.');
  throw new Error('Gemini n’a pas pu lire ce lien ('+response.status+'). Vérifiez que la vidéo est publique ou importez un fichier audio.');
 }
 const body=await response.json();
 if(body?.status&&body.status!=='completed')throw new Error('Gemini n’a pas terminé la transcription. Essayez un extrait plus court.');
 const steps:Array<{type?:string;content?:Array<{type?:string;text?:string}>}>=Array.isArray(body?.steps)?body.steps:[];
 const answer=steps.filter(step=>step.type==='model_output'&&Array.isArray(step.content))
  .flatMap(step=>step.content!).filter(part=>part.type==='text'&&typeof part.text==='string').map(part=>part.text).join('');
 if(!answer)throw new Error('Gemini n’a renvoyé aucune transcription pour cette vidéo.');
 let decoded:unknown;try{decoded=JSON.parse(answer);}catch{throw new Error('Gemini a renvoyé une transcription incomplète ou illisible.');}
 return normalizeMedia(decoded);
}
