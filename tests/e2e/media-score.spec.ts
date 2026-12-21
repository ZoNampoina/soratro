import {test,expect,type Page} from '@playwright/test';
import {referenceWav} from '../fixtures/reference-audio';
import {currentProject} from './helpers';

async function openMedia(page:Page){
 await page.goto('./');await page.getByRole('button',{name:'Nouvelle partition',exact:true}).click();
 await page.getByRole('button',{name:'Nouvelle partition à partir de média',exact:true}).click();
 return page.getByRole('dialog',{name:'Nouvelle partition à partir de média'});
}

test('Mobile offline file workflow retains notes after 20 seconds and the selected Solfa key',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});const dialog=await openMedia(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);await page.reload();await page.getByRole('button',{name:'Nouvelle partition',exact:true}).click();
 await page.getByRole('button',{name:'Nouvelle partition à partir de média',exact:true}).click();
 const wav=referenceWav(32,[[.2,.9,70],[1.1,1.5,72],[1.7,2.5,74],[30,30.6,77]]);
 await dialog.getByLabel('Fichier audio',{exact:true}).setInputFiles({name:'Releve.wav',mimeType:'audio/wav',buffer:Buffer.from(wav)});
 await dialog.getByRole('button',{name:'Analyser',exact:true}).click();
 const review=dialog.getByRole('region',{name:'Aperçu des notes'});
 await expect(review).toContainText('4 notes');
 await expect(review).toContainText(/Dernière note à 30\./);
 await dialog.getByLabel('Tonalité Solfa').selectOption('C');
 const solfa=await review.locator('ol strong').first().textContent();
 await dialog.getByLabel('Tonalité Solfa').selectOption('Bb');
 await expect(review.locator('ol strong').first()).not.toHaveText(solfa??'');
 await dialog.getByLabel('Tempo (noires/min)').fill('94');
 await dialog.getByRole('button',{name:'Créer la partition',exact:true}).click();
 const roll=page.getByRole('region',{name:'Accès rapides'}).getByRole('button',{name:'Piano roll',exact:true});
 await expect(roll).toBeVisible();
 await roll.click();
 await expect(page.locator('.composition .roll-viewport')).toBeVisible();
 const score=await currentProject(page);
 expect(score.tonic).toBe('Bb');expect(score.tempo).toBe(94);
 expect(score.tracks[0].events.map(n=>n.midiPitch)).toEqual([70,72,74,77]);expect(score.tracks[0].events[3].startTime).toBeGreaterThan(29.9);
});

test('YouTube request, quota error, retry and score creation using a simulated Google response',async({page})=>{
 let attempts=0;
 await page.route('https://generativelanguage.googleapis.com/**',async route=>{
  if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'content-type,x-goog-api-key'}});return;}
  const request=route.request().postDataJSON();
  expect(request.input[1].uri).toBe('https://www.youtube.com/watch?v=abcdefghijk');
  expect(request.store).toBe(false);
  expect(route.request().headers()['x-goog-api-key']).toBe('mock-key-not-a-real-secret');
  attempts++;
  await route.fulfill({status:attempts===1?429:200,headers:{'Access-Control-Allow-Origin':'*'},json:attempts===1?{}:{status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify({tonic:'Bb',bpm:94,signature:'4/4',notes:[{pitch:70,start:25.4,end:26,part:'Sax'}]})}]}]}});
 });
 const dialog=await openMedia(page);await dialog.getByLabel('Source').selectOption('youtube');
 await dialog.getByLabel('Lien YouTube',{exact:true}).fill('https://youtu.be/abcdefghijk');
 await dialog.getByLabel('Clé API Gemini').fill('mock-key-not-a-real-secret');
 await dialog.getByRole('button',{name:'Analyser',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('Quota Gemini atteint (429)');
 await dialog.getByRole('button',{name:'Analyser',exact:true}).click();await expect(dialog.getByLabel('Tonalité Solfa')).toHaveValue('Bb');
 await dialog.getByRole('button',{name:'Créer la partition',exact:true}).click();
 await expect(page.getByRole('tab',{name:'Piano Roll'})).toBeVisible();
 const score=await currentProject(page); expect(score.tracks[0].name).toBe('Sax');expect(score.tracks[0].events[0].midiPitch).toBe(70);
 expect(JSON.stringify(score)).not.toContain('mock-key-not-a-real-secret');
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('mock-key-not-a-real-secret');
});
