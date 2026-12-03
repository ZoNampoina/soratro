import {analyzeMono,DEFAULT_ANALYSIS,estimateTempo} from '../reference/transcription.ts';
import {normalizeMedia} from './transcription.ts';
self.onmessage=(event:MessageEvent<{samples:Float32Array;rate:number}>)=>{
 try{
  const {samples,rate}=event.data;
  let bpm:number|undefined;try{bpm=estimateTempo(samples.subarray(0,Math.min(samples.length,rate*45)),rate).bpm;}catch{/* tempo remains editable */}
  const notes=analyzeMono(samples,rate,0,{...DEFAULT_ANALYSIS,instrument:'mono',minMidi:36,maxMidi:96},progress=>self.postMessage({progress}));
  self.postMessage({result:normalizeMedia({notes,bpm})});
 }catch(e){self.postMessage({error:e instanceof Error?e.message:'Analyse audio impossible.'});}
};
