import assert from 'node:assert/strict';
import test from 'node:test';
import {createProject,makeNote,type Project} from '../src/music/model.ts';
import {engraveProject,pageSVG} from '../src/score/engraving.ts';
import {textWidth} from '../src/score/font-metrics.ts';
import {checkScore} from '../src/score/checker.ts';

for(const measuresPerSystem of [0,4])test('Linked verses never change the note, bar, line, page or margin coordinates (columns '+measuresPerSystem+')',()=>{
  const p=createProject({title:'Partitions stables',timeSignature:'4/4',tonic:'C'});
  Object.assign(p.layout,{measuresPerSystem,paper:'A4',orientation:'landscape',voiceGap:48,margin:21,voiceLabels:'never',measureWidths:{2:1.15},pageBreaks:[8],systemBreaks:[5]});
  p.settings.measureCount=24;
  p.tracks.forEach((t,ti)=>t.events=Array.from({length:96},(_,i)=>makeNote(t.id,60-ti*4+i%4,i,1,p.tempo)));
  const baseline=engraveProject(p);
  p.lyrics=p.tracks.flatMap(t=>[1,2].map(verse=>({id:t.id+verse,trackId:t.id,verse,text:'Chant',syllables:t.events.map((n,i)=>({text:i%4===1?'Espérance':'Ry',noteId:n.id,hyphenAfter:i%4===1}))})));
  const before=structuredClone(p),doc=engraveProject(p);
  assert.deepEqual(doc.pages.map(page=>[page.width,page.height]),baseline.pages.map(page=>[page.width,page.height]));
  assert.deepEqual(doc.systems.map(({ops,...geometry})=>geometry),baseline.systems.map(({ops,...geometry})=>geometry));
  assert.deepEqual(doc.pages.map(page=>page.ops.filter(op=>op.role!=='lyric')),baseline.pages.map(page=>page.ops));
  for(const system of doc.systems){
    const lyrics=system.ops.filter(op=>op.kind==='text'&&op.role==='lyric'&&op.centerX!==undefined);
    assert.ok(lyrics.length>0);
    for(const op of lyrics){
      const n=system.ops.find(n=>n.role==='note'&&n.trackId===op.trackId&&n.beat===op.beat&&n.kind==='text'&&n.noteIds?.length);
      assert.ok(n&&op.centerX===n.centerX&&op.y-op.size>n.y+5);
      assert.ok(!system.ops.some(b=>b.kind==='line'&&b.x===b.x2&&b.y<op.y&&b.y2>op.y-op.size
        &&b.x>=op.x&&b.x<=op.x+textWidth(op.text,op.size)));
    }
    for(const [i,a] of lyrics.entries())for(const b of lyrics.slice(i+1))if(a.y===b.y)
      assert.ok(Math.max(a.x,b.x)>=Math.min(a.x+textWidth(a.text,a.size),b.x+textWidth(b.text,b.size))-1e-7);
  }
  assert.match(pageSVG(doc.pages[0]),/Espérance-/);
  assert.deepEqual(p,before);
});
test('Extremely long words warn about readability but do not clip, reflow or block export',()=>{
  const p:Project=createProject({tonic:'C'});
  p.tracks[0].events=[makeNote('soprano',60,0,1,p.tempo),makeNote('soprano',61,1,1,p.tempo)];
  const long='Antananarivorenivohitr’iMadagasikara'.repeat(5);
  p.lyrics=[{id:'stress',trackId:'soprano',text:long,syllables:[{noteId:p.tracks[0].events[0].id,text:long},{noteId:p.tracks[0].events[1].id,text:'Ry'}]}];
  const doc=engraveProject(p),first=doc.systems[0].ops.find(op=>op.kind==='text'&&op.text===long);
  assert.ok(first?.kind==='text'&&first.size<7);
  assert.deepEqual(doc.warnings,[]);
  assert.ok(checkScore(p,doc).some(i=>i.message.includes('Paroles très serrées')));
});
