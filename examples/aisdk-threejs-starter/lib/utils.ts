import { v4 as uuidv4 } from 'uuid';
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}




export function extractObjects(response:string) {
  const blocks = [];
  const re = /\[3D_OBJECT\]([\s\S]*?)\[\/3D_OBJECT\]/g; 
  let match;

  while ((match = re.exec(response)) !== null) {
    const jsonText = match[1]?.trim();
    if (!jsonText) continue;
    try {
      const raw = JSON.parse(jsonText);
    
    blocks.push({...raw, id:uuidv4()})
    } catch (e) {
      continue;
    }
  }

  return blocks;
}



export function strip3DObjects(text: string|undefined): string {
  if (!text) return "";
  return text.replace(/\[3D_OBJECT\][\s\S]*?\[\/3D_OBJECT\]/g, "")
  .replace(/\n{2,}/g, "\n")
  .trim().split('[3D_OBJECT]')[0]
  
}