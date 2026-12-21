import {noteDuration,noteStart,type Project,type PageDecoration} from '../music/model.ts';
import {measureAt,measureCount,tempoLabel,unitBeats} from '../music/timeline.ts';
import {beatToScoreX,layoutMeasure,type MeasureGeometry} from './layout.ts';
import {convertSolfa} from '../solfa/converter.ts';
import {textWidth} from './font-metrics.ts';
import {DEFAULT_SOLFA,displayLayout,type SolfaDisplay} from './display.ts';
import {lyricPlacements} from '../lyrics/shared.ts';
import {fitLyricAnchors,lyricLane,MUSIC_BOTTOM,type LyricAnchor} from './lyric-lane.ts';
import {decorationFontKey,decorationWidth,decorationText,defaultHeader,defaultFooter,showDecoration,PRINT_FONT_URLS,type FontKey} from './decorations.ts';
import {NAVIGATION_LABELS} from '../music/navigation.ts';
import {musicalSymbol} from './music-symbols.ts';
import {temporalGeometry,solfaGlyphWidth,cellCenterBeat} from './temporal-grid.ts';
import {combinedSolfaMetrics,solfaTextMetrics} from './solfa-metrics.ts';
import {punctuationMetrics,punctuationInkCenter,thirdPunctuation,halfPunctuation} from './punctuation.ts';
export interface OpMeta {role?:'number'|'system'|'note'|'rhythm'|'lyric'|'header'|'footer'|'symbol'|'link'|'voice';measure?:number;trackId?:string;objectId?:string;beat?:number;timeX?:number;centerX?:number;cellEnd?:number;rhythmKind?:'pulse'|'half'|'quarter'|'third'|'subdivision';uncertain?:boolean;provisional?:boolean}
export type DrawOp=OpMeta&({kind:'text';x:number;y:number;text:string;size:number;color?:string;strokeWidth?:number;noteIds?:string[];baseText?:string;octave?:number;font?:FontKey}|{kind:'line';x:number;y:number;x2:number;y2:number;width:number;color?:string}|{kind:'curve';x:number;y:number;cx1:number;cy1:number;cx2:number;cy2:number;x2:number;y2:number;width:number;color?:string}|{kind:'circle';x:number;y:number;radius:number;color?:string;outline?:boolean}|{kind:'image';x:number;y:number;width:number;height:number;src:string});
export interface EngravedMeasure {number:number;x:number;y:number;width:number;height:number;geometry:MeasureGeometry;scale:number;inset:number}
export interface ScoreSystem {index:number;page:number;first:number;last:number;x:number;y:number;width:number;height:number;measures:EngravedMeasure[];ops:DrawOp[]}
export interface ScorePage {index:number;width:number;height:number;widthMm:number;heightMm:number;ops:DrawOp[];systems:ScoreSystem[]}
export interface EngravingWarning {first:number;last:number;requiredWidth:number;availableWidth:number;message:string}
export interface ScoreDocument {pages:ScorePage[];systems:ScoreSystem[];measureCount:number;warnings?:EngravingWarning[]}
export type ScoreFonts=Record<string,string>;
export const PX_PER_MM=96/25.4;
export function paperSize(p:Project){const sizes={A4:[210,297],A5:[148,210],Letter:[215.9,279.4]},[a,b]=sizes[p.layout.paper];const [widthMm,heightMm]=p.layout.orientation==='portrait'?[a,b]:[b,a];return {widthMm,heightMm,width:widthMm*PX_PER_MM,height:heightMm*PX_PER_MM};}
function text(ops:DrawOp[],value:string,x:number,y:number,size:number,meta:OpMeta={},color='#26232d',extra:Partial<Extract<DrawOp,{kind:'text'}>>={}){if(value)ops.push({kind:'text',text:value,x,y,size,color,...meta,...extra});}
function line(ops:DrawOp[],x:number,y:number,x2:number,y2:number,width=1,color='#37333e',meta:OpMeta={}){ops.push({kind:'line',x,y,x2,y2,width,color,...meta});}
function curve(ops:DrawOp[],x:number,y:number,cx1:number,cy1:number,cx2:number,cy2:number,x2:number,y2:number,width=1,meta:OpMeta={}){ops.push({kind:'curve',x,y,cx1,cy1,cx2,cy2,x2,y2,width,...meta});}
function wrap(value:string,width:number,size:number,font?:FontKey):string[]{if(value.includes('\n'))return value.split('\n').flatMap(v=>wrap(v,width,size,font));const measure=(s:string)=>font?decorationWidth(s,size,font):textWidth(s,size);const result:string[]=[];let current='';for(const word of value.split(/\s+/).filter(Boolean)){const chunks:string[]=[];let chunk='';for(const char of Array.from(word)){if(chunk&&measure(chunk+char)>width){chunks.push(chunk);chunk='';}chunk+=char;}if(chunk)chunks.push(chunk);for(const token of chunks){const next=current?current+' '+token:token;if(current&&measure(next)>width){result.push(current);current=token;}else current=next;}}if(current)result.push(current);return result;}
const solfaWidth=solfaGlyphWidth;
function noteX(g:MeasureGeometry,beat:number,scale:number,trackId?:string){const times=trackId?g.trackBeats?.[trackId]:g.anchors.map(a=>a.beat),end=times?.find(b=>b>beat+1e-7)??g.end;return beatToScoreX(g,(beat+end)/2)*scale;}
function decorationOps(p:Project,fields:PageDecoration[],page:number,total:number,width:number,margin:number,role:'header'|'footer'):{ops:DrawOp[];height:number}{
  const ops:DrawOp[]=[],visible=fields.filter(d=>d.visible&&(d.field==='logo'?d.logo:decorationText(d,p,page,total))),rows=[...new Set(visible.map(d=>d.row))].sort((a,b)=>a-b);let y=0;
  for(const row of rows){const entries=visible.filter(d=>d.row===row),hasSide=entries.some(d=>d.align!=='center'),rowWidth=width-margin*2;
    const lines=entries.map(d=>{const zone=d.align==='center'&&!hasSide?rowWidth:rowWidth/3-10;return {d,zone,font:decorationFontKey(d),lines:wrap(decorationText(d,p,page,total),zone,d.size,decorationFontKey(d))};});
    const height=Math.max(0,...lines.map(({d,lines})=>d.field==='logo'?d.size*3:Math.max(1,lines.length)*(d.size+5)+Math.abs(d.offsetY)));
    for(const item of lines){const {d,font}=item;
      if(d.field==='logo'&&d.logo){const w=Math.min(item.zone,d.size*3);ops.push({kind:'image',x:Math.max(margin,Math.min(width-margin-w,(d.align==='left'?margin:d.align==='right'?width-margin-w:width/2-w/2)+d.offsetX)),y:y+d.offsetY,width:w,height:d.size*3,src:d.logo,role,objectId:d.id});continue;}
      item.lines.forEach((value,i)=>{const w=decorationWidth(value,d.size,font),anchor=d.align==='left'?margin:d.align==='right'?width-margin-w:width/2-w/2;
        const x=Math.max(margin,Math.min(width-margin-w,anchor+d.offsetX));text(ops,value,x,y+d.size+i*(d.size+5)+d.offsetY,d.size,{role,objectId:d.id},d.color,{font});});
    }y+=height+3;
  }return {ops,height:y};
}
function drawSymbol(ops:DrawOp[],symbol:string,x:number,y:number,meta:OpMeta,size=12){ops.push(...musicalSymbol(symbol,x,y,meta,size));}
class HorizontalFitError extends Error{
  first:number;last:number;requiredWidth:number;availableWidth:number;safeColumns:number;
  constructor(message:string,first:number,last:number,requiredWidth:number,availableWidth:number,safeColumns:number){super(message);this.first=first;this.last=last;this.requiredWidth=requiredWidth;this.availableWidth=availableWidth;this.safeColumns=safeColumns;}
}
export function engraveProject(source:Project,selection?:{first:number;last:number},display:SolfaDisplay=DEFAULT_SOLFA,voiceColors=false):ScoreDocument{
  try{return engraveDocument(source,selection,display,voiceColors);}catch(error){
    if(!(error instanceof HorizontalFitError)||!error.safeColumns)throw error;
    // Keep a dense legacy score editable on real paper without changing its saved layout.
    // This is the same renderer with a temporary count; exports remain blocked by the warning.
    const layout={...source.layout,measuresPerSystem:Math.min(source.layout.measuresPerSystem||error.safeColumns,error.safeColumns),systemCounts:Object.fromEntries(Object.entries(source.layout.systemCounts??{}).map(([bar,count])=>[bar,Math.min(count,error.safeColumns)]))};
    const doc=engraveDocument({...source,layout},selection,display,voiceColors);
    doc.warnings!.push({first:error.first,last:error.last,requiredWidth:error.requiredWidth,availableWidth:error.availableWidth,message:error.message+' Aperçu provisoire : '+error.safeColumns+' mesure(s) par ligne. Corrigez les réglages avant l’export.'});
    return doc;
  }
}
function engraveDocument(source:Project,selection:{first:number;last:number}|undefined,display:SolfaDisplay,voiceColors:boolean):ScoreDocument{
  const project={...source,layout:displayLayout(source.layout,display)},layout=project.layout,size=paperSize(project),margin=layout.margin*PX_PER_MM,first=selection?.first??1,last=selection?.last??measureCount(project),count=last-first+1;
  if(count<=0||count>10000)throw new Error('Sélection de partition invalide.');
  const doc:ScoreDocument={pages:[],systems:[],measureCount:count,warnings:[]},notes=project.tracks.flatMap(t=>t.events),noteIndex=new Map(notes.map(n=>[n.id,n])),placements=lyricPlacements(project),geometries=new Map<number,MeasureGeometry>();
  const labels=layout.voiceLabels??'first',labelWidths=labels==='never'?[]:project.tracks.filter(t=>t.shortName).map(t=>textWidth(t.shortName,12)+10),gutter=Math.max(0,...labelWidths),available=size.width-margin*2-gutter;
  const trackLyrics=project.tracks.map((_,ti)=>placements.filter(p=>p.trackIndex===ti).map(({line,common})=>({
    line,common,syllables:line.syllables.flatMap(s=>{
      const linked=(s.noteIds??(s.noteId?[s.noteId]:[])).flatMap(id=>noteIndex.get(id)??[]);
      if(!linked.length)return [];
      return [{start:Math.min(...linked.map(noteStart)),end:Math.max(...linked.map(n=>noteStart(n)+noteDuration(n))),value:s.text+(s.hyphenAfter?'-':''),melisma:linked.length>1}];
    }),
  })));
  if(available<40)throw new Error('La zone musicale est trop étroite. Réduisez les marges ou raccourcissez/masquez les noms des voix.');
  for(let bar=first;bar<=last;bar++)geometries.set(bar,temporalGeometry(project,bar,display));
  const above=project.tracks.map(t=>project.indications.some(i=>(['breath','fermata','accent','tenuto'].includes(i.kind)||i.trackId||i.trackIds?.length)&&(!i.trackId&&!i.trackIds?.length||i.trackId===t.id||i.trackIds?.includes(t.id)))?14:0);
  const lyricClearance=project.tracks.map(t=>project.indications.some(i=>['crescendo','diminuendo'].includes(i.kind)&&(!i.trackId&&!i.trackIds?.length||i.trackId===t.id||i.trackIds?.includes(t.id)))?13: MUSIC_BOTTOM);
  const voiceHeights=project.tracks.map((t,i)=>Math.max(layout.voiceGap,layout.noteSize+18+above[i]+(lyricClearance[i]-MUSIC_BOTTOM)+(t.events.some(n=>convertSolfa(n.midiPitch,project.tonic).octave<0)?5:0))),voiceY=voiceHeights.map((_,i)=>voiceHeights.slice(0,i).reduce((a,b)=>a+b,0)),musicHeight=voiceHeights.reduce((a,b)=>a+b,0);
  const header=layout.header??defaultHeader(project),footer=layout.footer??defaultFooter(project);let pageY=0,pageBottom=0;
  function newPage(){const page:ScorePage={index:doc.pages.length,...size,ops:[],systems:[]};doc.pages.push(page);const head=showDecoration(layout.headerOn??'first',page.index)?decorationOps(project,header,page.index,0,size.width,margin,'header'):{ops:[],height:0};page.ops.push(...head.ops.map(op=>({...op,y:op.y+margin})));const foot=showDecoration(layout.footerOn??'all',page.index)?decorationOps(project,footer,page.index,0,size.width,margin,'footer'):{ops:[],height:0};pageY=margin+head.height+(head.height?(layout.headerGap??16):0);pageBottom=size.height-margin-foot.height-(layout.footerGap??16);return page;}
  const padding=(bar:number)=>[(project.repeats.some(r=>r.startMeasure===bar)?20:8/(layout.horizontalDensity??1))+(geometries.get(bar)?.leadingPadding??0),project.repeats.some(r=>r.endMeasure===bar)?20:8/(layout.horizontalDensity??1)];
  const barWidth=(bar:number,minimum=false)=>{const g=geometries.get(bar)!,[a,b]=padding(bar),factor=layout.measureWidths?.[bar]??1,min=g.minimumWidth!*Math.max(1,factor);return (minimum?min:Math.max(min,g.width*factor))+a+b;};
  // Plan the real measures first. Empty grid slots never become musical measures or draw operations.
  const autoWidth=Math.max(...Array.from(geometries.keys(),bar=>barWidth(bar))),autoCount=Math.max(1,Math.min(32,Math.floor(available/autoWidth)));
  const plans:{group:number[];requested:number;next:number;columns:number}[]=[];let number=first;
  while(number<=last){const group:number[]=[],configured=layout.systemCounts?.[number]??layout.measuresPerSystem,requested=configured>0?Math.max(1,Math.trunc(configured)):autoCount;
    while(number<=last&&group.length<requested){group.push(number);number++;if(layout.systemBreaks.includes(number-1)||layout.pageBreaks?.includes(number-1))break;}
    plans.push({group,requested,next:number,columns:Math.max(layout.measuresPerSystem,configured,group.length)});
  }
  if(!layout.measuresPerSystem){const autoColumns=Math.max(...plans.map(p=>p.group.length));for(const plan of plans)plan.columns=Math.max(autoColumns,layout.systemCounts?.[plan.group[0]]??0);}
  const grid=layout.measureAlignment===undefined||layout.measureAlignment==='grid';
  type WidthFamily={preferred:number[];minimum:number[]};
  const families=new Map<number,WidthFamily>(),planFamilies=new Map<typeof plans[number],WidthFamily>();
  const createFamily=(columns:number):WidthFamily=>({preferred:Array(columns).fill(0),minimum:Array(columns).fill(0)});
  if(grid)for(const plan of plans){if(!families.has(plan.columns))families.set(plan.columns,createFamily(plan.columns));planFamilies.set(plan,families.get(plan.columns)!);}
  else for(const [index,plan] of plans.entries())if(plan.group.length<plan.columns){
    // Independent full rows keep their own widths; a short row inherits its nearest full row.
    const complete=(other:typeof plan)=>other.columns===plan.columns&&other.group.length===other.columns;
    const reference=plans.slice(0,index).reverse().find(complete)??plans.slice(index+1).find(complete);
    const family=(reference&&planFamilies.get(reference))??createFamily(plan.columns);
    planFamilies.set(plan,family);if(reference)planFamilies.set(reference,family);
  }
  for(const plan of plans){const family=planFamilies.get(plan);if(family)plan.group.forEach((bar,col)=>{family.preferred[col]=Math.max(family.preferred[col],barWidth(bar));family.minimum[col]=Math.max(family.minimum[col],barWidth(bar,true));});}
  for(const family of new Set(planFamilies.values())){const preferred=Math.min(...family.preferred.filter(n=>n>0)),minimum=Math.min(...family.minimum.filter(n=>n>0));family.preferred=family.preferred.map(n=>n||preferred);family.minimum=family.minimum.map(n=>n||minimum);}
  function fitWidths(preferred:number[],minimum:number[],fill:boolean,firstBar:number){
    const natural=preferred.reduce((a,b)=>a+b,0),needed=minimum.reduce((a,b)=>a+b,0);
    if(needed>available+.01){
      const widest=Math.max(...Array.from(geometries.keys(),bar=>barWidth(bar,true))),safeColumns=Math.max(0,Math.min(minimum.length-1,Math.floor(available/widest)));
      throw new HorizontalFitError('Ligne trop dense à partir de la mesure '+firstBar+' pour '+minimum.length+' mesures : '+(needed/PX_PER_MM).toFixed(1)+' mm nécessaires pour '+(available/PX_PER_MM).toFixed(1)+' mm disponibles, à taille Solfa de '+layout.noteSize+'. Réduisez le nombre de mesures par ligne, augmentez la densité horizontale, réduisez les marges ou passez en paysage. La taille des notes est conservée.',firstBar,Math.min(last,firstBar+minimum.length-1),needed,available,safeColumns);
    }
    if(natural>available){const ratio=(available-needed)/(natural-needed);return preferred.map((n,i)=>minimum[i]+(n-minimum[i])*ratio);}
    return fill?preferred.map(n=>n*available/natural):preferred;
  }
  const annotation=(bar:number)=>[...(display.markers?project.markers.filter(m=>m.measure===bar).map(m=>m.label):[]),...project.tempoMap.filter(t=>t.measure===bar).map(t=>tempoLabel(project.settings.tempoUnit)+' = '+Number((t.bpm/unitBeats(project.settings.tempoUnit)).toFixed(2))),...project.signatureMap.filter(s=>s.measure===bar).map(s=>s.signature)].filter(Boolean).join(' · ');
  let page=newPage();
  for(const plan of plans){const {group,requested,next}=plan;
    const groupStart=geometries.get(group[0])!.begin,groupEnd=geometries.get(group.at(-1)!)!.end;
    const systemLyrics=trackLyrics.map(rows=>rows.map(row=>({...row,syllables:row.syllables.filter(s=>s.start<groupEnd&&s.end>groupStart)})).filter(row=>row.syllables.length));
    if(layout.pageBreaks?.includes(group[0]-1)&&page.systems.length)page=newPage();
    const alignment=layout.systemAlignments?.[group[0]]??layout.systemAlignment??'auto',family=planFamilies.get(plan);
    const preferred=family?.preferred??group.map(bar=>barWidth(bar)),minimum=family?.minimum??group.map(bar=>barWidth(bar,true));
    const fill=alignment==='full'||alignment==='auto'&&(!!family||next<=last||group.length===requested),fitted=fitWidths(preferred,minimum,fill,group[0]),widths=fitted.slice(0,group.length),total=fitted.reduce((a,b)=>a+b,0),offset=alignment==='center'||alignment==='natural'&&labels==='never'?Math.max(0,(available-total)/2):0;
    const annotations=group.map((bar,i)=>wrap(annotation(bar),widths[i]-12,10)),top=Math.max(35,Math.max(0,...annotations.map((a,index)=>a.length+project.indications.filter(i=>i.measure===group[index]&&!i.trackId&&!i.trackIds?.length&&!['breath','fermata','crescendo','diminuendo','accent','tenuto','final'].includes(i.kind)).length))*15+26),height=top+musicHeight+(layout.numbering?.position==='below'?layout.numbering.size+layout.numbering.gap:0);
    if(pageY+height>pageBottom){if(!page.systems.length)throw new Error('Les voix, textes et couplets ne tiennent pas sur cette page. Réduisez les tailles ou choisissez un format plus grand.');page=newPage();if(pageY+height>pageBottom)throw new Error('Les voix et textes ne tiennent pas sur ce format.');}
    const system:ScoreSystem={index:doc.systems.length,page:page.index,first:group[0],last:group.at(-1)!,x:margin+offset,y:pageY,width:gutter+widths.reduce((a,b)=>a+b,0),height,measures:[],ops:[]};const ops=system.ops;
    if(labels==='always'||labels==='first'&&!doc.systems.length||labels==='page'&&!page.systems.length)project.tracks.forEach((t,i)=>text(ops,t.shortName,system.x+5,pageY+top+voiceY[i]+above[i]+layout.noteSize,12,{role:'voice',trackId:t.id}));
    let x=system.x+gutter;
    for(const [bi,bar] of group.entries()){
      const [left,right]=padding(bar),m=measureAt(project,bar),geometry=geometries.get(bar)!,width=widths[bi],scale=(width-left-right)/geometry.width,y=pageY+top,barHeight=musicHeight-8;const position:EngravedMeasure={number:bar,x,y,width,height:barHeight,geometry,scale,inset:left};system.measures.push(position);
      // Barlines remain in the musical band and leave every lyric lane open.
      const barline=(bx:number,stroke:number,meta:OpMeta={})=>voiceY.forEach((dy,i)=>{
        const start=y+dy,end=start+above[i]+layout.noteSize+MUSIC_BOTTOM;
        line(ops,bx,start,bx,end,stroke,'#37333e',meta);
      });
      const at=(beat:number,center=false,trackId?:string)=>x+left+(center?noteX(geometry,beat,scale,trackId):beatToScoreX(geometry,beat)*scale);
      const num=layout.numbering,showNumber=!num||num.mode==='measure'||num.mode==='system'&&bi===0||num.mode==='page'&&bi===0&&!page.systems.length;
      if(display.measureNumbers&&showNumber){const value=(num?.prefix??'')+String(bar+(num?.start??1)-1-(num?.pickupZero&&project.settings.pickupBeats?1:0))+(bar===1&&project.settings.pickupBeats?' · levée':'');text(ops,value,num?.position==='left'?x-10:x+3,num?.position==='below'?y+barHeight+(num.gap??8)+num.size:pageY+top-(num?.gap??8),num?.size??9,{role:'number',measure:bar,beat:m.start},num?.color??'#77717d');}
      if(display.separators!=='none')barline(x,.9,{measure:bar});annotations[bi].forEach((s,i)=>text(ops,s,x+3,pageY+11+i*15,10,{measure:bar}));
      for(const [ti,track] of project.tracks.entries()){
        const baseline=y+voiceY[ti]+above[ti]+layout.noteSize,fontSize=layout.noteSize,cells=layoutMeasure(project,ti,bar-1,geometry.width,geometry);
        for(const cell of cells){const meta:OpMeta={role:'note',trackId:track.id,measure:bar,beat:cell.beat,timeX:at(cell.beat),centerX:at(cellCenterBeat(cell)),cellEnd:cell.endBeat};if(cell.kind==='rest'&&!display.rests||cell.kind==='hold'&&!display.holds)continue;
          const value=cell.symbols.join('/').replaceAll('–','-'),metrics=cell.kind==='note'?combinedSolfaMetrics(cell.noteIds.map(key=>noteIndex.get(key)!.midiPitch),project,fontSize):solfaTextMetrics(value,fontSize),px=at(cellCenterBeat(cell))-(metrics.left+metrics.right)/2,color=cell.kind==='rest'?'#96909b':voiceColors?track.color:'#26232d';
          if(cell.kind==='note'){let advance=0;cell.symbols.forEach((symbol,i)=>{const n=noteIndex.get(cell.noteIds[i])!,solfa=convertSolfa(n.midiPitch,project.tonic);text(ops,symbol,px+advance,baseline,fontSize,{...meta,uncertain:n.vocal?.uncertain&&!n.vocal.reviewed,provisional:n.id==='vocal-preview'},color,{noteIds:[n.id],baseText:solfa.syllable,octave:solfa.octave});advance+=solfaWidth(n.midiPitch,project,fontSize);if(i<cell.symbols.length-1){text(ops,'/',px+advance,baseline,fontSize,meta,color);advance+=textWidth('/',fontSize);}});}else text(ops,value,px,baseline,fontSize,meta,color);
        }
        if(display.separators==='standard')for(const boundary of geometry.rhythmByTrack?.[track.id]??geometry.rhythm??[]){const bx=at(boundary.beat),meta:OpMeta={role:'rhythm',measure:bar,trackId:track.id,beat:boundary.beat,timeX:bx,rhythmKind:boundary.kind},punctuation=punctuationMetrics(layout);
          if(boundary.kind==='third')ops.push({...thirdPunctuation(bx,baseline,layout),...meta});
          else if(boundary.label==='.')ops.push({...halfPunctuation(bx,baseline,layout),...meta});
          else text(ops,boundary.label,bx-punctuationInkCenter(boundary.label,punctuation.size),baseline,punctuation.size,meta,punctuation.color,{strokeWidth:punctuation.strokeWidth});
        }
        const own=systemLyrics[ti];
        const centers=own.length?new Map(cells.filter(c=>c.kind==='note').map(c=>[Math.round(c.beat*1e7),at(cellCenterBeat(c))])):undefined;
        own.forEach(({line:l,common,syllables},li)=>{
          const lane=lyricLane(baseline,y+voiceY[ti]+voiceHeights[ti],li,own.length,layout.lyricSize,lyricClearance[ti]);
          const label=l.kind==='refrain'?'R.':l.kind==='common'?'':String(l.verse??1)+'.',labelSize=Math.min(8,lane.size),labelWidth=textWidth(label,labelSize);
          if(bar===group[0]){
            const lx=gutter>=labelWidth+7?system.x+4:x-labelWidth-4;
            if(lx>=margin)text(ops,label,lx,lane.baseline,labelSize,{role:'lyric',objectId:l.id},'#77717d');
          }
          const anchors:LyricAnchor[]=[],carry:{beat:number;end:number}[]=[];
          const leftBound=x+left*.5,rightBound=x+width-right*.5;
          for(const s of syllables){
            if(s.start>=geometry.end-1e-7||s.end<=geometry.begin+1e-7)continue;
            const end=s.melisma?Math.min(rightBound,at(Math.min(geometry.end,s.end))):0;
            if(s.start>=geometry.begin-1e-7)anchors.push({value:s.value,x:centers?.get(Math.round(s.start*1e7))??at(s.start,true,track.id),beat:s.start,end});
            else if(s.melisma)carry.push({beat:s.start,end});
          }
          const marks=fitLyricAnchors(anchors,leftBound,rightBound,lane.size);
          const meta=(beat:number):OpMeta=>({role:'lyric',objectId:l.id,trackId:common?undefined:l.trackId,measure:bar,beat});
          const extender=(a:number,b:number,beat:number)=>{if(b>a+2)line(ops,a,lane.baseline+Math.min(2,lane.size*.15),b,lane.baseline+Math.min(2,lane.size*.15),.65,'#8d8492',meta(beat));};
          marks.forEach((word,i)=>{
            text(ops,word.value,word.x-word.width/2,lane.baseline,word.size,{...meta(word.beat),centerX:word.x});
            extender(word.x+word.width/2+3,Math.min(word.end,marks[i+1]?marks[i+1].x-marks[i+1].width/2-3:rightBound),word.beat);
          });
          carry.forEach(s=>extender(leftBound,Math.min(s.end,marks[0]?marks[0].x-marks[0].width/2-3:rightBound),s.beat));
        });
      }
      for(const i of project.indications.filter(i=>i.measure===bar)){const beat=Math.min(m.end-.0001,m.start+(i.beat??0)),ix=at(beat,i.kind!=='breath'),meta:OpMeta={role:'symbol',measure:bar,objectId:i.id,beat};const trackIds=i.trackIds?.length?i.trackIds:i.trackId?[i.trackId]:project.tracks.map(t=>t.id);
        if(i.symbol==='segno'||i.symbol==='coda')drawSymbol(ops,i.symbol,ix,pageY+top-12,meta);
        else if(i.kind==='breath'||i.kind==='fermata'||i.kind==='accent'||i.kind==='tenuto'){for(const key of trackIds){const ti=project.tracks.findIndex(t=>t.id===key);if(ti>=0)drawSymbol(ops,i.kind,ix,y+voiceY[ti]+above[ti]-1,{...meta,trackId:key});}}
        else if(i.kind==='crescendo'||i.kind==='diminuendo'){/* Spanning wedges are drawn once per system below. */}
        else if(i.kind==='final'){barline(x+width-4,2,meta);}
        else if(!i.trackId&&!i.trackIds?.length){const row=project.indications.filter(o=>o.measure===bar&&!o.trackId&&!o.trackIds?.length&&!['breath','fermata','crescendo','diminuendo','accent','tenuto','final'].includes(o.kind)).findIndex(o=>o.id===i.id),value=i.symbol?NAVIGATION_LABELS[i.symbol]:i.text;text(ops,value,Math.max(x+3,Math.min(x+width-textWidth(value,10)-3,ix)),pageY+11+(annotations[bi].length+row)*15,10,meta);}
        else if(i.trackId||i.trackIds?.length)for(const key of trackIds){const ti=project.tracks.findIndex(t=>t.id===key);if(ti>=0)text(ops,i.text,Math.min(x+width-textWidth(i.text,10)-3,ix),y+voiceY[ti]+above[ti]-6,10,{...meta,trackId:key});}
      }
      const repeatStart=project.repeats.find(r=>r.startMeasure===bar),repeatEnd=project.repeats.find(r=>r.endMeasure===bar);
      if(repeatStart){barline(x+3,1.7);project.tracks.forEach((_,ti)=>{for(const dy of [-4,4])ops.push({kind:'circle',x:x+8,y:y+voiceY[ti]+layout.noteSize-5+dy,radius:1.3});});}
      if(repeatEnd){barline(x+width-3,1.7);text(ops,'×'+repeatEnd.times,x+width-24,pageY+top-8,9);project.tracks.forEach((_,ti)=>{for(const dy of [-4,4])ops.push({kind:'circle',x:x+width-9,y:y+voiceY[ti]+layout.noteSize-5+dy,radius:1.3});});}
      for(const r of project.repeats){const a=r.firstEndingStart!==undefined&&bar>=r.firstEndingStart&&bar<=r.endMeasure,b=r.secondEndingEnd!==undefined&&bar>r.endMeasure&&bar<=r.secondEndingEnd;if(a||b){line(ops,x,pageY+top-21,x+width,pageY+top-21,.6);if(bar===(a?r.firstEndingStart:r.endMeasure+1)){line(ops,x,pageY+top-21,x,pageY+top-13,.6);text(ops,a?(r.times>2?'1-'+(r.times-1):'1')+'.':'2.',x+3,pageY+top-23,9);}}}
      x+=width;if(display.separators!=='none')barline(x,.9,{measure:bar});
    }
    const systemStart=system.measures[0].geometry.begin,systemEnd=system.measures.at(-1)!.geometry.end;
    const systemX=(beat:number)=>{const m=system.measures.find(m=>beat>=m.geometry.begin&&beat<m.geometry.end)??system.measures.at(-1)!;return m.x+m.inset+beatToScoreX(m.geometry,beat)*m.scale;};
    for(const i of project.indications.filter(i=>i.kind==='crescendo'||i.kind==='diminuendo')){const start=measureAt(project,i.measure).start+(i.beat??0),end=i.endBeat??start+1;if(end<=systemStart||start>=systemEnd||end<=start)continue;const a=Math.max(start,systemStart),b=Math.min(end,systemEnd),sx=systemX(a),ex=systemX(b),opening=(beat:number)=>4*(i.kind==='crescendo'?(beat-start)/(end-start):1-(beat-start)/(end-start));const trackIds=i.trackIds?.length?i.trackIds:i.trackId?[i.trackId]:project.tracks.map(t=>t.id);for(const key of trackIds){const ti=project.tracks.findIndex(t=>t.id===key);if(ti<0)continue;const mid=pageY+top+voiceY[ti]+above[ti]+layout.noteSize+8,meta:OpMeta={role:'symbol',objectId:i.id,trackId:key,measure:i.measure,beat:start};line(ops,sx,mid-opening(a),ex,mid-opening(b),.8,'#37333e',meta);line(ops,sx,mid+opening(a),ex,mid+opening(b),.8,'#37333e',meta);}}
    for(const link of project.links??[]){const linked=link.noteIds.map(key=>noteIndex.get(key)).filter(n=>!!n).sort((a,b)=>noteStart(a)-noteStart(b));if(linked.length<2)continue;const start=noteStart(linked[0]),end=noteStart(linked.at(-1)!)+noteDuration(linked.at(-1)!),firstBar=system.measures[0],lastBar=system.measures.at(-1)!;if(end<=firstBar.geometry.begin||start>=lastBar.geometry.end)continue;const ti=project.tracks.findIndex(t=>t.id===link.trackId);if(ti<0)continue;
      const position=(beat:number,center:boolean)=>{const bar=system.measures.find(m=>beat>=m.geometry.begin&&beat<m.geometry.end)??(beat<firstBar.geometry.begin?firstBar:lastBar);return bar.x+bar.inset+(center?noteX(bar.geometry,beat,bar.scale):beatToScoreX(bar.geometry,beat)*bar.scale);};const sx=position(Math.max(start,firstBar.geometry.begin),start>=firstBar.geometry.begin),ex=position(Math.min(noteStart(linked.at(-1)!),lastBar.geometry.end),noteStart(linked.at(-1)!)<lastBar.geometry.end),ly=pageY+top+voiceY[ti]+above[ti]+(link.kind==='melisma'?layout.noteSize+7:-7),depth=link.kind==='tie'?5:9;
      if(ex>sx)curve(ops,sx,ly,sx+(ex-sx)*.25,ly-depth,ex-(ex-sx)*.25,ly-depth,ex,ly,link.kind==='tie'?1.1:.7,{role:'link',trackId:link.trackId,objectId:link.id});
    }
    page.ops.push(...ops);page.systems.push(system);doc.systems.push(system);pageY+=height+(layout.systemGaps?.[system.first]??layout.systemGaps?.[system.last]??layout.systemGap);
  }
  for(const p of doc.pages){p.ops=p.ops.filter(op=>op.role!=='header');if(showDecoration(layout.headerOn??'first',p.index)){const head=decorationOps(project,header,p.index,doc.pages.length,size.width,margin,'header');p.ops.unshift(...head.ops.map(op=>({...op,y:op.y+margin})));}if(showDecoration(layout.footerOn??'all',p.index)){const foot=decorationOps(project,footer,p.index,doc.pages.length,size.width,margin,'footer');p.ops.push(...foot.ops.map(op=>({...op,y:op.y+size.height-margin-foot.height})));}}
  return doc;
}
function escapeXML(value:string){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));}
const number=(v:number)=>Number(v.toFixed(3));
export function pageSVG(page:ScorePage,fontBase64?:string|ScoreFonts,interactive=false):string{
  const fonts:ScoreFonts=typeof fontBase64==='string'?{music:fontBase64}:fontBase64??{},keys=[...new Set(page.ops.flatMap(op=>op.kind==='text'&&op.font?[op.font]:[]))];
  const family=(key:string)=>'Soratro'+key.replace(/[^a-z]/gi,'');const css=['@font-face{font-family:SoratroPrint;src:url('+ (fonts.music?'data:font/ttf;base64,'+fonts.music:new URL('../assets/ScoreFont.ttf',import.meta.url).href)+') format("truetype");}',...keys.map(key=>'@font-face{font-family:'+family(key)+';src:url('+(fonts[key]?'data:font/ttf;base64,'+fonts[key]:PRINT_FONT_URLS[key].href)+') format("truetype");}')].join('');
  const meta=(op:DrawOp)=>`${interactive&&op.uncertain?' data-vocal-uncertain="true"':''}${interactive&&op.provisional?' data-provisional="true"':''}${op.role?' data-score-role="'+op.role+'"':''}${op.measure?' data-measure="'+op.measure+'"':''}${op.trackId?' data-track-id="'+escapeXML(op.trackId)+'"':''}${op.objectId?' data-object-id="'+escapeXML(op.objectId)+'"':''}${op.beat!==undefined?' data-score-beat="'+op.beat+'"':''}${op.timeX!==undefined?' data-time-x="'+number(op.timeX)+'"':''}${op.centerX!==undefined?' data-center-x="'+number(op.centerX)+'"':''}${op.cellEnd!==undefined?' data-cell-end="'+op.cellEnd+'"':''}${op.rhythmKind?' data-rhythm-kind="'+op.rhythmKind+'"':''}`;
  const ops=page.ops.map(op=>{if(op.kind==='text'){const mark=op.octave?`<tspan font-size="${number(op.size*.7)}" dy="${number(op.octave>0?-op.size*.38:op.size*.18)}">${escapeXML((op.octave>0?"'":',').repeat(Math.abs(op.octave)))}</tspan>`:'';return `<text x="${number(op.x)}" y="${number(op.y)}" font-size="${number(op.size)}" fill="${op.color??'#26232d'}"${op.strokeWidth?' stroke="'+(op.color??'#26232d')+'" stroke-width="'+number(op.strokeWidth)+'" paint-order="stroke fill" stroke-linejoin="round"':''}${op.font?' style="font-family:'+family(op.font)+'"':''}${op.noteIds?.length?' data-note-id="'+escapeXML(op.noteIds[0])+'"'+(interactive?' role="button" tabindex="0" aria-label="Note '+escapeXML(op.text)+'"':''):''}${meta(op)}>${escapeXML(op.baseText??op.text)}${mark}</text>`;}
    if(op.kind==='line')return `<line x1="${number(op.x)}" y1="${number(op.y)}" x2="${number(op.x2)}" y2="${number(op.y2)}" stroke="${op.color??'#37333e'}" stroke-width="${number(op.width)}"${meta(op)}/>`;
    if(op.kind==='curve')return `<path d="M ${number(op.x)} ${number(op.y)} C ${number(op.cx1)} ${number(op.cy1)},${number(op.cx2)} ${number(op.cy2)},${number(op.x2)} ${number(op.y2)}" fill="none" stroke="${op.color??'#37333e'}" stroke-width="${number(op.width)}"${op.role==='rhythm'?' stroke-linecap="round"':''}${meta(op)}/>`;
    if(op.kind==='image')return `<image x="${number(op.x)}" y="${number(op.y)}" width="${number(op.width)}" height="${number(op.height)}" href="${escapeXML(op.src)}"${meta(op)}/>`;
    return `<circle cx="${number(op.x)}" cy="${number(op.y)}" r="${op.radius}" fill="${op.outline?'none':op.color??'#37333e'}"${op.outline?' stroke="'+(op.color??'#37333e')+'" stroke-width="1"':''}${meta(op)}/>`;}).join('');
  const hitGroups=new Map<string,DrawOp[]>();if(interactive)for(const op of page.ops)if(op.role==='symbol'&&op.objectId)hitGroups.set(op.objectId,[...(hitGroups.get(op.objectId)??[]),op]);
  const hits=[...hitGroups.entries()].map(([key,group])=>{const xs:number[]=[],ys:number[]=[];for(const o of group){xs.push(o.x);ys.push(o.y);if(o.kind==='line'||o.kind==='curve'){xs.push(o.x2);ys.push(o.y2);}if(o.kind==='curve'){xs.push(o.cx1,o.cx2);ys.push(o.cy1,o.cy2);}if(o.kind==='circle'){xs.push(o.x-o.radius,o.x+o.radius);ys.push(o.y-o.radius,o.y+o.radius);}if(o.kind==='text'){xs.push(o.x+textWidth(o.text,o.size));ys.push(o.y-o.size);}}const x=Math.min(...xs)-8,y=Math.min(...ys)-8;return '<rect x="'+number(x)+'" y="'+number(y)+'" width="'+number(Math.max(28,Math.max(...xs)-x+8))+'" height="'+number(Math.max(28,Math.max(...ys)-y+8))+'" fill="transparent" role="button" tabindex="0" aria-label="Sélectionner le symbole"'+meta({...group[0],objectId:key})+'/>';}).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${number(page.width)}" height="${number(page.height)}" viewBox="0 0 ${number(page.width)} ${number(page.height)}"><style>${css}text{font-family:SoratroPrint,DejaVu Sans,sans-serif;font-kerning:none;font-variant-ligatures:none;}</style><rect width="100%" height="100%" fill="#fff"/>${interactive?page.systems.map(s=>`<rect x="${number(s.x)}" y="${number(s.y)}" width="${number(s.width)}" height="${number(s.height)}" fill="transparent" data-score-role="system" data-measure="${s.first}"/>`).join(''):''}${interactive?page.systems.flatMap(s=>s.measures.map(m=>`<rect x="${number(m.x)}" y="${number(m.y)}" width="${number(m.width)}" height="${number(m.height)}" fill="transparent" data-measure="${m.number}" role="button" tabindex="0" aria-label="Mesure ${m.number}"/>`)).join(''):''}${ops}${hits}</svg>`;
}
export function systemPage(page:ScorePage,system:ScoreSystem):ScorePage{const margin=20,dx=margin-system.x,dy=margin-system.y;return {...page,width:system.width+margin*2,height:system.height+margin*2,widthMm:(system.width+margin*2)/PX_PER_MM,heightMm:(system.height+margin*2)/PX_PER_MM,ops:system.ops.map(op=>({...op,x:op.x+dx,y:op.y+dy,...(op.timeX!==undefined?{timeX:op.timeX+dx}:{}),...(op.centerX!==undefined?{centerX:op.centerX+dx}:{}),...(op.kind==='line'||op.kind==='curve'?{x2:op.x2+dx,y2:op.y2+dy}:{}),...(op.kind==='curve'?{cx1:op.cx1+dx,cy1:op.cy1+dy,cx2:op.cx2+dx,cy2:op.cy2+dy}:{})})),systems:[system]};}
