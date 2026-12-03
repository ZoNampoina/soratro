import {MAX_MEDIA_BYTES,MAX_MEDIA_SECONDS,type MediaResult} from './transcription.ts';
export async function transcribeLocal(file:File,signal:AbortSignal,onProgress:(value:number)=>void):Promise<MediaResult>{
 if(!file.size||file.size>MAX_MEDIA_BYTES)throw new Error('Choisissez un fichier audio de 80 Mo maximum.');
 const context=new AudioContext({sampleRate:16000});
 let samples:Float32Array;
 try{
  const buffer=await context.decodeAudioData(await file.arrayBuffer());
  signal.throwIfAborted();
  if(buffer.duration>MAX_MEDIA_SECONDS)throw new Error('L’analyse locale accepte jusqu’à 15 minutes par fichier. Choisissez un extrait.');
  samples=new Float32Array(buffer.length);
  for(let c=0;c<buffer.numberOfChannels;c++){const channel=buffer.getChannelData(c);for(let i=0;i<samples.length;i++)samples[i]+=channel[i]/buffer.numberOfChannels;}
 }finally{await context.close().catch(()=>{});}
 signal.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./local.worker.ts',import.meta.url),{type:'module'});
  const cleanup=()=>{signal.removeEventListener('abort',abort);worker.terminate();};
  const abort=()=>{cleanup();reject(signal.reason);};
  signal.addEventListener('abort',abort,{once:true});
  worker.onerror=()=>{cleanup();reject(new Error('Le moteur audio local n’a pas pu démarrer.'));};
  worker.onmessage=({data})=>{if(data.error){cleanup();reject(new Error(data.error));}else if(data.result){cleanup();resolve(data.result);}else onProgress(data.progress);};
  try{worker.postMessage({samples,rate:context.sampleRate},[samples.buffer]);}catch(e){cleanup();reject(e);}
 });
}
