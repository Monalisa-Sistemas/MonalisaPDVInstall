import {chromium} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage(); await page.goto('http://127.0.0.1:3220/?fallback')
const b64=await page.evaluate(async()=>{
 const {can}=await import('/src/can.js')
 const {GLTFExporter}=await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
 const hero=can()
 const glb=await new GLTFExporter().parseAsync(hero,{binary:true})
 const reader=new FileReader()
 return await new Promise(resolve=>{reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob([glb]))})
})
await writeFile(process.env.OUT+'/hero.glb',Buffer.from(b64,'base64'))
}finally{await browser.close()}
