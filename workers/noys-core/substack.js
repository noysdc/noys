import { PERSIAN_DATE_PICKER_SCRIPT, PERSIAN_DATE_PICKER_STYLE } from "./persian-date-picker.js";
const ORIGIN="https://noysdc.ir";
const SUBSTACK_HOME="https://noysdc.substack.com/";
const SUBSTACK_FEED="https://noysdc.substack.com/feed";
const INTERVAL=15*86400;
const ALLOWED=new Set(["p","br","h1","h2","h3","strong","b","em","i","u","ul","ol","li","blockquote","a","img","hr"]);
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}})}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function urlSafe(v,own=false){try{const u=new URL(String(v||"").trim());if(u.protocol!=="https:")return"";if(own&&u.hostname!=="noysdc.ir"&&!u.hostname.endsWith(".noysdc.ir"))return"";return u.href}catch(_){return""}}
function cleanHtml(input){
 let html=String(input||"").slice(0,180000).replace(/<(script|style|iframe|object|embed|svg|math|form|textarea|select|button|video|audio)\b[\s\S]*?<\/\1\s*>/gi,"").replace(/<!--[\s\S]*?-->/g,"");
 return html.replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi,(whole,raw,attrs)=>{
  const tag=raw.toLowerCase();if(!ALLOWED.has(tag))return"";
  if(whole.startsWith("</"))return["br","img","hr"].includes(tag)?"":"</"+tag+">";
  const kept=[];
  for(const m of attrs.matchAll(/\b(href|src|alt|title)\s*=\s*(["'])(.*?)\2/gi)){
   const name=m[1].toLowerCase(),value=m[3].trim();
   if(name==="href"){const u=urlSafe(value);if(u)kept.push('href="'+esc(u)+'"')}
   else if(name==="src"&&tag==="img"){const u=urlSafe(value,true);if(u)kept.push('src="'+esc(u)+'"')}
   else if(name==="alt"||name==="title")kept.push(name+'="'+esc(value.slice(0,300))+'"');
  }
  if(tag==="a")kept.push('target="_blank"','rel="noopener noreferrer"');
  return"<"+tag+(kept.length?" "+kept.join(" "):"")+">";
 }).trim();
}
function decode(v){return String(v||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&#x([0-9a-f]+);/gi,(_,n)=>{try{return String.fromCodePoint(parseInt(n,16))}catch(_){return""}}).replace(/&#(\d+);/g,(_,n)=>{try{return String.fromCodePoint(parseInt(n,10))}catch(_){return""}}).replace(/&nbsp;/gi," ").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")}
function tag(xml,name){const m=String(xml||"").match(new RegExp("<"+name+"\\b[^>]*>([\\s\\S]*?)</"+name+">","i"));return m?m[1]:""}
function text(v){return decode(v).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi," ").replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/blockquote)\b[^>]*>/gi,"\n").replace(/<[^>]*>/g," ").replace(/[\u200b\ufeff]/g,"").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").replace(/[ \t]{2,}/g," ").trim()}

const BRIEF_BLOCKS=new Set(["p","h1","h2","h3","ul","ol","blockquote"]);
const BRIEF_INLINE=new Set(["strong","b","em","i","u","a","br","li"]);
const BRIEF_SKIP=new Set(["figure","picture","table","thead","tbody","tfoot","tr","td","th","img","hr","script","style","iframe","svg","video","audio","object","embed"]);
function briefText(node){
 if(!node)return "";
 if(node.type==="text")return node.value;
 return (node.children||[]).map(briefText).join(node.tag==="ul"||node.tag==="ol"?" ":"");
}
function briefRender(node){
 if(node.type==="text")return esc(node.value);
 const inner=(node.children||[]).map(briefRender).join("");
 if(!node.tag)return inner;
 if(node.tag==="a"&&node.href)return '<a href="'+esc(node.href)+'" target="_blank" rel="noopener noreferrer">'+inner+"</a>";
 if(node.tag==="br")return "<br>";
 return "<"+node.tag+">"+inner+"</"+node.tag+">";
}
function briefParseBlocks(input,baseUrl){
 const root={type:"root",children:[]},stack=[root],skipping=[];
 const source=String(input||"").slice(0,180000).replace(/<!--[\s\S]*?-->/g,"");
 const tokens=source.match(/<[^>]*>|[^<]+/g)||[];
 for(const token of tokens){
  if(token[0]!=="<"){if(!skipping.length)stack[stack.length-1].children.push({type:"text",value:decode(token)});continue}
  const close=token.match(/^<\/\s*([a-z0-9:-]+)/i);
  if(close){
   const name=close[1].toLowerCase();
   if(skipping.length){for(let i=skipping.length-1;i>=0;i--){if(skipping[i]===name){skipping.length=i;break}}continue}
   for(let i=stack.length-1;i>0;i--){if(stack[i].rawTag===name){stack.length=i;break}}
   continue;
  }
  const open=token.match(/^<\s*([a-z0-9:-]+)\b([^>]*)>/i);if(!open)continue;
  const name=open[1].toLowerCase(),attrs=open[2]||"",voidTag=/\/\s*>$/.test(token)||/^(br|img|hr|meta|link|input|source|wbr)$/i.test(name);
  if(skipping.length){if(!voidTag)skipping.push(name);continue}
  if(BRIEF_SKIP.has(name)){if(!voidTag)skipping.push(name);continue}
  let tagName=BRIEF_BLOCKS.has(name)||BRIEF_INLINE.has(name)?name:null;
  if(name==="h4"||name==="h5"||name==="h6")tagName="h3";
  const node={type:"element",rawTag:name,tag:tagName,children:[]};
  if(name==="a"){
   const m=attrs.match(/\bhref\s*=\s*(["'])(.*?)\1/i);
   if(m){try{const resolved=new URL(decode(m[2]),baseUrl).href;node.href=urlSafe(resolved)}catch(_){}}
  }
  stack[stack.length-1].children.push(node);
  if(!voidTag)stack.push(node);
 }
 const blocks=[];let inline=[];
 const flush=()=>{if(inline.length){const p={type:"element",rawTag:"p",tag:"p",children:inline};if(briefText(p).trim())blocks.push(p);inline=[]}};
 const walk=node=>{
  if(node.type==="text"){inline.push(node);return}
  if(node.tag&&BRIEF_BLOCKS.has(node.tag)){flush();blocks.push(node);return}
  if(node.tag&&BRIEF_INLINE.has(node.tag)){inline.push(node);return}
  for(const child of node.children||[])walk(child);
 };
 for(const child of root.children)walk(child);flush();
 return blocks;
}
function briefIsSourceHeading(value){return /^(?:🔗\s*)?(?:منابع(?:\s*(?:و|،|:|$)|$)|مآخذ|پانویس|مطالعه\s+بیشتر|یادداشت\s+دقت)/i.test(String(value||"").replace(/\s+/g," ").trim())}
function briefNormalize(value){return String(value||"").replace(/[\u200b\ufeff\u00a0]/g," ").replace(/\s+/g," ").trim().toLocaleLowerCase("fa")}
function briefPlain(value){return text(String(value||"")).replace(/\s+/g," ").trim()}
function briefEnsureParagraphs(blocks){
 const paragraphs=blocks.filter(block=>block.tag==="p");
 if(paragraphs.length>=2){
  let count=0;const result=[];
  for(const block of blocks){
   if(block.tag==="p"&&++count>3)break;
   result.push(block);
  }
  return result;
 }
 if(paragraphs.length!==1)return blocks;
 const source=briefText(paragraphs[0]).replace(/\s+/g," ").trim();
 if(source.length<320)return blocks;
 const sentences=(source.match(/[^.!؟?…]+[.!؟?…]+|[^.!؟?…]+$/g)||[source]).map(x=>x.trim()).filter(Boolean);
 if(sentences.length<2)return blocks;
 const count=Math.min(3,Math.max(2,Math.ceil(source.length/650)));
 const groups=[];let cursor=0,remaining=sentences.reduce((n,x)=>n+x.length+1,0);
 for(let i=0;i<count&&cursor<sentences.length;i++){
  const left=count-i,target=Math.ceil(remaining/left),parts=[];let size=0;
  while(cursor<sentences.length){
   const sentence=sentences[cursor];
   if(parts.length&&sentences.length-cursor<=left-1)break;
   if(parts.length&&size+sentence.length>target&&size>=target*.62)break;
   parts.push(sentence);size+=sentence.length+1;cursor++;
   if(size>=target)break;
  }
  groups.push(parts.join(" "));remaining=sentences.slice(cursor).reduce((n,x)=>n+x.length+1,0);
 }
 const split=groups.filter(Boolean).map(value=>({type:"element",rawTag:"p",tag:"p",children:[{type:"text",value}]}));
 if(split.length<2)return blocks;
 const index=blocks.indexOf(paragraphs[0]);
 return [...blocks.slice(0,index),...split,...blocks.slice(index+1)];
}
function briefSentence(value,max=180){
 const s=String(value||"").trim(),part=s.slice(0,max+1),ends=[...part.matchAll(/[.!؟?…](?:\s|$)/g)];
 if(ends.length)return part.slice(0,ends[0].index+1).trim();
 return s.length<=max?s:s.slice(0,max).trim();
}
/**
 * Builds a short, continuous Substack teaser from the structured HTML in an Atom entry.
 * This pure helper does not fetch data, touch D1, or change the existing copy workflow.
 */
export function buildSubstackBrief(item={}){
 const title=String(item.title||"").trim();
 const base=urlSafe(item.url)||ORIGIN+"/";
 const blocks=briefParseBlocks(item.contentHtml||item.content_html||"",base);
 const summary=briefPlain(item.summary||item.excerpt||"");
 let subtitle=String(item.subtitle||"").trim();
 let removedH1=false,subtitleHeading=null;
 const titleKey=briefNormalize(title);
 for(let i=0;i<blocks.length;i++){
  const b=blocks[i],t=briefNormalize(briefText(b));
  if(b.tag==="h1"&&!removedH1){blocks.splice(i,1);removedH1=true;i--;continue}
  if(!subtitle&&removedH1&&b.tag==="h2"&&t.length>0&&t.length<=180&&!briefIsSourceHeading(t)){subtitle=briefSentence(briefText(b),180);subtitleHeading=b;break}
 }
 if(!subtitle&&summary)subtitle=briefSentence(summary,180);
 if(!subtitle)subtitle="روایتی از پرونده‌های نویز";
 if(subtitleHeading){const i=blocks.indexOf(subtitleHeading);if(i>=0)blocks.splice(i,1)}
 let editorial="";
 if(blocks[0]&&blocks[0].tag==="blockquote"&&/^یادداشت(?:\s|:|،)/.test(briefText(blocks[0]).trim())){
  const note=blocks.shift(),noteText=briefText(note).replace(/\s+/g," ").trim();
  if(noteText.length>600){
   const boundary=[...noteText.slice(0,601).matchAll(/[.!؟?…](?:\s|$)/g)].pop();
   editorial="<blockquote><p>"+esc(boundary?noteText.slice(0,boundary.index+1):noteText.slice(0,597).trim()+"…")+"</p></blockquote>";
  }else editorial=briefRender(note);
  // The note is kept separately from the narrative budget.
 }
 const selected=[];let used=0,stopped=false;
 for(let i=0;i<blocks.length;i++){
  const block=blocks[i],visible=briefText(block).replace(/\s+/g," ").trim();
  if(!visible)continue;
  if(block.tag==="h1"&&briefNormalize(visible)===titleKey)continue;
  if(block.tag==="h2"||block.tag==="h3"){
   if(briefIsSourceHeading(visible)){stopped=true;break}
   const next=blocks.slice(i+1).find(x=>briefText(x).trim());
   if(!next||!["p","ul","ol","blockquote"].includes(next.tag))continue;
  }
  const size=visible.length;
  if(selected.length&&used+size>2200)break;
  if(!selected.length&&size>2600){selected.push(block);used+=size;break}
  selected.push(block);used+=size;
  if(used>=1500)break;
 }
 const bodyParts=[];
 if(editorial)bodyParts.push(editorial);
 const narrativeBlocks=briefEnsureParagraphs(selected);
 const narrativeParagraphs=narrativeBlocks.filter(block=>block.tag==="p");
 if(narrativeParagraphs.length<2&&summary&&briefNormalize(summary)!==briefNormalize(narrativeParagraphs.map(briefText).join(" "))){
  narrativeBlocks.push({type:"element",rawTag:"p",tag:"p",children:[{type:"text",value:summary}]});
 }
 bodyParts.push(...narrativeBlocks.map(briefRender));
 return {subtitle,bodyHtml:bodyParts.join(""),excerptText:[editorial?briefPlain(editorial):"",...selected.map(briefText)].filter(Boolean).join("\n\n"),characters:used,hasEditorialNote:Boolean(editorial),stoppedAtSources:stopped};
}

export function parseNoysFeed(xml){
 const entries=String(xml||"").match(/<entry\b[\s\S]*?<\/entry>/gi)||[],out=[];
 for(const e of entries.slice(0,40)){
  const title=text(tag(e,"title")),id=text(tag(e,"id")),lm=e.match(/<link\b(?=[^>]*\brel=["']alternate["'])[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i)||e.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i);
  const link=urlSafe(decode(lm?lm[1]:id),true);if(!title||!link)continue;
  const cats=[...e.matchAll(/<category\b[^>]*\bterm=["']([^"']+)["'][^>]*\/?>/gi)].map(x=>decode(x[1]).toLowerCase());if(cats.includes("podcast"))continue;
  const c=decode(tag(e,"content")),summaryHtml=decode(tag(e,"summary")),summary=text(summaryHtml),body=text(c).length>=100?text(c):summary,im=(c+" "+summaryHtml).match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)||e.match(/<(?:media:thumbnail|media:content)\b[^>]*\burl=["']([^"']+)["']/i)||e.match(/<enclosure\b[^>]*\burl=["']([^"']+)["']/i);
  out.push({title:title.slice(0,240),url:link,excerpt:body.slice(0,1800),summary,contentHtml:c,image:im?urlSafe(decode(im[1]),true):""});
 }return out;
}
export function parseSubstackFeed(xml){
 const items=String(xml||"").match(/<item\b[\s\S]*?<\/item>/gi)||[];
 return items.slice(0,30).map(x=>({title:text(tag(x,"title")),url:urlSafe(text(tag(x,"link"))),published_at:text(tag(x,"pubDate"))})).filter(x=>x.title&&x.url);
}
const PODCAST_STOPWORDS=new Set(["نویز","پادکست","اپیزود","قسمت","داستان","پرونده","واقعی","روایت","یک","از","در","با","برای","به","و","the","and","episode","noys","case","story"]);
function podcastTerms(value){
 return new Set(briefNormalize(value).replace(/[^\p{L}\p{N}]+/gu," ").split(" ").filter(x=>x.length>=3&&!PODCAST_STOPWORDS.has(x)));
}
export function findRelatedPodcastEpisode(item={},episodes=[]){
 const articleTerms=podcastTerms([item.title,item.summary,item.excerpt].filter(Boolean).join(" "));
 let best=null,bestScore=1,tied=false;
 for(const episode of episodes){
  const episodeTerms=podcastTerms([episode.title,episode.summary,episode.excerpt].filter(Boolean).join(" "));
  let score=0;
  for(const term of episodeTerms)if(articleTerms.has(term))score++;
  if(score>bestScore){best=episode;bestScore=score;tied=false}
  else if(score===bestScore&&score>1)tied=true;
 }
 return best&&!tied?best:null;
}
export function generatedHtml(item,episodes=[]){
 const brief=buildSubstackBrief(item);
 const body=brief.bodyHtml||(item.excerpt?"<p>"+esc(item.excerpt)+"</p>":"");
 const related=findRelatedPodcastEpisode(item,episodes);
 const podcastUrl=related?urlSafe(related.url,true):ORIGIN+"/podcast/";
 const podcastLabel=related?"شنیدن اپیزود مرتبط: "+related.title:"شنیدن همه اپیزودهای پادکست نویز در سایت";
 return "<h2>"+esc(item.title)+"</h2>"+body+
 "<p>این مطلب بخشی از پرونده‌ای است که در نویز منتشر شده است. روایت کامل و منابع را در سایت نویز بخوانید و برای شنیدن روایت صوتی، پادکست نویز را دنبال کنید.</p>"+
 '<p><a href="'+esc(item.url)+'">خواندن نسخه کامل مقاله در وب‌سایت نویز</a></p>'+
 '<p><a href="'+esc(podcastUrl)+'">'+esc(podcastLabel)+'</a></p>';
}
async function articleCover(url){
 try{
  const response=await fetch(url,{headers:{"accept":"text/html","user-agent":"NOYS-Substack-Drafts/1.0"}});
  if(!response.ok)return "";
  const html=(await response.text()).slice(0,300000),metas=html.match(/<meta\b[^>]*>/gi)||[];
  for(const meta of metas){
   const key=(meta.match(/\b(?:property|name|itemprop)=["']([^"']+)["']/i)||[])[1]||"";
   const value=(meta.match(/\bcontent=["']([^"']+)["']/i)||[])[1]||"";
   if(/^(og:image|twitter:image|image)$/i.test(key)&&value){
    let absolute;try{absolute=new URL(decode(value),url).href}catch(_){continue}
    const safe=urlSafe(absolute,true);if(safe)return safe;
   }
  }
  const link=html.match(/<link\b(?=[^>]*\brel=["']image_src["'])[^>]*\bhref=["']([^"']+)["']/i);
  if(link){let absolute;try{absolute=new URL(decode(link[1]),url).href}catch(_){return ""}return urlSafe(absolute,true)}
  return "";
 }catch(_){return ""}
}
export function parsePodcastEpisodes(html){
 const headings=String(html||"").match(/<h3\b[^>]*>[\s\S]*?<\/h3>/gi)||[],out=[];
 for(const heading of headings){
  const open=heading.match(/^<h3\b([^>]*)>/i),attrs=open?open[1]:"";
  if(!/\bclass=["'][^"']*\bpodcast-card-title\b[^"']*["']/i.test(attrs))continue;
  const urlMatch=attrs.match(/\bdata-episode-url=["']([^"']+)["']/i);
  const url=urlMatch?urlSafe(decode(urlMatch[1]),true):"";
  if(!url)continue;
  const title=text(heading.replace(/^<h3\b[^>]*>/i,"").replace(/<\/h3>\s*$/i,""));
  if(!title)continue;
  const descriptionMatch=attrs.match(/\bdata-episode-description=["']([^"']*)["']/i);
  const summary=descriptionMatch?text(decode(descriptionMatch[1])).slice(0,1200):"";
  out.push({title:title.slice(0,240),url,summary,excerpt:summary});
 }
 return out;
}
async function siteContent(){
 const feedPromise=fetch(ORIGIN+"/feed.xml",{headers:{"accept":"application/atom+xml, application/xml, text/xml","user-agent":"NOYS-Substack-Drafts/1.0"}});
 const episodesPromise=fetch(ORIGIN+"/podcast/",{headers:{"accept":"text/html","user-agent":"NOYS-Substack-Drafts/1.0"}})
  .then(async r=>r.ok?parsePodcastEpisodes(await r.text()):[])
  .catch(()=>[]);
 const [r,podcastEpisodes]=await Promise.all([feedPromise,episodesPromise]);
 if(!r.ok)throw new Error("فید سایت نویز در دسترس نیست (HTTP "+r.status+").");
 return {articles:parseNoysFeed(await r.text()),podcastEpisodes};
}
async function insertDraft(env,item,now,automatic,episodes=[]){
 const cover=item.image||await articleCover(item.url);
 await env.DB.prepare("INSERT INTO substack_drafts (title,subtitle,body_html,cover_image,source_url,source_title,status,auto_generated,created_at,updated_at) VALUES(?,?,?,?,?,?,'draft',?,?,?)")
 .bind(item.title,buildSubstackBrief(item).subtitle,generatedHtml(item,episodes),cover||null,item.url,item.title,automatic?1:0,now,now).run();
 return env.DB.prepare("SELECT * FROM substack_drafts WHERE source_url=?").bind(item.url).first();
}

async function loadSubstackSources(){
 const response=await fetch(ORIGIN+"/social-content.json",{headers:{"accept":"application/json","user-agent":"NOYS-Substack-Source-Picker/1.0"},redirect: "follow",cache:"no-store"});
 if(!response.ok)throw new Error("فهرست محتوای نویز در دسترس نیست (HTTP "+response.status+").");
 const raw=await response.json();
 const clean=(items,kind)=>Array.isArray(items)?items.slice(0,500).map(item=>{
  const url=urlSafe(item&&item.url,true),title=String(item&&item.title||"").trim().slice(0,240);
  if(!url||!title)return null;
  return {kind,title,url,description:text(item.description||"").slice(0,1200),image:urlSafe(item.image,true),article_count:Math.max(0,Number(item.article_count||0))};
 }).filter(Boolean):[];
 const series=(Array.isArray(raw.series)?raw.series:[]).slice(0,500).map(original=>{
  const item=clean([original],"series")[0];
  if(!item)return null;
  item.articles=clean(original.articles,"article").slice(0,80);
  return item;
 }).filter(Boolean);
 return {articles:clean(raw.articles,"article"),podcasts:clean(raw.podcasts,"podcast"),series};
}
function substackSourceHtml(item,kind,articleItem=null,seriesArticles=[]){
 if(kind==="article"&&articleItem)return generatedHtml(articleItem,[]);
 const cleanDescription=briefPlain(item.description||"");
 const paragraphs=[];
 if(cleanDescription)paragraphs.push(cleanDescription);
 if(kind==="series"){
  for(const article of seriesArticles.slice(0,2)){
   const detail=[article.title,briefPlain(article.description||"")].filter(Boolean).join(" — ");
   if(detail)paragraphs.push(detail);
  }
  const narrative=paragraphs.slice(0,3).map(value=>"<p>"+esc(value)+"</p>").join("");
  const links=seriesArticles.map(article=>'<li><a href="'+esc(article.url)+'">'+esc(article.title)+'</a></li>').join("");
  return "<h2>"+esc(item.title)+"</h2>"+narrative+
   (links?'<h3>مقالات این پرونده</h3><ul>'+links+"</ul>":"")+
   '<p><a href="'+esc(item.url)+'">مشاهده پرونده در وب‌سایت نویز</a></p>';
 }
 if(kind==="podcast"){
  let pieces=[];
  if(cleanDescription){
   const sentences=(cleanDescription.match(/[^.!؟?…]+[.!؟?…]+|[^.!؟?…]+$/g)||[cleanDescription]).map(x=>x.trim()).filter(Boolean);
   if(sentences.length>=2){
    const midpoint=Math.ceil(sentences.length/2);
    pieces=[sentences.slice(0,midpoint).join(" "),sentences.slice(midpoint).join(" ")].filter(Boolean);
   }else pieces=[cleanDescription];
  }
  if(pieces.length===1&&pieces[0].length>=260){
   const words=pieces[0].split(/\s+/),mid=Math.ceil(words.length/2);
   pieces=[words.slice(0,mid).join(" "),words.slice(mid).join(" ")].filter(Boolean);
  }
  const narrative=pieces.slice(0,3).map(value=>"<p>"+esc(value)+"</p>").join("");
  return "<h2>"+esc(item.title)+"</h2>"+narrative+
   '<p>برای شنیدن روایت کامل، <a href="'+esc(item.url)+'">اپیزود را در وب‌سایت نویز بشنو</a>.</p>';
 }
 const narrative=paragraphs.slice(0,3).map(value=>"<p>"+esc(value)+"</p>").join("");
 return "<h2>"+esc(item.title)+"</h2>"+narrative+
  '<p><a href="'+esc(item.url)+'">خواندن نسخه کامل مقاله در وب‌سایت نویز</a></p>';
}
export async function createSubstackAutoDraft(env,options={}){
 if(!env||!env.DB)return{skipped:"database_unavailable"};
 const now=Number(options.now||Math.floor(Date.now()/1000));
 const last=await env.DB.prepare("SELECT MAX(created_at) AS latest FROM substack_drafts WHERE auto_generated=1").first();
 if(!options.force&&Number(last&&last.latest||0)&&now-Number(last.latest)<INTERVAL)return{skipped:"cadence_not_due",next_at:Number(last.latest)+INTERVAL};
 const site=await siteContent();
 for(const item of site.articles){const old=await env.DB.prepare("SELECT id FROM substack_drafts WHERE source_url=? LIMIT 1").bind(item.url).first();if(old)continue;
  const draft=await insertDraft(env,item,now,true,site.podcastEpisodes);return{created:true,id:draft&&draft.id||null,title:item.title,source_url:item.url,created_at:now};}
 return{skipped:"no_new_article"};
}
export async function handleSubstackApi(request,env,path){
 if(request.method==="GET"&&path==="/admin/api/substack/content"){
  try{return json({sources:await loadSubstackSources()})}
  catch(e){return json({error:"دریافت فهرست محتوا ناموفق بود: "+String(e.message||e).slice(0,180)},503)}
 }
 if(request.method==="GET"&&path==="/admin/api/substack/drafts"){
  try{const r=await env.DB.prepare("SELECT id,title,subtitle,body_html,source_url,cover_image,status,auto_generated,scheduled_for,published_url,created_at,updated_at FROM substack_drafts ORDER BY updated_at DESC LIMIT 60").all();const drafts=r.results||[];for(const draft of drafts.filter(x=>!x.cover_image&&x.source_url).slice(0,10)){const cover=await articleCover(draft.source_url);if(cover){await env.DB.prepare("UPDATE substack_drafts SET cover_image=? WHERE id=? AND cover_image IS NULL").bind(cover,draft.id).run();draft.cover_image=cover}}return json({drafts})}
  catch(_){return json({error:"جدول پیش‌نویس‌های Substack آماده نیست؛ migration جدید باید اجرا شود."},503)}
 }
 if(request.method==="GET"&&path==="/admin/api/substack/published"){
  try{const r=await fetch(SUBSTACK_FEED,{headers:{"accept":"application/rss+xml, application/xml, text/xml","user-agent":"NOYS-Substack-Feed/1.0"}});if(!r.ok)throw new Error("HTTP "+r.status);return json({items:parseSubstackFeed(await r.text()),feed:SUBSTACK_FEED})}
  catch(e){return json({error:"دریافت RSS ناموفق بود: "+String(e.message||e).slice(0,160)},502)}
 }
 if(request.method!=="POST")return json({error:"Method not allowed"},405);
 const origin=request.headers.get("origin");if(!origin||origin!==new URL(request.url).origin)return json({error:"درخواست نامعتبر است."},403);
 let body;try{body=await request.json()}catch(_){return json({error:"بدنه درخواست معتبر نیست."},400)}
 if(path==="/admin/api/substack/create-from-source"){
  const kind=String(body.kind||""),url=urlSafe(body.url,true),collection={article:"articles",podcast:"podcasts",series:"series"}[kind];
  if(!collection||!url)return json({error:"نوع محتوا یا لینک انتخاب‌شده معتبر نیست."},400);
  try{
   const sources=await loadSubstackSources(),item=sources[collection].find(x=>x.url===url);
   if(!item)return json({error:"محتوای انتخاب‌شده در فهرست فعلی نویز پیدا نشد."},404);
   const existing=await env.DB.prepare("SELECT * FROM substack_drafts WHERE source_url=? LIMIT 1").bind(url).first();
   if(existing)return json({ok:true,existing:true,draft:existing});
   let articleItem=null,seriesArticles=item.articles||[];
   if(kind==="article"){
    const site=await siteContent();
    articleItem=site.articles.find(x=>x.url===url)||null;
   }
   const now=Math.floor(Date.now()/1000),cover=item.image||await articleCover(url);
   const bodyHtml=cleanHtml(substackSourceHtml(item,kind,articleItem,seriesArticles));
   const subtitle=kind==="article"&&articleItem?buildSubstackBrief(articleItem).subtitle:
    (item.description?String(item.description).slice(0,180):"روایتی از پرونده‌های نویز");
   await env.DB.prepare("INSERT INTO substack_drafts (title,subtitle,body_html,cover_image,source_url,source_title,status,auto_generated,created_at,updated_at) VALUES(?,?,?,?,?,?,'draft',0,?,?)")
    .bind(item.title,subtitle,bodyHtml,cover||null,url,item.title,now,now).run();
   const draft=await env.DB.prepare("SELECT * FROM substack_drafts WHERE source_url=? LIMIT 1").bind(url).first();
   return json({ok:true,existing:false,draft});
  }catch(e){return json({error:"ساخت پیش‌نویس ناموفق بود: "+String(e.message||e).slice(0,180)},400)}
 }
 if(path==="/admin/api/substack/generate"){
  try{const site=await siteContent();for(const item of site.articles){const old=await env.DB.prepare("SELECT * FROM substack_drafts WHERE source_url=? LIMIT 1").bind(item.url).first();if(old)continue;return json({ok:true,draft:await insertDraft(env,item,Math.floor(Date.now()/1000),false,site.podcastEpisodes)})}
   return json({error:"مقاله تازه‌ای برای ساخت پیش‌نویس پیدا نشد؛ مطالب قبلی تکرار نمی‌شوند."},409)}
  catch(e){return json({error:String(e.message||e).slice(0,240)},502)}
 }
 if(path==="/admin/api/substack/drafts"){
  const title=String(body.title||"").trim().slice(0,240),subtitle=String(body.subtitle||"").trim().slice(0,400),html=cleanHtml(body.body_html),cover=body.cover_image?urlSafe(body.cover_image,true):"",source=body.source_url?urlSafe(body.source_url,true):"",scheduled=body.scheduled_for?Math.floor(new Date(body.scheduled_for).getTime()/1000):null,now=Math.floor(Date.now()/1000);
  if(!title)return json({error:"تیتر مطلب را وارد کنید."},400);
  if(body.cover_image&&!cover)return json({error:"آدرس کاور باید HTTPS و روی دامنه نویز باشد."},400);
  if(body.source_url&&!source)return json({error:"لینک منبع باید HTTPS و روی دامنه نویز باشد."},400);
  if(body.scheduled_for&&(!Number.isFinite(scheduled)||scheduled<now-60))return json({error:"زمان‌بندی باید معتبر و در آینده باشد."},400);
  try{let draft;
   if(body.id){await env.DB.prepare("UPDATE substack_drafts SET title=?,subtitle=?,body_html=?,cover_image=?,source_url=?,scheduled_for=?,updated_at=? WHERE id=? AND status!='published'").bind(title,subtitle,html,cover||null,source||null,scheduled,now,Number(body.id)).run();draft=await env.DB.prepare("SELECT * FROM substack_drafts WHERE id=?").bind(Number(body.id)).first();if(!draft)return json({error:"پیش‌نویس پیدا نشد یا قبلاً منتشر شده است."},404)}
   else{await env.DB.prepare("INSERT INTO substack_drafts (title,subtitle,body_html,cover_image,source_url,status,auto_generated,scheduled_for,created_at,updated_at) VALUES(?,?,?,?,?,'draft',0,?,?,?)").bind(title,subtitle,html,cover||null,source||null,scheduled,now,now).run();draft=source?await env.DB.prepare("SELECT * FROM substack_drafts WHERE source_url=?").bind(source).first():await env.DB.prepare("SELECT * FROM substack_drafts ORDER BY id DESC LIMIT 1").first()}
   return json({ok:true,draft});
  }catch(e){return json({error:String(e.message||e).includes("UNIQUE")?"برای این مقاله قبلاً پیش‌نویس ساخته شده است.":"ذخیره پیش‌نویس ناموفق بود: "+String(e.message||e).slice(0,150)},400)}
 }
 if(path==="/admin/api/substack/delete"){
  const id=Number(body.id);
  if(!Number.isInteger(id)||id<1)return json({error:"شناسه پیش‌نویس معتبر نیست."},400);
  try{
   const draft=await env.DB.prepare("SELECT id,status FROM substack_drafts WHERE id=?").bind(id).first();
   if(!draft)return json({error:"پیش‌نویس پیدا نشد."},404);
   if(draft.status==="published")return json({error:"مطلب منتشرشده از این بخش قابل حذف نیست."},409);
   const result=await env.DB.prepare("DELETE FROM substack_drafts WHERE id=? AND status!='published'").bind(id).run();
   if(!Number(result&&result.meta&&result.meta.changes||0))return json({error:"حذف انجام نشد؛ وضعیت مطلب تغییر کرده است."},409);
   return json({ok:true,id});
  }catch(e){return json({error:"حذف پیش‌نویس ناموفق بود: "+String(e.message||e).slice(0,160)},500)}
 }
 if(path==="/admin/api/substack/mark-published"){
  const id=Number(body.id),link=urlSafe(body.published_url);let host="";try{host=new URL(link).hostname}catch(_){}
  if(!Number.isInteger(id)||id<1||!link||(host!=="substack.com"&&!host.endsWith(".substack.com")))return json({error:"شناسه پیش‌نویس یا لینک Substack معتبر نیست."},400);
  const now=Math.floor(Date.now()/1000),r=await env.DB.prepare("UPDATE substack_drafts SET status='published',published_url=?,published_at=?,updated_at=? WHERE id=? AND status!='published'").bind(link,now,now,id).run();
  if(!Number(r&&r.meta&&r.meta.changes||0))return json({error:"پیش‌نویس پیدا نشد یا قبلاً منتشر شده است."},404);
  return json({ok:true,id,published_url:link,published_at:now});
 }
 return json({error:"Not found"},404);
}
export function substackDashboard(){
 const content='<div class="notice" id="sb-notice">ساخت و ویرایش پیش‌نویس در NOYS؛ انتشار نهایی با تأیید تو در Substack انجام می‌شود.</div>'+
 '<section class="grid"><article class="card"><div>پیش‌نویس‌ها</div><div class="metric" id="sb-count">—</div><small>ذخیره‌شده در NOYS</small></article><article class="card"><div>منتشرشده‌ها</div><div class="metric" id="sb-published">—</div><small>ثبت‌شده در پنل</small></article><article class="card"><div>نوبت بعدی ساخت خودکار</div><div class="metric" id="sb-next">—</div><small>هر ۱۵ روز</small></article></section>'+
 '<section class="section card" id="sb-source-picker"><div class="section-head"><h2>انتخاب محتوا از نویز</h2><span class="muted">مقاله، اپیزود پادکست یا پرونده</span></div>'+
 '<div class="toolbar"><select id="sb-source-kind" aria-label="نوع محتوای منبع" style="padding:10px;border:1px solid #3a414c;border-radius:8px;background:#10141c;color:#f5f6fa;font:inherit"><option value="articles">مقالات</option><option value="podcasts">پادکست‌ها</option><option value="series">پرونده‌ها</option></select><input id="sb-source-search" type="search" placeholder="جست‌وجو در عنوان و توضیحات…" style="flex:1;min-width:180px;padding:10px"></div>'+
 '<div id="sb-source-list" class="sb-source-list" aria-live="polite">در حال دریافت فهرست محتوا…</div>'+
 '<div class="toolbar"><button class="btn primary" id="sb-source-create" disabled>ساخت پیش‌نویس از محتوای انتخاب‌شده</button><span id="sb-source-status" class="muted" role="status">یک محتوا را انتخاب کن.</span></div></section>'+
 '<section class="section card"><div class="section-head"><h2>ویرایشگر مطلب</h2><div><button class="btn" id="sb-new">مطلب تازه</button> <button class="btn" id="sb-generate">ساخت خودکار از آخرین مقاله NOYS</button></div></div>'+
 '<label>تیتر اصلی<input id="sb-title" maxlength="240" style="display:block;width:100%;padding:11px;margin:6px 0 12px"></label><label>زیرتیتر<input id="sb-subtitle" maxlength="400" style="display:block;width:100%;padding:11px;margin:6px 0 12px"></label>'+
 '<label>تصویر کاور (لینک مستقیم از سایت NOYS)<input id="sb-cover" placeholder="https://noysdc.ir/assets/img/..." style="display:block;width:100%;padding:11px;margin:6px 0"></label><img id="sb-cover-preview" style="display:none;max-width:260px;max-height:150px;object-fit:cover;border-radius:10px;margin:8px 0">'+
 '<label>لینک مقاله اصلی<input id="sb-source" placeholder="https://noysdc.ir/..." style="display:block;width:100%;padding:11px;margin:6px 0 12px"></label>'+
 '<div class="section-head"><h3>متن مطلب</h3><span class="muted">نوشتن، جای‌گذاری، قالب‌بندی، لینک و تصویر</span></div><div class="toolbar">'+
 '<button class="btn" data-cmd="bold">ضخیم</button><button class="btn" data-cmd="italic">مورب</button><button class="btn" data-block="h2">تیتر</button><button class="btn" data-block="h3">زیرتیتر</button><button class="btn" data-block="blockquote">نقل‌قول</button><button class="btn" id="sb-link">لینک</button><button class="btn" id="sb-image">درج تصویر</button><button class="btn" id="sb-preview-btn">پیش‌نمایش</button><button class="btn" data-cmd="insertUnorderedList">فهرست</button></div>'+
 '<div id="sb-editor" contenteditable="true" data-placeholder="متن را اینجا بنویس یا جای‌گذاری کن…" style="min-height:320px;padding:18px;border:1px solid #3a414c;border-radius:12px;background:#10141c;line-height:2.1"></div><div id="sb-preview-box" hidden class="card" style="margin-top:14px;background:#111722"></div>'+
 '<label class="muted">زمان پیشنهادی انتشار (اختیاری)<input id="sb-schedule" type="datetime-local" style="display:block;padding:9px;margin:6px 0 14px"></label>'+
 '<div class="toolbar"><button class="btn primary" id="sb-save">ذخیره پیش‌نویس</button><button class="btn" id="sb-copy">کپی نسخه آماده Substack</button><a class="btn" href="'+SUBSTACK_HOME+'" target="_blank" rel="noopener">رفتن به Substack</a><button class="btn" id="sb-mark" disabled>ثبت انتشار انجام‌شده</button></div>'+
 '<label>لینک مطلب پس از انتشار<input id="sb-published-url" placeholder="https://noysdc.substack.com/p/..." style="display:block;width:100%;padding:10px;margin:6px 0"></label><p id="sb-status" class="muted" role="status">پس از کپی، متن را در Substack قرار بده و بعد لینک انتشار را ثبت کن.</p></section>'+
 '<section class="section card"><div class="section-head"><h2>پیش‌نویس‌های ذخیره‌شده</h2><button class="btn" id="sb-refresh">به‌روزرسانی</button></div><div class="table-wrap"><table><thead><tr><th>تیتر</th><th>منبع</th><th>وضعیت</th><th>ساخت</th><th>آخرین تغییر</th><th></th></tr></thead><tbody id="sb-rows"></tbody></table></div></section>'+
 '<section class="section card"><div class="section-head"><h2>مطالب منتشرشده در Substack</h2><button class="btn" id="sb-feed">دریافت RSS</button></div><div id="sb-feed-list" class="muted">RSS نشریه برای نمایش مطالب منتشرشده خوانده می‌شود.</div></section>';
 const script=`<script data-cfasync="false">(()=>{const $=id=>document.getElementById(id),ed=$("sb-editor"),status=$("sb-status");let current=null,rows=[];const safe=s=>String(s??"").replace(/[&<>"\']/g,c=>c==="&"?"&amp;":c==="<"?"&lt;":c===">"?"&gt;":({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","\'":"&#39;"})[c]);const req=async(p,o={})=>{const r=await fetch(p,{credentials:"same-origin",cache:"no-store",...o,headers:{...(o.headers||{}),...(o.body?{"content-type":"application/json"}:{})}});const d=await r.json();if(!r.ok)throw Error(d.error||"درخواست ناموفق بود");return d};
let sourceIndex={articles:[],podcasts:[],series:[]},sourceMatches=[],selectedSource=null;
function renderSourceItems(){
 const kind=$("sb-source-kind").value,q=$("sb-source-search").value.trim().toLocaleLowerCase("fa");
 sourceMatches=(sourceIndex[kind]||[]).filter(item=>(item.title+" "+(item.description||"")).toLocaleLowerCase("fa").includes(q));
 const box=$("sb-source-list");
 box.innerHTML=sourceMatches.map((item,index)=>'<button type="button" class="sb-source-item'+(selectedSource&&selectedSource.url===item.url?' active':'')+'" data-source-index="'+index+'"><strong>'+safe(item.title)+'</strong><small>'+(kind==="series"?"پرونده · "+Number(item.article_count||0)+" مقاله":kind==="podcasts"?"اپیزود پادکست":"مقاله")+'</small></button>').join("")||'<div class="muted">محتوایی با این جست‌وجو پیدا نشد.</div>';
 box.querySelectorAll("[data-source-index]").forEach(button=>button.addEventListener("click",()=>{
  selectedSource=sourceMatches[Number(button.dataset.sourceIndex)]||null;
  $("sb-source-create").disabled=!selectedSource;
  $("sb-source-status").textContent=selectedSource?"انتخاب شد: "+selectedSource.title:"یک محتوا را انتخاب کن.";
  renderSourceItems();
 }));
}
async function loadSourceIndex(){
 try{const data=await req("/admin/api/substack/content");sourceIndex=data.sources||{articles:[],podcasts:[],series:[]};renderSourceItems();
  const count=sourceIndex.articles.length+sourceIndex.podcasts.length+sourceIndex.series.length;
  $("sb-source-status").textContent="فهرست به‌روز شد · "+count+" مورد";
 }catch(e){$("sb-source-list").textContent="دریافت فهرست ممکن نشد: "+e.message;$("sb-source-status").textContent="خطا در دریافت محتوا";}
}
function clear(){current=null;["sb-title","sb-subtitle","sb-cover","sb-source","sb-schedule","sb-published-url"].forEach(x=>$(x).value="");ed.innerHTML="";$("sb-mark").disabled=true;$("sb-cover-preview").style.display="none";status.textContent="مطلب تازه"}function edit(d){current=d.id;$("sb-title").value=d.title||"";$("sb-subtitle").value=d.subtitle||"";$("sb-cover").value=d.cover_image||"";$("sb-source").value=d.source_url||"";const scheduledDate=d.scheduled_for?new Date(d.scheduled_for*1000):null;if(scheduledDate){scheduledDate.setMinutes(scheduledDate.getMinutes()-scheduledDate.getTimezoneOffset());$("sb-schedule").value=scheduledDate.toISOString().slice(0,16)}else{$("sb-schedule").value=""};$("sb-published-url").value=d.published_url||"";ed.innerHTML=d.body_html||"";$("sb-mark").disabled=d.status==="published";preview();status.textContent="ویرایش پیش‌نویس شماره "+d.id}function preview(){const v=$("sb-cover").value.trim(),im=$("sb-cover-preview");if(v.startsWith("https://noysdc.ir/")){im.src=v;im.style.display="block"}else{im.removeAttribute("src");im.style.display="none"}}function payload(){return{id:current,title:$("sb-title").value,subtitle:$("sb-subtitle").value,cover_image:$("sb-cover").value,source_url:$("sb-source").value,scheduled_for:$("sb-schedule").value?new Date($("sb-schedule").value).toISOString():null,body_html:ed.innerHTML}}async function load(){try{const d=await req("/admin/api/substack/drafts");rows=d.drafts||[];$("sb-count").textContent=rows.filter(x=>x.status!=="published").length;$("sb-published").textContent=rows.filter(x=>x.status==="published").length;$("sb-rows").innerHTML=rows.map(x=>"<tr><td>"+safe(x.title)+"</td><td>"+safe(x.source_url||"—")+"</td><td>"+safe(x.status==="published"?"منتشرشده":"پیش‌نویس")+"</td><td>"+(x.auto_generated?"خودکار":"دستی")+"</td><td>"+safe(new Date(x.updated_at*1000).toLocaleString("fa-IR"))+"</td><td><button class=btn data-edit="+x.id+">ویرایش</button> "+(x.status==="published"?"":"<button class=btn data-delete="+x.id+">حذف</button>")+"</td></tr>").join("")||"<tr><td colspan=6>هنوز پیش‌نویسی ساخته نشده است.</td></tr>";$("sb-rows").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>edit(rows.find(x=>x.id===Number(b.dataset.edit)))));$("sb-rows").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",async()=>{const id=Number(b.dataset.delete),draft=rows.find(x=>x.id===id);if(!draft||!confirm("پیش‌نویس «"+draft.title+"» از پنل NOYS حذف شود؟ این کار قابل بازگشت نیست."))return;try{await req("/admin/api/substack/delete",{method:"POST",body:JSON.stringify({id})});if(current===id)clear();status.textContent="پیش‌نویس از پنل NOYS حذف شد.";await load()}catch(e){status.textContent="حذف انجام نشد: "+e.message}}));const last=rows.filter(x=>x.auto_generated).sort((a,b)=>b.created_at-a.created_at)[0];$("sb-next").textContent=last?new Date((last.created_at+1296000)*1000).toLocaleDateString("fa-IR"):"با اجرای زمان‌بندی"}catch(e){$("sb-notice").textContent="خطا: "+e.message}}async function save(){try{const d=await req("/admin/api/substack/drafts",{method:"POST",body:JSON.stringify(payload())});current=d.draft.id;status.textContent="پیش‌نویس ذخیره شد · "+current;$("sb-mark").disabled=false;await load();return d.draft}catch(e){status.textContent="خطا در ذخیره: "+e.message;return null}}$("sb-new").onclick=clear;$("sb-refresh").onclick=load;$("sb-save").onclick=save;$("sb-preview-btn").onclick=async()=>{const d=await save();if(!d)return;const box=$("sb-preview-box");box.hidden=false;box.innerHTML=(d.cover_image?'<img src="'+safe(d.cover_image)+'" alt="" style="width:100%;max-height:300px;object-fit:cover;border-radius:10px">':"")+(d.title?"<h1>"+safe(d.title)+"</h1>":"")+(d.subtitle?"<p><strong>"+safe(d.subtitle)+"</strong></p>":"")+(d.body_html||"");box.scrollIntoView({behavior:"smooth",block:"start"})};$("sb-cover").onchange=preview;$("sb-generate").onclick=async()=>{try{const d=await req("/admin/api/substack/generate",{method:"POST",body:"{}"});edit(d.draft);await load()}catch(e){status.textContent=e.message}};document.querySelectorAll("[data-cmd]").forEach(b=>b.onclick=()=>{ed.focus();document.execCommand(b.dataset.cmd,false,null)});document.querySelectorAll("[data-block]").forEach(b=>b.onclick=()=>{ed.focus();document.execCommand("formatBlock",false,b.dataset.block)});$("sb-link").onclick=()=>{const u=prompt("لینک HTTPS را وارد کن");if(u&&u.startsWith("https://")){ed.focus();document.execCommand("createLink",false,u)}};$("sb-image").onclick=()=>{const u=prompt("لینک مستقیم تصویر از دامنه noysdc.ir را وارد کن");if(u&&u.startsWith("https://noysdc.ir/")){ed.focus();document.execCommand("insertImage",false,u)}};function inlineMarkdown(value){return safe(value).replace(/!\\[([^\\]]*)\\]\\((https:\\/\\/[^)\\s]+)\\)/g,'<img src="$2" alt="$1">').replace(/\\[([^\\]]+)\\]\\((https:\\/\\/[^)\\s]+)\\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\\*\\*([^*]+)\\*\\*/g,"<strong>$1</strong>").replace(/(^|[^*])\\*([^*]+)\\*(?!\\*)/g,"$1<em>$2</em>")}
function markdownToHtml(value){const lines=String(value||"").replace(/\\r/g,"").split("\\n"),out=[];let para=[],list="",items=[];const flushPara=()=>{if(para.length){out.push("<p>"+para.map(inlineMarkdown).join("<br>")+"</p>");para=[]}},flushList=()=>{if(list){out.push("<"+list+">"+items.map(x=>"<li>"+inlineMarkdown(x)+"</li>").join("")+"</"+list+">");list="";items=[]}};for(const line of lines){const s=line.trim();if(!s){flushPara();flushList();continue}let m;if((m=s.match(/^(#{1,6})\\s+(.+)$/))){flushPara();flushList();const level=Math.min(m[1].length,3);out.push("<h"+level+">"+inlineMarkdown(m[2])+"</h"+level+">");continue}if(/^([-*_])\\1\\1+$/.test(s)){flushPara();flushList();out.push("<hr>");continue}if((m=s.match(/^>\\s?(.*)$/))){flushPara();flushList();out.push("<blockquote><p>"+inlineMarkdown(m[1])+"</p></blockquote>");continue}if((m=s.match(/^[-*+]\\s+(.+)$/))||(m=s.match(/^\\d+[.)]\\s+(.+)$/))){flushPara();const kind=/^\\d/.test(s)?"ol":"ul";if(list&&list!==kind)flushList();list=kind;items.push(m[1]);continue}flushList();para.push(s)}flushPara();flushList();return out.join("")}
$("sb-copy").onclick=async()=>{
 const title=$("sb-title").value.trim(),subtitle=$("sb-subtitle").value.trim(),cover=$("sb-cover").value.trim(),sourceUrl=$("sb-source").value.trim(),body=ed.cloneNode(true);
 const SOURCE_LABEL="خواندن نسخه کامل مقاله در وب‌سایت نویز",LEGACY_LABEL="ادامه مطلب در وب‌سایت نویز";
 // URL helpers: compare links by origin+path (ignoring trailing slash, #hash and utm_*), never by exact string.
 const urlKey=v=>{try{const u=new URL(String(v||"").trim(),location.href);u.hash="";Array.from(u.searchParams.keys()).filter(k=>/^utm_/i.test(k)).forEach(k=>u.searchParams.delete(k));return u.origin.toLowerCase()+u.pathname.replace(/\\/+$/,"")+u.search}catch(_){return""}};
 const srcKey=sourceUrl?urlKey(sourceUrl):"";
 const srcOk=(()=>{try{const u=new URL(sourceUrl);return u.protocol==="https:"&&(u.hostname==="noysdc.ir"||u.hostname.endsWith(".noysdc.ir"))}catch(_){return false}})();
 const host=v=>{try{return new URL(/^www\\./i.test(v)?"https://"+v:v).hostname.replace(/^www\\./,"")}catch(_){return"لینک"}};
 const looksUrl=t=>/^(?:https?:\\/\\/|www\\.)\\S+$/i.test(t)||/^[\\w.-]+\\.[a-z]{2,}\\/\\S*$/i.test(t);
 // 1) Top-level runs of text and inline tags (<b>/<a>/<span>...) become ONE paragraph instead of one <p> per text node with orphan inline tags.
 const BLOCK=/^(DIV|P|H[1-6]|UL|OL|BLOCKQUOTE|HR|PRE|TABLE|FIGURE)$/;
 (()=>{let run=[];const flush=()=>{if(run.length&&run.some(n=>n.nodeType===1||(n.nodeType===3&&n.nodeValue.trim()))){const p=document.createElement("p");run[0].before(p);run.forEach(n=>p.appendChild(n))}run=[]};Array.from(body.childNodes).forEach(n=>{if(n.nodeType===1&&BLOCK.test(n.tagName))flush();else run.push(n)});flush()})();
 const textBlocks=value=>{const fragment=document.createDocumentFragment();String(value||"").replace(/\\r\\n?/g,"\\n").split(/\\n{2,}/).forEach(part=>{if(!part.trim())return;const p=document.createElement("p");part.split("\\n").forEach((line,i)=>{if(i)p.appendChild(document.createElement("br"));p.appendChild(document.createTextNode(line))});fragment.appendChild(p)});return fragment};
 Array.from(body.childNodes).forEach(node=>{if(node.nodeType===3&&/\\n/.test(node.nodeValue||""))node.replaceWith(textBlocks(node.nodeValue))});
 Array.from(body.querySelectorAll("div")).reverse().forEach(div=>{const hasBlock=Array.from(div.children).some(child=>/^(DIV|P|H1|H2|H3|UL|OL|BLOCKQUOTE|HR)$/.test(child.tagName));if(hasBlock){const fragment=document.createDocumentFragment();while(div.firstChild)fragment.appendChild(div.firstChild);div.replaceWith(fragment)}else{const p=document.createElement("p");while(div.firstChild)p.appendChild(div.firstChild);div.replaceWith(p)}});
 body.querySelectorAll("p,li,h1,h2,h3,blockquote").forEach(block=>{Array.from(block.childNodes).forEach(node=>{if(node.nodeType===3&&/\\n/.test(node.nodeValue||"")){const fragment=document.createDocumentFragment();String(node.nodeValue).replace(/\\r\\n?/g,"\\n").split("\\n").forEach((line,i)=>{if(i)fragment.appendChild(document.createElement("br"));fragment.appendChild(document.createTextNode(line))});node.replaceWith(fragment)}})});
 // 2) Markdown typed or pasted as plain text (# Heading, ## Heading, [text](URL), **bold**, lists, quotes) becomes real HTML blocks.
 const plainBlock=el=>el.tagName==="P"&&Array.from(el.childNodes).every(n=>n.nodeType===3||n.nodeName==="BR");
 const mdLines=el=>{const out=[""];el.childNodes.forEach(n=>{if(n.nodeName==="BR")out.push("");else out[out.length-1]+=n.nodeValue});return out.map(x=>x.replace(/\\u00a0/g," ").trim()).filter(Boolean)};
 const listLine=s=>/^(?:[-*+]|\\d+[.)])\\s+/.test(s);
 const MD_HINT=/(?:^|\\n)(?:#{1,6}\\s|>|[-*+]\\s|\\d+[.)]\\s|([-*_])\\1\\1+(?:\\n|$))|\\]\\(https:\\/\\/|\\*\\*[^*]/;
 (()=>{let run=[];const flush=()=>{if(run.length){const lines=run.flatMap(el=>mdLines(el)),md=lines.reduce((acc,l,i)=>acc+(i?(listLine(l)&&listLine(lines[i-1])?"\\n":"\\n\\n"):"")+l,"");if(md&&MD_HINT.test(md)){const box=document.createElement("div");box.innerHTML=markdownToHtml(md);run[0].before(...Array.from(box.childNodes));run.forEach(n=>n.remove())}}run=[]};Array.from(body.children).forEach(b=>{if(plainBlock(b))run.push(b);else flush()});flush()})();
 // Substack collapses consecutive BR elements inside a single paragraph.
 // Split paragraph-level BR boundaries into real paragraph nodes before copying.
 Array.from(body.children).forEach(block=>{
  if(block.tagName!=="P")return;
  const breaks=Array.from(block.querySelectorAll("br"));
  if(!breaks.length)return;
  const replacement=document.createDocumentFragment();
  let previous=null;
  const appendPart=endNode=>{
   const range=document.createRange();
   if(previous)range.setStartAfter(previous);else range.setStart(block,0);
   if(endNode)range.setEndBefore(endNode);else range.setEnd(block,block.childNodes.length);
   const part=range.cloneContents(),p=document.createElement("p");
   p.appendChild(part);
   if(p.textContent.trim()||p.querySelector("img,a, strong,em,b,i"))replacement.appendChild(p);
  };
  breaks.forEach(br=>{appendPart(br);previous=br});
  appendPart(null);
  block.replaceWith(replacement);
 });
 // 3) Markdown links/bold left inside mixed (rich + literal) text nodes.
 (()=>{const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))if(/\\]\\(https:\\/\\/|\\*\\*[^*]/.test(n.nodeValue)&&!n.parentElement.closest("a"))list.push(n);list.forEach(t=>{const box=document.createElement("span");box.innerHTML=inlineMarkdown(t.nodeValue);t.replaceWith(...Array.from(box.childNodes))})})();
 // 4) No raw URLs: links whose visible text is a URL get a readable label; bare URLs in text become labelled links.
 body.querySelectorAll("a").forEach(a=>{const t=a.textContent.trim(),href=a.getAttribute("href")||"",isSrc=srcKey&&urlKey(href)===srcKey;if(isSrc&&(!t||looksUrl(t)||t===LEGACY_LABEL))a.textContent=SOURCE_LABEL;else if(!t||looksUrl(t))a.textContent=host(href)});
 (()=>{const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),list=[];let n;while((n=w.nextNode()))if(!n.parentElement.closest("a")&&/(?:https?:\\/\\/|www\\.)/i.test(n.nodeValue))list.push(n);
  list.forEach(t=>{const s=t.nodeValue,frag=document.createDocumentFragment();let last=0;
   for(const m of s.matchAll(/(?:https?:\\/\\/|www\\.)[A-Za-z0-9\\-._~:\\/?#\\[\\]@!$&'()*+,;=%]+/gi)){
    const raw=m[0].replace(/[.,;:!?)\\]'"]+$/,"");if(!raw)continue;
    const href=/^www\\./i.test(raw)?"https://"+raw:raw,a=document.createElement("a");
    a.setAttribute("href",href);a.textContent=srcKey&&urlKey(href)===srcKey?SOURCE_LABEL:host(href);
    frag.appendChild(document.createTextNode(s.slice(last,m.index)));frag.appendChild(a);last=m.index+raw.length;
   }
   frag.appendChild(document.createTextNode(s.slice(last)));t.replaceWith(frag);
  })})();
 // 5) The article link lives in ONE closing paragraph: drop standalone source-link paragraphs (legacy label, raw URL, markdown link) and add the canonical one.
 if(srcKey)Array.from(body.children).forEach(b=>{const as=Array.from(b.querySelectorAll("a")).filter(a=>urlKey(a.getAttribute("href"))===srcKey);if(as.length&&b.textContent.replace(/\\s+/g,"")===as.map(a=>a.textContent).join("").replace(/\\s+/g,""))b.remove()});
 Array.from(body.children).forEach(b=>{if(/^(P|H[1-3])$/.test(b.tagName)&&!b.textContent.replace(/[\\s\\u200b\\ufeff\\u00a0]/g,"")&&!b.querySelector("img,hr"))b.remove()});
 if(srcOk){const p=document.createElement("p"),a=document.createElement("a");a.setAttribute("href",sourceUrl);a.setAttribute("target","_blank");a.setAttribute("rel","noopener noreferrer");a.textContent=SOURCE_LABEL;p.appendChild(a);body.appendChild(p)}
 const bodyHtml=Array.from(body.childNodes).map(n=>n.nodeType===3?(n.textContent.trim()?"<p>"+safe(n.textContent)+"</p>":""):(n.outerHTML||"")).join("");
 const html='<html><head><meta charset="utf-8"></head><body><!--StartFragment--><p><strong><b>'+safe(title)+'</b></strong></p>'+(subtitle?'<p><strong>'+safe(subtitle)+'</strong></p>':"")+(cover?'<p><img src="'+safe(cover)+'" alt="'+safe(title)+'"></p>':"")+bodyHtml+'<!--EndFragment--></body></html>';
 // Plain text is built from the DOM (a detached node's innerText is just textContent, which glued paragraphs together); links keep their label only.
 const flat=n=>n.nodeType===3?n.nodeValue:n.nodeName==="BR"?"\\n":/^(IMG|HR)$/.test(n.nodeName)?"":Array.from(n.childNodes).map(flat).join("");
 const tidy=s=>s.replace(/[ \\t\\u00a0]+/g," ").split("\\n").map(x=>x.trim()).filter(Boolean).join("\\n");
 const blockText=b=>/^(UL|OL)$/.test(b.tagName||"")?Array.from(b.children).map((li,i)=>{const t=tidy(flat(li));return t?(b.tagName==="OL"?(i+1)+". ":"- ")+t:""}).filter(Boolean).join("\\n"):tidy(flat(b));
 const plain=[title,subtitle,...Array.from(body.childNodes).map(n=>n.nodeType===3?tidy(n.nodeValue):blockText(n))].filter(Boolean).join("\\n\\n").replace(/(?:https?:\\/\\/|www\\.)\\S+/gi,"").split(sourceUrl).join("").trim();
 try{if(navigator.clipboard&&navigator.clipboard.write&&typeof ClipboardItem!=="undefined"){await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([html],{type:"text/html;charset=utf-8"}),"text/plain":new Blob([plain],{type:"text/plain;charset=utf-8"})})])}else{const temp=document.createElement("div");temp.contentEditable="true";temp.style.position="fixed";temp.style.left="-9999px";temp.innerHTML=html;document.body.appendChild(temp);const range=document.createRange();range.selectNodeContents(temp);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);const copied=document.execCommand("copy");selection.removeAllRanges();temp.remove();if(!copied)throw Error("clipboard unavailable")}status.textContent="نسخه آماده با پاراگراف‌بندی، قالب‌بندی و لینک درون‌متنی کپی شد."}catch(e){status.textContent="کپی قالب‌بندی‌شده انجام نشد؛ مجوز Clipboard مرورگر را بررسی کن."}
};$("sb-mark").onclick=async()=>{try{await req("/admin/api/substack/mark-published",{method:"POST",body:JSON.stringify({id:current,published_url:$("sb-published-url").value})});status.textContent="انتشار ثبت شد";await load()}catch(e){status.textContent=e.message}};$("sb-feed").onclick=async()=>{const box=$("sb-feed-list");box.textContent="در حال دریافت RSS…";try{const d=await req("/admin/api/substack/published");box.innerHTML=(d.items||[]).map(x=>"<p><a target=_blank rel=noopener href='"+safe(x.url)+"'>"+safe(x.title)+"</a> · "+safe(x.published_at||"")+"</p>").join("")||"مطلبی پیدا نشد"}catch(e){box.textContent=e.message}};ed.addEventListener("paste",e=>{const t=e.clipboardData&&e.clipboardData.getData("text/plain");if(t&&!e.clipboardData.getData("text/html")){e.preventDefault();document.execCommand("insertText",false,t)}});$("sb-source-kind").addEventListener("change",()=>{selectedSource=null;$("sb-source-create").disabled=true;renderSourceItems();$("sb-source-status").textContent="یک محتوا را انتخاب کن."});
$("sb-source-search").addEventListener("input",renderSourceItems);
$("sb-source-create").onclick=async()=>{
 if(!selectedSource)return;
 const kind=$("sb-source-kind").value==="articles"?"article":$("sb-source-kind").value==="podcasts"?"podcast":"series";
 const button=$("sb-source-create");button.disabled=true;$("sb-source-status").textContent="در حال ساخت پیش‌نویس…";
 try{const result=await req("/admin/api/substack/create-from-source",{method:"POST",body:JSON.stringify({kind,url:selectedSource.url})});
  edit(result.draft);await load();$("sb-source-status").textContent=result.existing?"این محتوا قبلاً پیش‌نویس داشته؛ همان پیش‌نویس باز شد.":"پیش‌نویس ساخته شد و در ویرایشگر باز شد.";
 }catch(e){$("sb-source-status").textContent="ساخت پیش‌نویس انجام نشد: "+e.message;button.disabled=false}
};
load();loadSourceIndex()})();</script>`;
 const main='<main class="main"><header class="top"><div><div class="eyebrow">NOYS / SUBSTACK</div><h1>نشریه Substack</h1><div class="muted">ساخت، ویرایش و مدیریت پیش‌نویس‌های نشریه NOYS</div></div><div><a class="btn" href="/admin/">بازگشت به پنل</a> <a class="btn" href="'+SUBSTACK_HOME+'" target="_blank" rel="noopener">نمایش نشریه</a></div></header>'+content+'</main>';
 const nav='<aside class="side"><a class="brand" href="/admin/">NOYS</a><nav class="nav"><a href="/admin/">نمای کلی</a><a href="/admin/content/">محتوا</a><a href="/admin/podcast/">پادکست</a><a href="/admin/publishing/">انتشار تلگرام</a><a href="/admin/queue/">صف انتشار</a><a href="/admin/substack/">Substack</a><a href="/admin/health/">سلامت سرویس‌ها</a></nav></aside>';
 const css='@font-face{font-family:Vazirmatn;src:url(https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2)}*{box-sizing:border-box}body{margin:0;background:#090b12;color:#f5f6fa;font:14px/1.9 Vazirmatn,sans-serif}.shell{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:100vh}.side{padding:24px 16px;background:#14171d;border-left:1px solid #303640}.brand{display:block;font-size:22px;font-weight:bold;margin-bottom:25px}.nav{display:grid;gap:6px}.nav a,.btn{display:inline-flex;align-items:center;border:1px solid #343a44;background:#1b2029;color:#f5f6fa;border-radius:9px;padding:8px 12px;text-decoration:none;font:inherit;cursor:pointer}.nav a{justify-content:flex-start}.main{padding:26px;max-width:1500px;width:100%;margin:auto}.top,.section-head,.toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.top{margin-bottom:20px}.top h1{margin:3px 0;font-size:25px}.muted{color:#a8adbb;font-size:12px}.notice{padding:12px 16px;border:1px solid #3b414b;background:#181d25;border-radius:12px;margin-bottom:16px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.card{background:#171b23;border:1px solid #303640;border-radius:14px;padding:16px;min-width:0}.metric{font-size:24px;font-weight:bold}.section{margin-top:16px}.toolbar{justify-content:flex-start;margin:10px 0}.primary{background:#e5d900;color:#111;border-color:#e5d900}.sb-source-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:360px;overflow:auto;margin:12px 0}.sb-source-item{display:block;width:100%;text-align:right;padding:11px;border:1px solid #303640;border-radius:10px;background:#111722;color:#f5f6fa;font:inherit;cursor:pointer;line-height:1.8}.sb-source-item.active{border-color:#e5d900;background:#282714}.sb-source-item strong{display:block;font-size:12px}.sb-source-item small{display:block;color:#a8adbb;font-size:10px;margin-top:4px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;font-size:12px}td,th{text-align:right;padding:10px;border-bottom:1px solid #303640;vertical-align:top}input{box-sizing:border-box;background:#10141c;color:#f5f6fa;border:1px solid #3a414c;border-radius:8px;font:inherit}#sb-editor img{max-width:100%;height:auto;border-radius:8px}#sb-editor a{color:#b8c8ff;text-decoration:underline}#sb-editor:empty:before{content:attr(data-placeholder);color:#77808c}@media(max-width:900px){.shell{grid-template-columns:1fr}.side{padding:10px 14px;border-left:0;border-bottom:1px solid #303640}.brand{display:none}.nav{display:flex;overflow:auto}.nav a{white-space:nowrap;font-size:12px}.main{padding:15px}.grid{grid-template-columns:1fr 1fr}}@media(max-width:560px){.side{position:sticky;top:0;z-index:50;padding:8px 10px;background:rgba(9,11,18,.96)}.brand{display:none}.nav{display:flex;flex-wrap:nowrap;gap:6px;max-width:100%;overflow-x:auto;overflow-y:hidden;padding-bottom:5px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}.nav a{flex:0 0 auto;white-space:nowrap;min-height:42px;padding:7px 10px;font-size:11px}.grid{grid-template-columns:1fr}.sb-source-list{grid-template-columns:1fr;max-height:300px}.top{align-items:flex-start;flex-direction:column;gap:10px}.main{padding:12px}.toolbar{align-items:stretch}.toolbar>*{min-width:0;max-width:100%}.toolbar .btn{width:100%;justify-content:center;min-height:44px}.card{padding:12px}.section-head{align-items:flex-start;flex-wrap:wrap}input,select,textarea,.btn{min-height:44px}#sb-editor{min-height:260px;overflow-wrap:anywhere}.table-wrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}}';
 return new Response('<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Substack | NOYS</title><style>'+css+'</style><style>'+PERSIAN_DATE_PICKER_STYLE+'</style></head><body><div class="shell">'+nav+main+'</div>'+script+PERSIAN_DATE_PICKER_SCRIPT+'</body></html>',{status:200,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"same-origin","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src https://noysdc.ir data:; font-src https://noysdc.ir; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}});
}
