const API = "https://api.github.com";
const xmlEscape = value => String(value ?? "").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const decodeXml = value => String(value ?? "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")
  .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"')
  .replace(/&apos;/g,"'").replace(/&#39;/g,"'").replace(/&amp;/g,"&")
  .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
const apiHeaders = env => ({
  "Accept":"application/vnd.github+json",
  "X-GitHub-Api-Version":"2022-11-28",
  "User-Agent":"NOYS-Podcast-Worker",
  ...(env.GITHUB_TOKEN ? {Authorization:`Bearer ${env.GITHUB_TOKEN}`} : {})
});
function filenameKey(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replace(/\.[^.]+$/,"")
    .replace(/[^a-z0-9\u0600-\u06ff]+/g,"-").replace(/^-|-$/g,"");
}
function enclosureUrl(item) {
  const match=item.match(/<enclosure\\b[^>]*\\burl=["']([^"']+)["']/i);
  return match ? decodeXml(match[1]) : "";
}
function enclosureFilename(item) {
  const value=enclosureUrl(item);
  if(!value) return "";
  try {
    const url=new URL(value);
    return decodeURIComponent(url.pathname.split("/").pop() || "");
  } catch { return ""; }
}
function episodeIdentifier(item) {
  const value=enclosureUrl(item);
  if(value) {
    try {
      const parts=new URL(value).pathname.split("/").filter(Boolean).map(part=>decodeURIComponent(part));
      const episodeIndex=parts.findIndex(part=>part.toLowerCase()==="episode");
      if(episodeIndex>=0 && parts[episodeIndex+1]) return filenameKey(parts[episodeIndex+1]);
    } catch {}
  }
  const guid=item.match(/<guid\\b[^>]*>([\\s\\S]*?)<\\/guid>/i);
  if(guid) {
    const guidValue=decodeXml(guid[1]).trim();
    if(guidValue) return filenameKey(guidValue.split("/").filter(Boolean).pop());
  }
  return filenameKey(enclosureFilename(item));
}
function episodeKeys(item) {
  return [...new Set([filenameKey(enclosureFilename(item)), episodeIdentifier(item)].filter(Boolean))];
}
function itemDescription(item) {
  const match=item.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
  return match ? decodeXml(match[1]) : "";
}
function parseTimestamp(value) {
  const parts=String(value).trim().split(":").map(Number);
  if(parts.some(n=>!Number.isInteger(n)||n<0)) return null;
  if(parts.length===2) return parts[0]*60+parts[1];
  if(parts.length===3) return parts[0]*3600+parts[1]*60+parts[2];
  return null;
}
export function parseDescriptionChapters(description) {
  const text=decodeXml(description).replace(/<br\s*\/?>/gi,"\n").replace(/<\/(?:p|div|li)>/gi,"\n")
    .replace(/<[^>]+>/g," ").replace(/\r/g,"\n");
  const found=[];
  for(const raw of text.split("\n")) {
    const line=raw.replace(/&nbsp;/g," ").trim().replace(/^[\s•*\-–—]+/,"");
    const match=line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[-–—|:.)]+\s*)?(.+?)\s*$/);
    if(!match) continue;
    const startTime=parseTimestamp(match[1]), title=match[2].trim();
    if(startTime===null || !title) continue;
    found.push({startTime,title});
  }
  const unique=[];
  for(const chapter of found) {
    if(unique.length && chapter.startTime<=unique[unique.length-1].startTime) continue;
    unique.push(chapter);
  }
  return unique.length && unique[0].startTime===0 ? unique : [];
}
export function parseMarkdownChapters(markdown) {
  const chapters=[];
  const lines=String(markdown || "").replace(/^---\s*[\s\S]*?\n---\s*/,"").split(/\r?\n/);
  for(const raw of lines) {
    const line=raw.trim().replace(/^[-*+]\s+/,"").replace(/^\d+[.)]\s+/,"");
    if(!line || /^#{1,6}\s/.test(line) || /^<!--/.test(line)) continue;
    const match=line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*(?:[|–—:-]\s*)?(.+?)\s*$/);
    if(!match) continue;
    const startTime=parseTimestamp(match[1]), title=match[2].trim();
    if(startTime===null || !title) continue;
    if(chapters.length && startTime<=chapters[chapters.length-1].startTime) continue;
    chapters.push({startTime,title});
  }
  if(!chapters.length || chapters[0].startTime!==0) return null;
  return {version:"1.2.0",chapters};
}
export function normalizeChapterDocument(value) {
  const source=Array.isArray(value?.chapters) ? value.chapters :
    Array.isArray(value?.items) ? value.items : Array.isArray(value?.chapters?.items) ? value.chapters.items : [];
  const chapters=[];
  for(const ch of source) {
    const raw=ch.startTime ?? ch.start_seconds ?? ch.time ?? ch.start;
    const startTime=typeof raw==="number" ? raw : parseTimestamp(raw);
    const title=String(ch.title || "").trim();
    if(!Number.isFinite(startTime) || startTime<0 || !title) continue;
    if(chapters.length && startTime<=chapters[chapters.length-1].startTime) continue;
    chapters.push({startTime,title,...(ch.img?{img:ch.img}:{}),...(ch.url?{url:ch.url}:{}),...(ch.toc!==undefined?{toc:ch.toc}:{})});
  }
  if(!chapters.length || chapters[0].startTime!==0) return null;
  return {version:"1.2.0",chapters};
}
export function markdownToPlainText(markdown) {
  return String(markdown || "").replace(/^---\s*[\s\S]*?\n---\s*/,"")
    .replace(/^\s*#{1,6}\s+/gm,"").replace(/^\s*>\s?/gm,"")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g,"$1").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1")
    .replace(/\*\*([^*]+)\*\*/g,"$1").replace(/__([^_]+)__/g,"$1")
    .replace(/\*([^*]+)\*/g,"$1").replace(/_([^_]+)_/g,"$1")
    .replace(/`{1,3}([^\`]+)`{1,3}/g,"$1").replace(/^\s*[-*+]\s+/gm,"• ")
    .replace(/^\s*\d+\.\s+/gm,"").replace(/\n{3,}/g,"\n\n").trim()+"\n";
}
async function githubJson(url,env) {
  const response=await fetch(url,{headers:apiHeaders(env)});
  if(response.status===404) return null;
  if(!response.ok) throw new Error(`GitHub API ${response.status} while reading podcast companion files.`);
  return response.json();
}
function decodeBase64(value) {
  const binary=atob(String(value||"").replace(/\s/g,""));
  return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
}
async function readDirectory(env,kind,extension=".md") {
  const path=`podcasts/noys/${kind}`;
  const url=`${API}/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}?ref=${encodeURIComponent(env.GITHUB_BRANCH||"master")}`;
  const items=await githubJson(url,env);
  if(!Array.isArray(items)) return [];
  return Promise.all(items.filter(x=>x.type==="file" && x.name.toLowerCase().endsWith(extension) && !x.name.startsWith("_") && x.name.toLowerCase()!=="readme.md")
    .map(async x=>{
      const file=await githubJson(x.url,env);
      return {name:x.name,key:filenameKey(x.name),content:decodeBase64(file?.content||"")};
    }));
}
export async function loadRabtCompanions(env) {
  const [transcripts,chapters,subtitles]=await Promise.all([
    readDirectory(env,"transcripts"),
    readDirectory(env,"chapters"),
    readDirectory(env,"subtitles",".srt")
  ]);
  return {transcripts,chapters,subtitles};
}
export function transformRabtFeed(xml,companions,origin) {
  const base=origin.replace(/\/$/,"");
  let output=String(xml);
  const items=output.match(/<item\b[\s\S]*?<\/item>/gi)||[];
  for(const item of items) {
    const keys=episodeKeys(item);
    if(!keys.length) continue;
    const key=episodeIdentifier(item);
    const transcript=companions.transcripts.find(x=>keys.includes(x.key));
    const chapterFile=companions.chapters.find(x=>keys.includes(x.key));
    const subtitle=companions.subtitles.find(x=>keys.includes(x.key));
    const descriptionChapters=parseDescriptionChapters(itemDescription(item));
    let chapterDoc=descriptionChapters.length ? {version:"1.2.0",chapters:descriptionChapters} : null;
    if(!chapterDoc && chapterFile) {
      chapterDoc=parseMarkdownChapters(chapterFile.content);
    }
    const episodeId=key;
    let additions="";
    if(transcript && !/<podcast:transcript\b/i.test(item)) {
      additions+=`<podcast:transcript url="${xmlEscape(base+"/noys/transcripts/"+encodeURIComponent(episodeId)+".txt")}" type="text/plain" language="fa"/>`;
    }
    if(chapterDoc && !/<podcast:chapters\b/i.test(item)) {
      additions+=`<podcast:chapters url="${xmlEscape(base+"/noys/rabt-chapters/"+encodeURIComponent(episodeId)+".json")}" type="application/json+chapters"/>`;
    }
    if(subtitle && !/<podcast:transcript\b[^>]*rel=["']captions["']/i.test(item)) {
      additions+=`<podcast:transcript url="${xmlEscape(base+"/noys/subtitles/"+encodeURIComponent(episodeId)+".srt")}" type="application/srt" language="fa" rel="captions"/>`;
    }
    if(additions) output=output.replace(item,item.replace(/<\/item>\s*$/i,`${additions}</item>`));
  }
  if(!/xmlns:podcast=/.test(output)) output=output.replace(/<rss\b/i, '<rss xmlns:podcast="https://podcastindex.org/namespace/1.0"');
  const selfUrl=base+"/noys/rabt-feed.xml";
  if(/<atom:link\b[^>]*rel=["']self["'][^>]*>/i.test(output)) {
    output=output.replace(/<atom:link\b([^>]*rel=["']self["'][^>]*)>/i,(_,attrs)=>`<atom:link${attrs.replace(/href=["'][^"']*["']/i,`href="${selfUrl}"`)}>`);
  } else {
    output=output.replace(/<channel\b[^>]*>/i,match=>match+`<atom:link href="${selfUrl}" rel="self" type="application/rss+xml"/>`);
    if(!/xmlns:atom=/.test(output)) output=output.replace(/<rss\b/i,'<rss xmlns:atom="http://www.w3.org/2005/Atom"');
  }
  return output;
}
export async function handleRabtFeed(request,env,route,origin) {
  if(!["GET","HEAD"].includes(request.method)) return new Response("Method Not Allowed",{status:405,headers:{Allow:"GET, HEAD"}});
  if(!env.RABT_RSS_URL) return new Response("Rabt RSS source is not configured.",{status:503});
  const [upstream,companions]=await Promise.all([
    fetch(env.RABT_RSS_URL,{headers:{Accept:"application/rss+xml, application/xml, text/xml"}}),
    loadRabtCompanions(env)
  ]);
  if(!upstream.ok) throw new Error(`Rabt RSS returned HTTP ${upstream.status}`);
  const xml=await upstream.text();
  if(!/<rss\b/i.test(xml) || !/<channel\b/i.test(xml)) throw new Error("Rabt did not return a valid RSS document.");
  const body=transformRabtFeed(xml,companions,origin);
  return new Response(request.method==="HEAD"?null:body,{headers:{
    "content-type":"application/rss+xml; charset=utf-8",
    "cache-control":"public, max-age=300",
    "access-control-allow-origin":"*"
  }});
}
export async function handleRabtCompanion(request,env,route) {
  if(request.method!=="GET" && request.method!=="HEAD") return new Response("Method Not Allowed",{status:405,headers:{Allow:"GET, HEAD"}});
  const {transcripts,chapters,subtitles}=await loadRabtCompanions(env);
  const key=filenameKey(route.episodeId);
  if(route.type==="transcript") {
    const file=transcripts.find(x=>x.key===key);
    if(!file) return new Response("Transcript not found",{status:404});
    const body=markdownToPlainText(file.content);
    return new Response(request.method==="HEAD"?null:body,{headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=300","access-control-allow-origin":"*"}});
  }
  if(route.type==="subtitle") {
    const file=subtitles.find(x=>x.key===key);
    if(!file) return new Response("Subtitle not found",{status:404});
    return new Response(request.method==="HEAD"?null:file.content,{headers:{"content-type":"application/x-subrip; charset=utf-8","cache-control":"public, max-age=300","access-control-allow-origin":"*","x-content-type-options":"nosniff"}});
  }
  let document=null;
  const response=await fetch(env.RABT_RSS_URL,{headers:{Accept:"application/rss+xml, application/xml, text/xml"}});
  if(!response.ok) return new Response("Rabt RSS unavailable",{status:502});
  const xml=await response.text();
  const items=xml.match(/<item\b[\s\S]*?<\/item>/gi)||[];
  const item=items.find(x=>episodeKeys(x).includes(key));
  if(item) {
    const parsed=parseDescriptionChapters(itemDescription(item));
    if(parsed.length) document={version:"1.2.0",chapters:parsed};
  }
  if(!document) {
    const file=chapters.find(x=>x.key===key);
    if(file) document=parseMarkdownChapters(file.content);
  }
  if(!document) return new Response("Chapters not found",{status:404});
  return new Response(request.method==="HEAD"?null:JSON.stringify(document),{headers:{"content-type":"application/json+chapters; charset=utf-8","cache-control":"public, max-age=300","access-control-allow-origin":"*"}});
}
