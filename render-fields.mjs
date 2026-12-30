import {terrain} from './src/data/fieldMap.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const {bounds}=JSON.parse(fs.readFileSync('src/data/field.json'))
for(const [j,b] of bounds.entries()){
 const {w,h}=b
 const pixels=terrain(fs.readFileSync('public/field'+j+'.dat'),b)
 await sharp(Buffer.from(pixels),{raw:{width:w,height:h,channels:4}}).resize(w*8,h*8,{kernel:'nearest'}).webp({lossless:true}).toFile('public/field'+j+'.webp')
}
