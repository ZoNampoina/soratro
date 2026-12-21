import {test,expect} from '@playwright/test';
import {loadScore,currentProject} from './helpers';
import {rhythmicScore} from '../fixtures/rhythmic-score';

test('PC: command search, keyboard and mouse reach editing and PDF without altering saved notes',async({page},info)=>{
  const p=rhythmicScore();await loadScore(page,p);
  const before=await currentProject(page);
  await page.keyboard.press('Control+k');
  let dlg=page.getByRole('dialog',{name:'Commandes de l’atelier'});
  await expect(dlg.getByRole('searchbox')).toBeFocused();
  await dlg.getByRole('searchbox').fill('editer solfa');
  await page.screenshot({path:info.outputPath('commandes-pc.png')});
  await dlg.getByRole('searchbox').press('Enter');
  await expect(page.locator('.editor-app')).toHaveAttribute('data-mode','partition');
  await expect(page.locator('.score-viewport')).toBeVisible();
  await page.getByRole('button',{name:/^Commandes/}).click();
  dlg=page.getByRole('dialog',{name:'Commandes de l’atelier'});
  await dlg.getByRole('searchbox').fill('pdf');
  await dlg.getByRole('button',{name:/Aperçu et export PDF/}).click();
  await expect(page.getByRole('button',{name:'Exporter PDF',exact:true})).toBeVisible();
  await page.getByRole('dialog').getByRole('button',{name:'Fermer',exact:true}).click();
  expect((await currentProject(page)).tracks).toEqual(before.tracks);
  await page.screenshot({path:info.outputPath('partition-pc.png')});
});
