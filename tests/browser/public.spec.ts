import {expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {test} from './fixtures.js';
const captureDir=join('docs','screenshots');
test('public navigation, responsive pages, theme, contact and course search',async({page,stack})=>{
 test.setTimeout(300000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await mkdir(captureDir,{recursive:true});
 await page.emulateMedia({reducedMotion:'reduce'});
 const routes=['/','/explore','/categories','/features','/pricing','/about','/contact','/faq','/login','/register','/forgot','/reset','/verify','/privacy','/terms','/403','/missing-page'];
 for(const width of [390,768,1280,1600]){
   await page.setViewportSize({width,height:width<500?844:900});
   for(const path of routes){
     await page.goto(stack.url+path);
     await expect(page.getByRole('main').first().getByRole('heading',{level:1}).first()).toBeVisible();
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
     expect(overflow,width+'px '+path).toBe(false);
     if(path==='/'&&(width===390||width===1280)){
       await page.evaluate(()=>document.fonts.ready);
       await page.locator('.hero-art .learning-art__picture svg').waitFor();
       await page.screenshot({path:join(captureDir,width===390?'landing-mobile.png':'landing-desktop.png'),animations:'disabled'});
     }
   }
 }
 await page.goto(stack.url+'/contact');
 await page.getByLabel('Your email').fill('phase3-browser@example.test');
 await page.getByLabel('Message',{exact:true}).fill('Please clarify the course schedule.');
 await page.getByRole('button',{name:'Send message'}).click();
 await expect(page.getByRole('status')).toContainText('Message received');
 await page.goto(stack.url+'/explore');await page.getByLabel('Search courses',{exact:true}).fill('space');
 await expect(page).toHaveURL(/q=space/);
 await page.getByRole('button',{name:'Switch to light theme'}).click();await page.reload();
 await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await page.screenshot({path:join(captureDir,'explore-light.png')});
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Open navigation'}).click();
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Features'}).click();
 await expect(page).toHaveURL(/features$/);
 expect(errors).toEqual([]);
});
