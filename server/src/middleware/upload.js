import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import {readFile} from 'node:fs/promises';
import crypto from 'node:crypto';
const dir=path.resolve(process.env.UPLOAD_DIR||'uploads'); fs.mkdirSync(dir,{recursive:true});
const allowed=new Set(['image/jpeg','image/png','image/webp']);
export const upload=multer({storage:multer.diskStorage({destination:dir,filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())}),limits:{fileSize:Number(process.env.MAX_UPLOAD_MB||10)*1024*1024,files:1},fileFilter:(req,file,cb)=>cb(allowed.has(file.mimetype)?null:new Error('Upload a PNG, JPG, or WEBP image'),allowed.has(file.mimetype))});
export {dir as uploadDir};
export async function isValidImage(file){const b=await readFile(file.path);if(file.mimetype==='image/png')return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));if(file.mimetype==='image/jpeg')return b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;if(file.mimetype==='image/webp')return b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';return false;}
