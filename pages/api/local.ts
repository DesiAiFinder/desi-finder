import type { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs'; import path from 'path';
export default function handler(_req:NextApiRequest,res:NextApiResponse){
  try{
    const p = path.join(process.cwd(),'data','local.json');
    const raw = fs.readFileSync(p,'utf-8'); const info = JSON.parse(raw);
    res.status(200).json({ info });
  }catch{ res.status(200).json({ info: null }); }
}
