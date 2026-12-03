import test from 'node:test';
import assert from 'node:assert/strict';
import {publicYouTubeLink,normalizeMedia,projectFromMedia} from '../src/media/transcription.ts';
import {migrateProject} from '../src/storage/migrations.ts';
import {midiToSolfa} from '../src/solfa/converter.ts';

test('Only public-format HTTPS YouTube video URLs reach the provider',()=>{
 for(const link of ['https://www.youtube.com/watch?v=abcdefghijk&t=123','https://youtu.be/abcdefghijk','https://m.youtube.com/shorts/abcdefghijk']){
  assert.equal(publicYouTubeLink(link),'https://www.youtube.com/watch?v=abcdefghijk');
 }
 for(const link of ['https://youtube.com.example.org/watch?v=abcdefghijk','https://user@youtube.com/watch?v=abcdefghijk','http://youtu.be/abcdefghijk','https://youtube.com/playlist?list=abcdefghijk','https://youtu.be/abcdefghijk/not-a-video']){
  assert.throws(()=>publicYouTubeLink(link));
 }
});
test('Invalid, duplicated and unsupported timing data are removed',()=>{
 const n={pitch:70,start:29.5,end:30};
 const result=normalizeMedia({notes:[n,n,{...n,pitch:130},{...n,end:900.1},{...n,start:'29.5'},null],tonic:'noise'});
 assert.deepEqual(result.notes,[{...n,part:undefined}]);assert.equal(result.tonic,undefined);
 assert.throws(()=>normalizeMedia({notes:[{pitch:70,start:-1,end:1}]}));
});
test('Media creates a valid partition with late notes and separate overlap lanes; changing Do does not transpose',()=>{
 const draft=normalizeMedia({notes:[{pitch:70,start:0,end:.5,part:'Piano'},{pitch:74,start:0,end:.5,part:'Piano'},{pitch:72,start:29.5,end:30,part:'Piano'},{pitch:46,start:.2,end:.5,part:'Basse'}]});
 const props={title:'Référence',bpm:94,signature:'4/4'} as const;
 const c=projectFromMedia(draft,{...props,tonic:'C'}), bb=projectFromMedia(draft,{...props,tonic:'Bb'});
 const musical=(p:typeof c)=>p.tracks.map(t=>t.events.map(n=>[n.midiPitch,n.originalStart,n.originalDuration,n.startTime]));
 assert.equal(bb.tracks.length,3);assert.equal(bb.settings.measureCount,12);
 assert.deepEqual(musical(c),musical(bb));assert.notEqual(midiToSolfa(70,c.tonic),midiToSolfa(70,bb.tonic));
 assert.equal(bb.tracks[0].events[1].startTime,29.5);
 assert.doesNotThrow(()=>migrateProject(bb));
});
