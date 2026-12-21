import {textWidth} from './font-metrics.ts';

export const MUSIC_BOTTOM=6;
/** Reserve text space inside the existing voice band, never in the musical grid. */
export function lyricLane(musicBaseline:number,voiceBottom:number,row:number,rows:number,requested:number,clearance=MUSIC_BOTTOM){
  const top=musicBaseline+clearance+1;
  const height=Math.max(1,Math.min(requested*1.28+1,(voiceBottom-top-1)/rows));
  return {baseline:top+row*height+height*.76,size:Math.min(requested,height*.76)};
}
export interface LyricAnchor {x:number;value:string;end:number;beat:number}
export function fitLyricAnchors(anchors:LyricAnchor[],left:number,right:number,maxSize:number){
  const groups:LyricAnchor[]=[];
  for(const item of anchors.slice().sort((a,b)=>a.x-b.x)){
    const last=groups.at(-1);
    if(last&&Math.abs(last.x-item.x)<.001){last.value=[last.value,item.value].filter(Boolean).join(' ');last.end=Math.max(last.end,item.end);}
    else groups.push({...item});
  }
  return groups.map((item,i)=>{
    const a=groups[i-1],b=groups[i+1],l=a?(item.x+a.x)/2+1:left,r=b?(item.x+b.x)/2-1:right;
    const room=Math.max(.01,2*Math.min(item.x-l,r-item.x));
    const size=Math.min(maxSize,room/Math.max(.001,textWidth(item.value,1)));
    return {...item,size,width:textWidth(item.value,size),limit:r};
  });
}
