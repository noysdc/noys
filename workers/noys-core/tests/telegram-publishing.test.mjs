import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const source=readFileSync(new URL("../worker.js",import.meta.url),"utf8");
assert.ok(source.includes("async scheduled(controller, env, ctx)"));
const moduleSource=source.replace("export default {","const worker = {")+"\nglobalThis.__noysTestWorker=worker;\n";
await import("data:text/javascript;base64,"+Buffer.from(moduleSource).toString("base64"));
const worker=globalThis.__noysTestWorker;
function makeDb(){
 const rows=new Map(),key=(d,e)=>String(d)+"\u001f"+String(e);
 return{rows,prepare(sql){let v=[];return{bind(...a){v=a;return this},async first(){
  if(sql.includes("COUNT(*) AS total FROM telegram_publications"))return{total:[...rows.keys()].filter(k=>k.startsWith(String(v[0])+"\u001f")).length};
  if(sql.includes("SELECT status,attempts,updated_at FROM telegram_publications"))return rows.get(key(v[0],v[1]))||null;
  return null;
 },async run(){
  if(sql.startsWith("INSERT OR IGNORE INTO telegram_publications")){const[d,t,e,u,title,created,updated]=v,status=sql.includes("'baseline'")?"baseline":"pending",k=key(d,e);if(!rows.has(k))rows.set(k,{destination_id:d,destination_type:t,entry_key:e,entry_url:u,entry_title:title,status,attempts:0,created_at:created,updated_at:updated})}
  else if(sql.includes("SET status='sending'")){const r=rows.get(key(v[1],v[2]));if(r){r.status="sending";r.attempts++;r.updated_at=v[0]}}
  else if(sql.includes("SET status='sent'")){const r=rows.get(key(v[2],v[3]));if(r){r.status="sent";r.sent_at=v[0];r.updated_at=v[1]}}
  else if(sql.includes("SET status='failed'")){const r=rows.get(key(v[2],v[3]));if(r){r.status="failed";r.last_error=v[0];r.updated_at=v[1]}}
  return{meta:{changes:1}};
 }}};
}
function entry(id,title,cat,summary,img=""){const c=img?"<img src=\""+img+"\" />":"<p>body</p>";return"<entry><id>"+id+"</id><title>"+title+"</title><link rel=\"alternate\" href=\""+id+"\"/><category term=\""+cat+"\"/><summary>"+summary+"</summary><content>"+c.replace(/</g,"&lt;").replace(/>/g,"&gt;")+"</content></entry>"}
function feed(es){return"<feed>"+es.join("")+"</feed>"}
async function run(env){let p;await worker.scheduled({},env,{waitUntil(x){p=x}});if(p)await p}
test("baseline, channel/group publishing and deduplication",async()=>{
 const db=makeDb();let xml=feed([entry("https://noysdc.ir/old/","قدیمی","magazine","خلاصه"),entry("https://noysdc.ir/old-pod/","قدیمی پادکست","podcast","خلاصه")]),calls=[];
 globalThis.fetch=async(url,opt={})=>{if(String(url)==="https://noysdc.ir/feed.xml")return new Response(xml,{status:200});const method=String(url).split("/").pop();calls.push({method,payload:JSON.parse(opt.body||"{}")});return new Response(JSON.stringify({ok:true,result:{message_id:calls.length}}),{status:200,headers:{"content-type":"application/json"}})};
 const env={DB:db,TELEGRAM_BOT_TOKEN:"test",TELEGRAM_AUTO_PUBLISH:"true",TELEGRAM_CHANNEL_ID:"@noys-test",TELEGRAM_GROUP_ID:"-1001234567890"};
 await run(env);assert.equal(calls.length,0);assert.equal(db.rows.size,4);assert.ok([...db.rows.values()].every(r=>r.status==="baseline"));
 xml=feed([entry("https://noysdc.ir/new-ep/","اپیزود تازه","podcast","خلاصه تازه","https://noysdc.ir/cover.webp"),entry("https://noysdc.ir/old/","قدیمی","magazine","خلاصه"),entry("https://noysdc.ir/old-pod/","قدیمی پادکست","podcast","خلاصه")]);
 await run(env);assert.equal(calls.length,2);assert.ok(calls.every(c=>c.method==="sendPhoto"));assert.deepEqual(calls.map(c=>c.payload.chat_id).sort(),["-1001234567890","@noys-test"].sort());assert.ok(calls.every(c=>c.payload.caption.includes("https://noysdc.ir/new-ep/")));assert.ok(calls.every(c=>!("audio"in c.payload)&&!("document"in c.payload)));
 await run(env);assert.equal(calls.length,2);assert.equal([...db.rows.values()].filter(r=>r.status==="sent").length,2);
});
test("publishing remains disabled unless explicitly enabled",async()=>{
 let fetched=false;globalThis.fetch=async()=>{fetched=true;throw Error("unexpected fetch")};
 await run({DB:makeDb(),TELEGRAM_BOT_TOKEN:"test",TELEGRAM_CHANNEL_ID:"@noys",TELEGRAM_AUTO_PUBLISH:"false"});assert.equal(fetched,false);
});
