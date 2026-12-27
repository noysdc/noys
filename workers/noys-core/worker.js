import { createSubstackAutoDraft, handleSubstackApi, substackDashboard } from "./substack.js";
import { handleSocialApi, socialDashboard } from "./social.js";
import { discoverNewDistributionContent, handleDistributionApi, distributionDashboard } from "./distribution.js";
import { publicationCalendarDashboard as buildPublicationCalendarDashboard } from "./calendar.js";
import { PERSIAN_DATE_PICKER_SCRIPT, PERSIAN_DATE_PICKER_STYLE } from "./persian-date-picker.js";
import { handleBackupPoll, handleBackupStart, backupDashboard } from "./backup.js";
async function handleSeriesApi(request, env, path) {
  const manager = await import("./series-manager.js");
  return manager.handleSeriesApi(request, env, path);
}
async function seriesDashboard(sectionPage) {
  const manager = await import("./series-manager.js");
  return manager.seriesDashboard(sectionPage);
}
async function handleEditorialBoxesApi(request, env, path) {
  const manager = await import("./editorial-boxes.js");
  return manager.handleEditorialBoxesApi(request, env, path);
}
async function editorialBoxesDashboard(sectionPage) {
  const manager = await import("./editorial-boxes.js");
  return manager.editorialBoxesDashboard(sectionPage);
}
async function publicEditorialBoxes(request, env) {
  const manager = await import("./editorial-boxes.js");
  return manager.publicEditorialBoxes(request, env);
}
const SESSION_TTL = 12 * 60 * 60;
const LOGIN_WINDOW = 15 * 60;
const IP_LIMIT = 5;
const GLOBAL_LIMIT = 30;
const COOKIE_NAME = "noys_admin";
const LEGACY_COOKIE_NAME = "__Host-noys_admin";
const ORIGIN = "https://noysdc.ir";
function normalizeTelegramDestinationId(value) {
  return String(value ?? "").trim();
}
const WORKER_ORIGIN = "https://noysdc-ir-core.younes-shojaei.workers.dev";
const TELEGRAM_CONTACT_TYPES = {
  topic_suggestion: "پیشنهاد موضوع مستند",
  article_error: "گزارش اشکال مقاله",
  documentary_tip: "ارسال اطلاعات و سرنخ",
  collaboration: "درخواست همکاری",
  general_contact: "ارتباط با مدیریت"
};

const encoder = new TextEncoder();

const ADMIN_THEME_STYLE = `<style id="noys-admin-liquid-glass">
:root{--noys-accent:#fff200;--noys-radius:20px}
html[data-admin-theme="dark"]{color-scheme:dark;--noys-line:rgba(255,255,255,.13);--noys-text:#f5f6fa}
html[data-admin-theme="light"]{color-scheme:light;--noys-line:rgba(35,45,70,.12);--noys-text:#202536}
html,body{min-height:100%;max-width:100%;overflow-x:hidden}body{transition:background .25s ease,color .25s ease}
html[data-admin-theme="dark"] body{background:radial-gradient(ellipse at 12% 8%,rgba(90,105,190,.22),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,242,0,.09),transparent 32%),#090b12!important;color:var(--noys-text)!important}
html[data-admin-theme="light"] body{background:radial-gradient(ellipse at 12% 8%,rgba(110,135,220,.13),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,225,60,.16),transparent 32%),#f2f4f8!important;color:var(--noys-text)!important}
.side,.card,.pill,.btn,.notice,.slot,.nav a,.avatar{border:1px solid var(--noys-line)!important;border-radius:20px!important;backdrop-filter:blur(24px) saturate(155%);-webkit-backdrop-filter:blur(24px) saturate(155%);transition:background .2s ease,border-color .2s ease,box-shadow .2s ease}
html[data-admin-theme="dark"] .side,html[data-admin-theme="dark"] .card,html[data-admin-theme="dark"] .pill,html[data-admin-theme="dark"] .btn,html[data-admin-theme="dark"] .slot{background:rgba(255,255,255,.055)!important;color:#f5f6fa}
html[data-admin-theme="light"] .side,html[data-admin-theme="light"] .card,html[data-admin-theme="light"] .pill,html[data-admin-theme="light"] .btn,html[data-admin-theme="light"] .slot{background:rgba(255,255,255,.76)!important;color:#202536!important;box-shadow:0 12px 34px rgba(36,48,78,.07),inset 0 1px 0 rgba(255,255,255,.8)}
html[data-admin-theme="light"] .side{background:rgba(255,255,255,.82)!important}
html[data-admin-theme="light"] .nav a{color:#4b5366!important}
html[data-admin-theme="light"] .nav a.active,html[data-admin-theme="light"] .nav a:hover{background:rgba(255,242,0,.22)!important;color:#202536!important}
html[data-admin-theme="light"] .sub,html[data-admin-theme="light"] .muted,html[data-admin-theme="light"] .k,html[data-admin-theme="light"] th,html[data-admin-theme="light"] .campaign-meta,html[data-admin-theme="light"] .footnote{color:#697184!important}
html[data-admin-theme="light"] .notice{background:rgba(255,242,0,.18)!important;border-color:rgba(190,165,0,.25)!important;color:#4d4615!important}
html[data-admin-theme="light"] input:not([type=checkbox]):not([type=file]),html[data-admin-theme="light"] textarea,html[data-admin-theme="light"] select{background:rgba(255,255,255,.92)!important;color:#202536!important;border-color:#d9deea!important}
html[data-admin-theme="light"] td,html[data-admin-theme="light"] th{border-color:rgba(35,45,70,.10)!important}
html[data-admin-theme="light"] .bar{background:#e2e6ef}html[data-admin-theme="light"] .bar i{background:#b49b00}
.top .actions{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:9px;min-width:0}
.top .actions a[href*="github.com/noysdc/noys/new/"]{order:1}
.top .actions #ads-range{order:2}.top .actions #ads-month{order:3}.top .actions #ads-monthly-export{order:4}.top .actions #ads-export{order:5}
.top .actions a[href*="github.com/noysdc/noys/blob/"]{order:6}.top .actions a[href*="github.com/noysdc/noys/edit/"]{order:7}
.btn,.pill,button,input,select,textarea{font:inherit}.btn,.pill{min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 13px;cursor:pointer}
.btn.primary{background:#fff200!important;color:#171717!important;border-color:rgba(255,242,0,.7)!important;box-shadow:0 6px 18px rgba(255,242,0,.13)}
.btn:hover,.pill:hover{transform:translateY(-1px);border-color:rgba(255,242,0,.42)!important}
.admin-theme-toggle{white-space:nowrap;order:99}.admin-theme-toggle .theme-icon{font-size:16px;line-height:1}
.ad-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px!important}
.ad-grid label,#ad-form label{min-width:0;line-height:1.7}
#ad-form input:not([type=checkbox]):not([type=file]),#ad-form textarea{width:100%;min-width:0;min-height:43px;border-radius:12px!important;padding:10px 12px!important}
#ad-form textarea{min-height:90px;resize:vertical}
.ad-slot-row{grid-template-columns:minmax(130px,.85fr) repeat(3,minmax(0,1fr))!important;align-items:center;background:rgba(255,255,255,.025);border-radius:16px!important;gap:12px!important}
.ad-slot-row label{min-width:0}.ad-slot-row input[type=file]{max-width:100%;font-size:11px}
.ad-row{align-items:center;border-radius:16px!important;background:rgba(255,255,255,.025)}
.ad-row>div:last-child{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:8px}
#ad-form{display:grid;gap:16px}#ad-form h3{margin:8px 0 0}
.ad-form-footer{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-top:12px;border-top:1px solid var(--noys-line)}
.ad-form-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}#ad-active{accent-color:#b49b00}
.chart{height:250px!important;overflow:visible}.chart-card{border-radius:22px!important}

@media(max-width:900px){
 .shell{grid-template-columns:minmax(0,1fr)!important}
 .side{position:sticky;top:0;z-index:50;display:flex;flex-direction:column;align-items:stretch;gap:9px;padding:10px 12px!important;border-left:0!important;border-bottom:1px solid var(--noys-line)!important;border-radius:0 0 18px 18px!important}
 .brand{align-self:flex-start}.brand small,.side-foot,.nav-title{display:none!important}
 .nav{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;max-width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding:2px 0 6px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
 .nav a{flex:0 0 auto;white-space:nowrap;min-height:42px;padding:7px 10px!important;gap:6px!important;font-size:12px}
 .nav a span:last-child{display:inline!important}.nav .ico{width:auto!important}
 .main{width:100%;min-width:0;padding:18px 13px!important}
 .stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}
 .ad-slot-row{grid-template-columns:repeat(2,minmax(0,1fr))!important}
 .campaign{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}.campaign .actions{grid-column:1/-1}
 .table-wrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
}
@media(max-width:560px){
 .top{align-items:flex-start!important;flex-direction:column!important;gap:11px!important}
 .top .actions{width:100%;display:flex;justify-content:flex-start;gap:7px}.top .actions>*{max-width:100%;min-height:42px}
 .main{padding:14px 10px!important}.stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important}
 .card{padding:12px!important;min-width:0}.metric,.v{font-size:21px!important}
 .section-head{align-items:flex-start;flex-wrap:wrap}.ad-grid{grid-template-columns:minmax(0,1fr)!important}
 .ad-slot-row{grid-template-columns:minmax(0,1fr)!important;padding:12px!important}
 .ad-row{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.ad-row>div:last-child{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 .ad-row .btn{width:100%}.ad-form-footer{align-items:stretch;display:grid;grid-template-columns:1fr;gap:12px}
 .ad-form-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.ad-form-actions .btn{width:100%}
 .chart{height:220px!important}.table-wrap table{min-width:560px}.admin-theme-toggle{margin-right:auto}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}}
/* Refined NOYS admin: restrained surfaces, subtle accent, consistent controls. */
html[data-admin-theme] body{background:#101216!important}
html[data-admin-theme="dark"] body{background:#101216!important;color:#edf0f2!important}
html[data-admin-theme="light"] body{background:#f4f5f7!important;color:#24282e!important}
html[data-admin-theme] body:before{display:none!important}
html[data-admin-theme] .side,html[data-admin-theme] .card,html[data-admin-theme] .pill,html[data-admin-theme] .btn,html[data-admin-theme] .notice,html[data-admin-theme] .slot,html[data-admin-theme] .nav a,html[data-admin-theme] .avatar{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;border-radius:13px!important}
html[data-admin-theme="dark"] .side,html[data-admin-theme="dark"] .card,html[data-admin-theme="dark"] .pill,html[data-admin-theme="dark"] .btn,html[data-admin-theme="dark"] .slot{background:#191d22!important;border-color:#30363d!important;color:#edf0f2!important}
html[data-admin-theme="light"] .side,html[data-admin-theme="light"] .card,html[data-admin-theme="light"] .pill,html[data-admin-theme="light"] .btn,html[data-admin-theme="light"] .slot{background:#fff!important;border-color:#e1e4e8!important;color:#24282e!important}
html[data-admin-theme] .btn,html[data-admin-theme] .pill,html[data-admin-theme] button{min-height:39px;border-radius:9px!important;font-weight:500;box-shadow:none!important;transform:none!important}
html[data-admin-theme] .btn.primary{background:#e6d84a!important;border-color:#d4c63c!important;color:#171717!important}
html[data-admin-theme] button:hover,html[data-admin-theme] .btn:hover,html[data-admin-theme] .pill:hover{border-color:#b7a83a!important;background-color:rgba(215,197,65,.10)!important}
html[data-admin-theme] input,html[data-admin-theme] textarea,html[data-admin-theme] select{border-radius:9px!important;box-shadow:none!important;backdrop-filter:none!important}
html[data-admin-theme] .notice{background:rgba(215,197,65,.07)!important;border-color:rgba(215,197,65,.22)!important;color:inherit!important}
html[data-admin-theme] .card{border-radius:14px!important}
html[data-admin-theme] .nav a.active{box-shadow:inset -2px 0 #d7c541!important}
@media(max-width:900px){html[data-admin-theme] .side{background:#15191e!important;border-radius:0 0 12px 12px!important}html[data-admin-theme] .nav{gap:5px!important;padding:3px 0 5px!important}html[data-admin-theme] .nav a{min-height:37px!important;padding:6px 9px!important;font-size:11px!important}}
@media(max-width:560px){html[data-admin-theme] .main{padding:13px 10px!important}html[data-admin-theme] .top .actions>*{min-height:38px!important}html[data-admin-theme] .card{padding:12px!important}}
/* YouTube Studio-inspired analytics plot: real layout, not just a palette swap. */
.chart-card{padding:24px!important;background:linear-gradient(145deg,#1a222b 0%,#141a21 58%,#111820 100%)!important;border:1px solid #34404b!important;border-radius:18px!important;box-shadow:0 16px 40px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.035)!important}
.chart-card .section-head{align-items:center;margin-bottom:18px!important;gap:16px}
.chart-card .section-head h2{font-size:18px!important;font-weight:800!important;color:#f1f5f8!important}
.chart-card .section-head .sub{font-size:12px!important;color:#9eacb9!important}
.chart-card .chart{height:300px!important;min-height:300px!important;padding:4px 0 0;overflow:visible}
.chart-card .chart-modes{background:#111820!important;border:1px solid #354452!important;border-radius:11px!important;padding:4px!important;gap:3px!important}
.chart-card .chart-modes button{min-width:66px;padding:8px 13px!important;color:#b6c3ce!important;border-radius:8px!important;font-size:12px!important}
.chart-card .chart-modes button.active{background:#263d51!important;color:#e5f4ff!important;box-shadow:inset 0 0 0 1px #3ea6ff!important}
.chart-card .legend{margin-top:6px;padding-top:14px!important;border-top:1px solid rgba(170,195,220,.13)!important;color:#aebbc8!important}
.chart-card .dot{background:#3ea6ff!important;box-shadow:0 0 12px rgba(62,166,255,.6)!important}
@media(max-width:560px){.chart-card{padding:15px!important}.chart-card .section-head{align-items:flex-start!important;flex-direction:column}.chart-card .chart{height:245px!important;min-height:245px!important}.chart-card .chart-modes{width:100%}.chart-card .chart-modes button{flex:1;min-width:0}}
/* Standalone comments page follows the same restrained visual system. */
body:has(.wrap){background:#101216!important;color:#edf0f2!important;font-family:'Vazirmatn RD',Tahoma,sans-serif!important;padding:22px!important}
.wrap{max-width:1000px!important}.wrap .item{background:#191d22!important;border:1px solid #30363d!important;border-radius:14px!important;box-shadow:none!important}
.wrap button,.wrap a{font:inherit!important}.wrap button{min-height:39px;padding:8px 14px!important;border:1px solid #3b424b!important;border-radius:9px!important;background:#22272e!important;color:#edf0f2!important}
.wrap button.active,.wrap button.approve{background:rgba(215,197,65,.12)!important;border-color:#a89939!important;color:#eee2a1!important}
.wrap button.reject{background:rgba(190,90,90,.09)!important;border-color:#885252!important;color:#efb1b1!important}
.wrap a{color:#d7c541!important}.wrap .reply-box textarea{background:#12161b!important;border:1px solid #363d45!important;border-radius:9px!important;color:#edf0f2!important;font:inherit!important}
@media(max-width:600px){body:has(.wrap){padding:12px!important}.wrap header{align-items:flex-start!important}.wrap nav{overflow-x:auto!important;flex-wrap:nowrap!important;white-space:nowrap;padding-bottom:6px}.wrap .tabs button{flex:0 0 auto}.wrap .item{padding:13px!important}.wrap .reply-box{display:grid!important;grid-template-columns:minmax(0,1fr)!important}.wrap .reply-box button{width:100%}.wrap .actions{display:flex;flex-wrap:wrap}.wrap .actions button{flex:1 1 130px}}
</style>`;
function applyAdminTheme(page) {
  let output = page.replace("</head>", ADMIN_THEME_STYLE + "<style id=\"noys-persian-date-picker\">" + PERSIAN_DATE_PICKER_STYLE + "</style></head>");
  output = output.replace('<div class="actions">', '<div class="actions"><button class="pill admin-theme-toggle" id="admin-theme-toggle" type="button" aria-label="تغییر حالت روشن و تاریک"><span class="theme-icon" aria-hidden="true">☼</span><span class="theme-label">حالت روشن</span></button>');
  const script = `<script>(()=>{const root=document.documentElement,key="noys-admin-theme";let mode="dark";try{mode=localStorage.getItem(key)||"dark";}catch(_){}function apply(next){mode=next==="light"?"light":"dark";root.setAttribute("data-admin-theme",mode);const b=document.getElementById("admin-theme-toggle");if(b){b.querySelector(".theme-icon").textContent=mode==="dark"?"☼":"☾";b.querySelector(".theme-label").textContent=mode==="dark"?"حالت روشن":"حالت شب";b.setAttribute("aria-pressed",String(mode==="light"));}try{localStorage.setItem(key,mode);}catch(_){}}apply(mode);const b=document.getElementById("admin-theme-toggle");if(b)b.addEventListener("click",()=>apply(mode==="dark"?"light":"dark"));})();</script>`;
  return output.replace("</body>", script + PERSIAN_DATE_PICKER_SCRIPT + "</body>");
}

const DASHBOARD_HTML = "<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<title>داشبورد مدیریتی | NOYS</title>\n<style>\n:root{color-scheme:dark;--bg:#101112;--panel:#191b1d;--panel2:#202326;--line:#303438;--muted:#9ba1a6;--text:#f3f4f4;--yellow:#fff200;--green:#76d6a0;--red:#ff8b8b}\n*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.8 'Vazirmatn RD',sans-serif}a{color:inherit;text-decoration:none}.shell{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:100vh}.side{background:#151719;border-left:1px solid var(--line);padding:26px 18px;display:flex;flex-direction:column;gap:28px}.brand{display:flex;align-items:center;gap:11px;font-size:20px;font-weight:800;letter-spacing:.4px}.mark{width:38px;height:38px;border-radius:12px;background:var(--yellow);color:#111;display:grid;place-items:center;font-weight:900}.brand small{display:block;color:var(--muted);font-size:10px;font-weight:400;letter-spacing:0}.nav-title{font-size:10px;color:#737a80;margin:0 10px 8px}.nav{display:grid;gap:5px}.nav a{padding:10px 12px;border-radius:10px;color:#b9bec2;display:flex;gap:10px;align-items:center}.nav a.active,.nav a:hover{background:#2b2d2b;color:#fff}.nav a.active{box-shadow:inset -3px 0 var(--yellow)}.nav .ico{width:20px;text-align:center;color:var(--yellow)}.side-foot{margin-top:auto;border-top:1px solid var(--line);padding-top:16px;color:var(--muted);font-size:11px}.main{padding:30px clamp(18px,4vw,52px);max-width:1600px;width:100%;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:28px}.eyebrow{color:var(--yellow);font-size:11px}.top h1{font-size:25px;margin:3px 0;font-weight:800}.sub{color:var(--muted);font-size:12px}.actions{display:flex;gap:9px;align-items:center}.pill{border:1px solid var(--line);background:var(--panel);padding:8px 12px;border-radius:9px;color:#d9dddf;font:inherit}.avatar{width:37px;height:37px;border-radius:50%;display:grid;place-items:center;background:#35383a;color:var(--yellow);font-weight:bold}.notice{background:#252516;border:1px solid #625f20;color:#e7e2a2;border-radius:11px;padding:10px 14px;margin-bottom:20px;font-size:12px}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:17px;min-width:0}.metric-top{display:flex;justify-content:space-between;color:var(--muted);font-size:12px}.metric-icon{width:30px;height:30px;border-radius:9px;background:#303022;color:var(--yellow);display:grid;place-items:center}.metric{font-size:27px;font-weight:800;line-height:1.3;margin:14px 0 4px;direction:ltr;text-align:right}.delta{font-size:11px;color:var(--green)}.muted{color:var(--muted)}.section{margin-top:20px}.section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.section-head h2{font-size:15px;margin:0}.chart-card{padding:20px}.chart{width:100%;height:210px;display:block}.legend{display:flex;gap:18px;color:var(--muted);font-size:11px}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--yellow);margin-left:6px}.two{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);gap:14px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;font-size:12px}th,td{text-align:right;padding:12px 9px;border-bottom:1px solid var(--line)}th{color:var(--muted);font-weight:500}td strong{font-weight:700}.status{display:inline-flex;padding:3px 9px;border-radius:20px;background:#1e3428;color:var(--green);font-size:10px}.status.wait{background:#34301b;color:#e9d875}.source{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line);font-size:12px}.bar{height:5px;background:#34383b;border-radius:9px;margin-top:7px;overflow:hidden}.bar i{display:block;height:100%;background:var(--yellow);border-radius:9px}.footnote{font-size:10px;color:var(--muted);margin-top:18px}\n@media(max-width:900px){.shell{grid-template-columns:1fr}.side{position:sticky;top:0;z-index:40;padding:9px 12px;display:flex;flex-direction:column;align-items:stretch;gap:8px;border-left:0;border-bottom:1px solid var(--line);background:rgba(9,11,18,.94)!important}.brand small,.nav-title,.side-foot{display:none}.nav{display:flex;flex-wrap:nowrap;gap:6px;max-width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding:2px 0 5px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}.nav a{flex:0 0 auto;white-space:nowrap;min-height:42px;padding:7px 10px;gap:6px;font-size:12px}.nav a span:last-child{display:inline}.nav .ico{width:auto}.main{padding:20px 14px;min-width:0}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.two{grid-template-columns:1fr}.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}}\n@media(max-width:480px){.top{align-items:flex-start;flex-direction:column;gap:10px}.actions{width:100%;justify-content:flex-start;flex-wrap:wrap}.actions>*{min-height:40px}.grid{gap:9px}.card{padding:12px;min-width:0}.metric{font-size:22px}.chart{height:165px}.side{overflow:visible}.nav{min-width:0}.nav a{font-size:11px;padding:7px 9px}.brand{font-size:16px}.mark{width:32px;height:32px}.main{padding:14px 11px}.section-head{align-items:flex-start;flex-wrap:wrap}.btn,.pill,input,select,textarea{min-height:42px}.table-wrap{max-width:100%;overflow-x:auto}}\n\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2') format('woff2');font-style:normal;font-weight:400;font-display:swap}\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Bold.woff2') format('woff2');font-style:normal;font-weight:700;font-display:swap}\n:root{--bg:#090b12;--panel:rgba(255,255,255,.055);--panel2:rgba(255,255,255,.085);--line:rgba(255,255,255,.13);--muted:#a8adbb;--text:#f5f6fa;--yellow:#fff200}\nhtml,body{min-height:100%}\nbody{font-family:'Vazirmatn RD',sans-serif!important;background:radial-gradient(ellipse at 12% 8%,rgba(90,105,190,.22),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,242,0,.09),transparent 32%),#090b12!important}\nbody:before{content:\"\";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(circle at 78% 18%,rgba(255,255,255,.055),transparent 26%),linear-gradient(135deg,rgba(255,255,255,.018),transparent 55%)}\n.side,.card,.pill,.btn,.notice,.slot,.nav a,.avatar{background:rgba(255,255,255,.055)!important;border:1px solid rgba(255,255,255,.12)!important;backdrop-filter:blur(22px) saturate(145%);-webkit-backdrop-filter:blur(22px) saturate(145%);box-shadow:0 12px 36px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.055)}\n.side{background:rgba(255,255,255,.045)!important;border-color:rgba(255,255,255,.10)!important}\n.card{border-radius:18px!important}\n.nav a.active,.nav a:hover{background:rgba(255,242,0,.11)!important;border-color:rgba(255,242,0,.25)!important}\n.notice{background:rgba(255,242,0,.075)!important;border-color:rgba(255,242,0,.24)!important;color:#f3edb1!important}\n.brand-logo{display:block;width:148px;height:auto;max-height:48px;object-fit:contain;filter:brightness(0) invert(1)}\n.metric-icon{background:rgba(255,242,0,.10)!important;border:1px solid rgba(255,242,0,.18)}\ninput{font-family:'Vazirmatn RD',sans-serif!important;background:rgba(0,0,0,.22)!important;border-color:rgba(255,255,255,.18)!important;backdrop-filter:blur(14px)}\nbutton{font-family:'Vazirmatn RD',sans-serif!important}\na,button{transition:background .2s ease,border-color .2s ease,transform .2s ease}\n.btn:hover,.pill:hover{border-color:rgba(255,242,0,.35)!important}\n@media(max-width:900px){.side{backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px)}}\n@supports not ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px))){.side,.card,.pill,.btn,.notice,.slot,.nav a{background:#171a23!important}}\n\n.chart-modes{display:inline-flex;align-items:center;gap:4px;padding:4px;border:1px solid #303b47;border-radius:10px;background:#171d24}\n.chart-modes button{border:0;background:transparent;color:#aebbc8;font:inherit;font-size:11px;padding:7px 14px;min-height:34px;border-radius:7px;cursor:pointer;white-space:nowrap;transition:background .18s ease,color .18s ease}\n.chart-modes button.active{background:#263e53;color:#d9efff;font-weight:800;box-shadow:inset 0 0 0 1px rgba(62,166,255,.28)}\n.chart-modes button:focus-visible{outline:2px solid #3ea6ff;outline-offset:2px}\n.chart-card{background:linear-gradient(180deg,#171d24 0%,#14191f 100%)!important;border:1px solid #2b3540!important;border-radius:16px!important}\n.chart-card .section-head>div:first-child{display:grid;gap:3px}\n.chart-card .section-head h2{font-size:16px;letter-spacing:-.2px}\n.chart-card .legend{color:#aebbc8;align-items:center;gap:16px;padding-top:8px;border-top:1px solid rgba(160,190,215,.10)}\n.chart-card .dot{background:#3ea6ff;box-shadow:0 0 10px rgba(62,166,255,.48)}\n.chart{font-family:Vazirmatn,\"Vazirmatn RD\",Tahoma,sans-serif;direction:rtl;overflow:visible;min-height:250px}\n@media(max-width:560px){.chart-modes{width:100%;justify-content:stretch}.chart-modes button{flex:1;padding:6px 8px}.chart-card{padding:14px!important}.chart{min-height:210px}}\n</style>\n</head>\n<body>\n<div class=\"shell\">\n<aside class=\"side\">\n<a class=\"brand\" href=\"/admin/\"><img class=\"brand-logo\" src=\"https://noysdc.ir/assets/img/template/noys-logo-wordmark.png\" alt=\"NOYS\"></a>\n<nav class=\"nav\"><span class=\"nav-title\">مدیریت</span><a class=\"active\" href=\"/admin/\"><span class=\"ico\">▦</span><span>نمای کلی</span></a><a href=\"/admin/ads/\"><span class=\"ico\">▣</span><span>تبلیغات</span></a><a href=\"/admin/#overview-top-body\"><span class=\"ico\">◉</span><span>محتوا</span></a><a href=\"/admin/#podcast-metrics\"><span class=\"ico\">♫</span><span>پادکست</span></a><a href=\"/admin/#overview-sources\"><span class=\"ico\">↗</span><span>منابع ورودی</span></a><a href=\"/admin/comments/\"><span class=\"ico\">✎</span><span>دیدگاه‌ها</span></a><a href=\"/admin/requests/\"><span class=\"ico\">✉</span><span>درخواست‌ها</span></a><a href=\"/admin/social/\"><span class=\"ico\">◎</span><span>شبکه‌های اجتماعی</span></a><a href=\"/admin/chat/\"><span class=\"ico\">☏</span><span>چت فوری</span></a></nav>\n<div class=\"side-foot\">NOYS · پنل خصوصی مدیریت<br>گزارش زنده و حریم خصوصی‌محور</div>\n</aside>\n<main class=\"main\">\n<header class=\"top\"><div><div class=\"eyebrow\">NOYS / ANALYTICS</div><h1>نمای کلی عملکرد</h1><div class=\"sub\">نمایی از وضعیت بازدید و تعامل مخاطبان</div></div><div class=\"actions\"><button id=\"analytics-export\" class=\"pill\" type=\"button\" disabled>خروجی CSV</button><span class=\"pill\">۳۰ روز گذشته⌄</span><span class=\"pill\" id=\"analytics-updated\">آخرین به‌روزرسانی: —</span><span class=\"avatar\">N</span></div></header>\n<div class=\"notice\">در حال دریافت آمار زنده از NOYS Core…</div>\n<section class=\"grid\" id=\"overview-metrics\">\n<article class=\"card\"><div class=\"metric-top\"><span>بازدید صفحه</span><span class=\"metric-icon\">▤</span></div><div class=\"metric\">—</div><div class=\"sub\">در بازه‌ی انتخاب‌شده</div></article>\n<article class=\"card\"><div class=\"metric-top\"><span>بازدیدکنندگان</span><span class=\"metric-icon\">◉</span></div><div class=\"metric\">—</div><div class=\"sub\">برآورد یکتای بازدیدکننده</div></article>\n<article class=\"card\"><div class=\"metric-top\"><span>شروع پخش</span><span class=\"metric-icon\">▶</span></div><div class=\"metric\">—</div><div class=\"sub\">پخش‌های ثبت‌شده</div></article>\n<article class=\"card\"><div class=\"metric-top\"><span>کلیک تبلیغات</span><span class=\"metric-icon\">↗</span></div><div class=\"metric\">—</div><div class=\"sub\">کلیک‌های معتبر ثبت‌شده</div></article>\n</section>\n<section class=\"section card chart-card\"><div class=\"section-head\"><div><h2>روند بازدید</h2><span class=\"sub\">تعداد بازدید روزانه در بازهٔ انتخاب‌شده</span></div><div class=\"chart-modes\" id=\"analytics-chart-modes\" role=\"group\" aria-label=\"نوع نمودار\"><button type=\"button\" data-chart-type=\"bar\" class=\"active\" aria-pressed=\"true\">ستونی</button><button type=\"button\" data-chart-type=\"line\" aria-pressed=\"false\">خطی</button><button type=\"button\" data-chart-type=\"area\" aria-pressed=\"false\">سطحی</button></div></div><svg class=\"chart\" viewBox=\"0 0 900 232\" preserveAspectRatio=\"none\" role=\"img\" aria-label=\"نمودار فارسی روند روزانه بازدید\" lang=\"fa\"><text x=\"450\" y=\"112\" fill=\"currentColor\" font-size=\"15\" text-anchor=\"middle\">در حال دریافت آمار…</text></svg><div class=\"legend\"><span><i class=\"dot\"></i>بازدید صفحه</span><span>آمار واقعی NOYS Core</span></div></section>\n<section class=\"section two\">\n<div class=\"card\"><div class=\"section-head\"><h2>محتوای پربازدید</h2><a class=\"sub\" href=\"#\">مشاهده همه</a></div><div class=\"table-wrap\"><table><thead><tr><th>عنوان</th><th>نوع</th><th>بازدید</th><th>وضعیت</th></tr></thead><tbody id=\"overview-top-body\"><tr><td colspan=\"4\" class=\"muted\">در انتظار دریافت داده…</td></tr></tbody></table></div></div>\n<div class=\"card\" id=\"overview-sources\"><div class=\"section-head\"><h2>منابع ورودی</h2><span class=\"sub\">سهم بازدید</span></div><div class=\"source\"><span>جست‌وجو</span><b>—</b></div><div class=\"bar\"><i style=\"width:0%\"></i></div><div class=\"source\"><span>شبکه‌های اجتماعی</span><b>—</b></div><div class=\"bar\"><i style=\"width:0%\"></i></div><div class=\"source\"><span>ورود مستقیم</span><b>—</b></div><div class=\"bar\"><i style=\"width:0%\"></i></div><div class=\"source\"><span>سایر منابع</span><b>—</b></div><div class=\"bar\"><i style=\"width:0%\"></i></div></div>\n</section>\n<div class=\"footnote\"><a href=\"/admin/api/logout\" id=\"logout\">خروج از پنل</a></div><script>document.getElementById(\"logout\").addEventListener(\"click\",async e=>{e.preventDefault();await fetch(\"/admin/api/logout\",{method:\"POST\"});location.href=\"/admin/login/\"});</script><p class=\"footnote\">آمار از NOYS Core و دیتابیس اختصاصی دریافت می‌شود. شناسه‌های مخاطبان به‌صورت ناشناس نگهداری می‌شوند.</p>\n</main></div>\n</body></html>";
const ADS_HTML = "<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\">\n<title>مدیریت تبلیغات | NOYS</title>\n<style>\n:root{color-scheme:dark;--bg:#101112;--panel:#191b1d;--panel2:#202326;--line:#303438;--muted:#9ba1a6;--text:#f3f4f4;--yellow:#fff200;--green:#76d6a0;--amber:#e9d875}\n*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.8 'Vazirmatn RD',sans-serif}a{color:inherit;text-decoration:none}.shell{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:100vh}.side{background:#151719;border-left:1px solid var(--line);padding:26px 18px;display:flex;flex-direction:column;gap:28px}.brand{display:flex;align-items:center;gap:11px;font-size:20px;font-weight:800}.mark{width:38px;height:38px;border-radius:12px;background:var(--yellow);color:#111;display:grid;place-items:center;font-weight:900}.brand small{display:block;color:var(--muted);font-size:10px;font-weight:400}.nav{display:grid;gap:5px}.nav a{padding:10px 12px;border-radius:10px;color:#b9bec2}.nav a.active{background:#2b2d2b;color:#fff;box-shadow:inset -3px 0 var(--yellow)}.ico{color:var(--yellow);display:inline-block;width:24px}.side-foot{margin-top:auto;border-top:1px solid var(--line);padding-top:16px;color:var(--muted);font-size:11px}.main{padding:30px clamp(18px,4vw,52px);max-width:1500px;width:100%;margin:auto}.top{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:25px}.eyebrow{color:var(--yellow);font-size:11px}.top h1{font-size:25px;margin:3px 0}.sub{color:var(--muted);font-size:12px}.btn{border:1px solid var(--line);background:var(--panel);padding:9px 14px;border-radius:9px;color:#e5e7e8;font:inherit}.btn.primary{background:var(--yellow);color:#111;border-color:var(--yellow);font-weight:700}.notice{background:#252516;border:1px solid #625f20;color:#e7e2a2;border-radius:11px;padding:10px 14px;margin-bottom:18px;font-size:12px}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:13px}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:17px;min-width:0}.k{color:var(--muted);font-size:12px}.v{font-size:25px;font-weight:800;margin-top:6px}.section{margin-top:20px}.section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.section-head h2{font-size:15px;margin:0}.campaign{display:grid;grid-template-columns:minmax(220px,1.2fr) minmax(240px,1fr) auto;gap:18px;align-items:center}.campaign-title{font-size:16px;font-weight:800}.campaign-meta{font-size:11px;color:var(--muted);margin-top:3px}.badge{display:inline-flex;border-radius:20px;padding:3px 9px;font-size:10px;background:#1e3428;color:var(--green)}.badge.pending{background:#34301b;color:var(--amber)}.slots{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.slot{border:1px solid var(--line);border-radius:7px;padding:3px 8px;color:#c3c8cb;font-size:10px}.slot.on{border-color:#59612b;color:#e8e17d;background:#29291b}.actions{display:flex;gap:8px;flex-wrap:wrap}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;font-size:12px}th,td{text-align:right;padding:12px 9px;border-bottom:1px solid var(--line)}th{color:var(--muted);font-weight:500}.empty{text-align:center;padding:24px;color:var(--muted)}.footnote{font-size:10px;color:var(--muted);margin-top:18px}\n@media(max-width:900px){.shell{grid-template-columns:1fr}.side{position:sticky;top:0;z-index:40;padding:9px 12px;display:flex;flex-direction:column;align-items:stretch;gap:8px;border-left:0;border-bottom:1px solid var(--line);background:rgba(9,11,18,.94)!important}.brand small,.side-foot{display:none}.nav{display:flex;flex-wrap:nowrap;gap:6px;max-width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding:2px 0 5px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}.nav a{flex:0 0 auto;white-space:nowrap;min-height:42px;padding:7px 10px;font-size:12px}.main{padding:20px 14px;min-width:0}.campaign{grid-template-columns:1fr 1fr}.campaign .actions{grid-column:1/-1}.table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}}\n@media(max-width:520px){.top{align-items:flex-start;flex-direction:column;gap:10px}.top .actions{width:100%;flex-wrap:wrap}.top .actions>*{min-height:42px}.stats{grid-template-columns:1fr 1fr;gap:9px}.campaign{grid-template-columns:1fr}.campaign .actions{grid-column:auto}.top h1{font-size:21px}.main{padding:14px 11px}.card{padding:12px}.section-head{align-items:flex-start;flex-wrap:wrap}.btn{min-height:44px}.side{overflow:visible}.nav a{font-size:11px;padding:7px 9px}}\n\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2') format('woff2');font-style:normal;font-weight:400;font-display:swap}\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Bold.woff2') format('woff2');font-style:normal;font-weight:700;font-display:swap}\n:root{--bg:#090b12;--panel:rgba(255,255,255,.055);--panel2:rgba(255,255,255,.085);--line:rgba(255,255,255,.13);--muted:#a8adbb;--text:#f5f6fa;--yellow:#fff200}\nhtml,body{min-height:100%}\nbody{font-family:'Vazirmatn RD',sans-serif!important;background:radial-gradient(ellipse at 12% 8%,rgba(90,105,190,.22),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,242,0,.09),transparent 32%),#090b12!important}\nbody:before{content:\"\";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(circle at 78% 18%,rgba(255,255,255,.055),transparent 26%),linear-gradient(135deg,rgba(255,255,255,.018),transparent 55%)}\n.side,.card,.pill,.btn,.notice,.slot,.nav a,.avatar{background:rgba(255,255,255,.055)!important;border:1px solid rgba(255,255,255,.12)!important;backdrop-filter:blur(22px) saturate(145%);-webkit-backdrop-filter:blur(22px) saturate(145%);box-shadow:0 12px 36px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.055)}\n.side{background:rgba(255,255,255,.045)!important;border-color:rgba(255,255,255,.10)!important}\n.card{border-radius:18px!important}\n.nav a.active,.nav a:hover{background:rgba(255,242,0,.11)!important;border-color:rgba(255,242,0,.25)!important}\n.notice{background:rgba(255,242,0,.075)!important;border-color:rgba(255,242,0,.24)!important;color:#f3edb1!important}\n.brand-logo{display:block;width:148px;height:auto;max-height:48px;object-fit:contain;filter:brightness(0) invert(1)}\n.metric-icon{background:rgba(255,242,0,.10)!important;border:1px solid rgba(255,242,0,.18)}\ninput{font-family:'Vazirmatn RD',sans-serif!important;background:rgba(0,0,0,.22)!important;border-color:rgba(255,255,255,.18)!important;backdrop-filter:blur(14px)}\nbutton{font-family:'Vazirmatn RD',sans-serif!important}\na,button{transition:background .2s ease,border-color .2s ease,transform .2s ease}\n.btn:hover,.pill:hover{border-color:rgba(255,242,0,.35)!important}\n@media(max-width:900px){.side{backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px)}}\n@supports not ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px))){.side,.card,.pill,.btn,.notice,.slot,.nav a{background:#171a23!important}}\n\n</style>\n</head>\n<body><div class=\"shell\">\n<aside class=\"side\"><a class=\"brand\" href=\"/admin/\"><img class=\"brand-logo\" src=\"https://noysdc.ir/assets/img/template/noys-logo-wordmark.png\" alt=\"NOYS\"></a><nav class=\"nav\"><a href=\"/admin/\"><span class=\"ico\">▦</span>نمای کلی</a><a class=\"active\" href=\"/admin/ads/\"><span class=\"ico\">▣</span>تبلیغات</a><a href=\"/admin/#overview-top-body\"><span class=\"ico\">◉</span>محتوا</a><a href=\"/admin/#podcast-metrics\"><span class=\"ico\">♫</span>پادکست</a><a href=\"#\"><span class=\"ico\">⚙</span>تنظیمات</a></nav><div class=\"side-foot\">NOYS · پنل خصوصی مدیریت<br>گزارش زنده و حریم خصوصی‌محور</div></aside>\n<main class=\"main\">\n<header class=\"top\"><div><div class=\"eyebrow\">NOYS / CAMPAIGNS</div><h1>مدیریت تبلیغات</h1><div class=\"sub\">مدیریت کمپین‌ها، جایگاه‌ها و عملکرد تبلیغات</div></div><div class=\"actions\"><a class=\"btn\" href=\"https://github.com/noysdc/noys/blob/master/_ads/persianpod.md\" target=\"_blank\" rel=\"noopener\">نمونه تنظیم کمپین</a><button class=\"btn primary\" id=\"ad-new-top\" type=\"button\">＋ کمپین جدید</button><button id=\"ads-export\" class=\"btn\" type=\"button\" disabled>خروجی CSV</button></div></header>\n<div class=\"notice\">آمار عملکرد از رویدادهای ثبت‌شده در NOYS Core دریافت می‌شود. برای ساخت یا ویرایش کمپین، از فایل‌های تنظیمات سایت استفاده کنید.</div>\n<section class=\"stats\"><article class=\"card\"><div class=\"k\">کمپین‌های فعال</div><div class=\"v\">—</div><div class=\"sub\">از فایل‌های واقعی کمپین خوانده می‌شود</div></article><article class=\"card\"><div class=\"k\">نمایش تبلیغات</div><div class=\"v\">—</div><div class=\"sub\">پس از راه‌اندازی ثبت نمایش</div></article><article class=\"card\"><div class=\"k\">نرخ کلیک (CTR)</div><div class=\"v\">—</div><div class=\"sub\">کلیک معتبر ÷ نمایش معتبر</div></article></section>\n<section class=\"section\" id=\"ads-campaigns\"><div class=\"section-head\"><h2>کمپین‌ها</h2><span class=\"sub\">گزارش کمپین‌ها بر اساس رویدادهای ثبت‌شده</span><div class=\"actions\"><a class=\"btn\" href=\"#ads-performance\">مشاهده عملکرد</a><a class=\"btn\" href=\"https://github.com/noysdc/noys/edit/master/_ads/persianpod.md\" target=\"_blank\" rel=\"noopener\">ویرایش کمپین</a></div></div><article class=\"card campaign\"><div><div class=\"campaign-title\">پرشین‌پاد <span class=\"badge\">فعال در فایل فعلی</span></div><div class=\"campaign-meta\">persianpod-intro · اولویت ۱۰ · فایل: _ads/persianpod.md</div><div class=\"slots\"><span class=\"slot on\">صفحه اصلی</span><span class=\"slot on\">میانه مقاله</span><span class=\"slot on\">انتهای مقاله</span><span class=\"slot on\">فهرست پادکست</span><span class=\"slot\">فوتر</span><span class=\"slot\">صفحه پادکست</span><span class=\"slot\">صفحه پرونده‌ها</span></div></div><div><div class=\"k\">آمار عملکرد</div><div class=\"v\">—</div><div class=\"sub\">نمایش: — &nbsp; کلیک: — &nbsp; CTR: —</div></div><div class=\"actions\"><a class=\"btn\" href=\"#ads-performance\">مشاهده جزئیات</a><a class=\"btn\" href=\"https://github.com/noysdc/noys/edit/master/_ads/persianpod.md\" target=\"_blank\" rel=\"noopener\">ویرایش کمپین</a></div></article></section>\n<section class=\"section card\" id=\"ads-performance\"><div class=\"section-head\"><h2>عملکرد جایگاه‌ها</h2><span class=\"sub\">پس از ثبت رویدادها فعال می‌شود</span></div><div class=\"table-wrap\"><table><thead><tr><th>جایگاه</th><th>محل نمایش</th><th>نمایش</th><th>کلیک</th><th>CTR</th></tr></thead><tbody><tr><td>homepage-feed</td><td>فید صفحه اصلی</td><td>—</td><td>—</td><td>—</td></tr><tr><td>article-middle</td><td>میانه مقاله بلند</td><td>—</td><td>—</td><td>—</td></tr><tr><td>article-after</td><td>انتهای مقاله</td><td>—</td><td>—</td><td>—</td></tr><tr><td>podcast-directory</td><td>فهرست پادکست</td><td>—</td><td>—</td><td>—</td></tr><tr><td>footer-banner</td><td>پیش از فوتر</td><td>—</td><td>—</td><td>—</td></tr><tr><td>podcast-page</td><td>صفحه پادکست</td><td>—</td><td>—</td><td>—</td></tr><tr><td>case-page</td><td>صفحه پرونده‌ها</td><td>—</td><td>—</td><td>—</td></tr></tbody></table></div></section>\n<div class=\"footnote\"><a href=\"/admin/api/logout\" id=\"logout\">خروج از پنل</a></div><script>document.getElementById(\"logout\").addEventListener(\"click\",async e=>{e.preventDefault();await fetch(\"/admin/api/logout\",{method:\"POST\"});location.href=\"/admin/login/\"});</script><p class=\"footnote\">وضعیت کمپین از Front Matter فایل‌ها خوانده خواهد شد. برای ثبت آمار، نمایش واقعی باید با معیار قابل مشاهده بودن سنجیده شود و کلیک‌ها از مسیر امن Worker عبور کنند.</p>\n</main></div></body></html>";


function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
function commentsCors(response, origin) {
  if (origin !== ORIGIN) return response;
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", ORIGIN);
  headers.set("vary", "Origin");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
function commentsFailure(error, origin, operation) {
  console.error("NOYS " + operation + " failed", error && error.stack ? error.stack : String(error));
  return json({ error: "ارتباط با سامانه دیدگاه موقتاً با خطا روبه‌رو شد. کمی بعد دوباره تلاش کنید." }, 500,
    origin === ORIGIN ? { "access-control-allow-origin": ORIGIN, "vary": "Origin" } : {});
}
function html(body, status = 200) {
  const pwaHead = '<link rel="manifest" href="/admin/manifest.webmanifest"><meta name="theme-color" content="#101112"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="NOYS Admin"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="/admin/pwa/apple-touch-icon.png"><link rel="icon" type="image/png" sizes="192x192" href="/admin/pwa/icon-192.png">';
  const pwaScript = '<script>(()=>{if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/admin/pwa-sw.js",{scope:"/admin/"}).catch(()=>{}));}if(document.querySelector("#f"))return;let deferredPrompt=null;window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();deferredPrompt=event;let button=document.getElementById("noys-pwa-install");if(!button){button=document.createElement("button");button.id="noys-pwa-install";button.type="button";button.textContent="نصب پنل مدیریت";button.setAttribute("aria-label","نصب پنل مدیریت NOYS");button.style.cssText="position:fixed;z-index:99999;bottom:16px;left:16px;right:auto;padding:9px 14px;border:1px solid rgba(214,173,54,.38);border-radius:10px;background:rgba(214,173,54,.16);color:rgba(235,220,170,.78);font:500 13px Vazirmatn,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.16);opacity:.68;cursor:pointer";document.body.appendChild(button);button.addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;button.remove();});}});window.addEventListener("appinstalled",()=>{const button=document.getElementById("noys-pwa-install");if(button)button.remove();});})();</script>';
  const page = typeof body === "string" && body.includes("</head>")
    ? body.replace("</head>", pwaHead + "</head>").replace("</body>", pwaScript + "</body>")
    : body;
  return new Response(page, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; worker-src 'self'; manifest-src 'self'; connect-src 'self'; img-src https://noysdc.ir data: 'self'; font-src https://noysdc.ir; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}
function redirect(path, status = 303) {
  return new Response(null, { status, headers: { location: path, "cache-control": "no-store" } });
}
function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return b64url(new Uint8Array(digest));
}
async function hmac(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
function safeEqual(a, b) {
  const aa = encoder.encode(a), bb = encoder.encode(b);
  let diff = aa.length ^ bb.length;
  const n = Math.max(aa.length, bb.length);
  for (let i = 0; i < n; i++) diff |= (aa[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
function originIsValid(request) {
  const origin = request.headers.get("origin");
  return typeof origin === "string" && origin === new URL(request.url).origin;
}
async function rateState(db, scope, keyHash, now) {
  const row = await db.prepare("SELECT window_start, attempts, locked_until FROM auth_attempts WHERE scope=? AND key_hash=?").bind(scope, keyHash).first();
  if (!row || now - row.window_start >= LOGIN_WINDOW) return { blocked: false, attempts: 0 };
  return { blocked: row.locked_until > now, attempts: row.attempts };
}
async function recordFailure(db, scope, keyHash, now, limit) {
  await db.prepare(`INSERT INTO auth_attempts(scope,key_hash,window_start,attempts,locked_until)
    VALUES(?,?,?,1,?)
    ON CONFLICT(scope,key_hash) DO UPDATE SET
      attempts=CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN 1 ELSE auth_attempts.attempts+1 END,
      window_start=CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN excluded.window_start ELSE auth_attempts.window_start END,
      locked_until=CASE WHEN (CASE WHEN excluded.window_start-auth_attempts.window_start>=? THEN 1 ELSE auth_attempts.attempts+1 END)>=? THEN excluded.window_start+? ELSE auth_attempts.locked_until END`)
    .bind(scope, keyHash, now, 0, LOGIN_WINDOW, LOGIN_WINDOW, LOGIN_WINDOW, limit, LOGIN_WINDOW).run();
}
async function currentSession(request, env) {
  const token = getCookie(request, COOKIE_NAME) || getCookie(request, LEGACY_COOKIE_NAME);
  if (!token || token.length > 128) return null;
  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare("SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash=? AND expires_at>?").bind(tokenHash, now).first();
  if (!row) return null;
  await env.DB.prepare("UPDATE admin_sessions SET last_seen_at=? WHERE token_hash=?").bind(now, tokenHash).run();
  return { tokenHash, expiresAt: row.expires_at };
}
function loginPage() {
  return html("<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<title>ورود مدیریت | NOYS</title>\n<style>\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2') format('woff2');font-weight:400;font-display:swap}\n@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Bold.woff2') format('woff2');font-weight:700;font-display:swap}\n*{box-sizing:border-box}\nbody{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 12% 8%,rgba(90,105,190,.25),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,242,0,.10),transparent 32%),#090b12;color:#f5f6fa;font:14px/2 'Vazirmatn RD',sans-serif}\nbody:before{content:\"\";position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 78% 18%,rgba(255,255,255,.055),transparent 26%)}\n.box{position:relative;width:min(92vw,420px);padding:38px 34px;border-radius:26px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.065);backdrop-filter:blur(26px) saturate(155%);-webkit-backdrop-filter:blur(26px) saturate(155%);box-shadow:0 24px 80px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.10);text-align:center}\n.logo{display:block;width:min(210px,75%);height:auto;max-height:72px;object-fit:contain;margin:0 auto 24px;filter:brightness(0) invert(1)}\n.muted{color:#a8adbb;font-size:12px}\nh1{font-size:22px;margin:0 0 4px;font-weight:800}\nlabel{display:block;text-align:right;margin:24px 0 7px}\ninput{width:100%;padding:14px;border:1px solid rgba(255,255,255,.18);border-radius:13px;background:rgba(0,0,0,.22);color:white;font:22px 'Vazirmatn RD',sans-serif;letter-spacing:7px;text-align:center;outline:none}\ninput:focus{border-color:rgba(255,242,0,.6);box-shadow:0 0 0 3px rgba(255,242,0,.10)}\nbutton{width:100%;margin-top:17px;padding:12px;border:1px solid rgba(255,242,0,.55);border-radius:13px;background:rgba(255,242,0,.94);color:#111;font:700 15px 'Vazirmatn RD',sans-serif;cursor:pointer;box-shadow:0 8px 26px rgba(255,242,0,.12)}\nbutton:hover{transform:translateY(-1px);background:#fff76b}\n.error{color:#ff9999;min-height:25px;font-size:12px;margin-top:8px}\n@media(max-width:480px){.box{padding:30px 22px;border-radius:22px}}\n@supports not ((backdrop-filter:blur(2px)) or (-webkit-backdrop-filter:blur(2px))){.box{background:#171a23}}\n</style>\n</head>\n<body>\n<main class=\"box\">\n<img class=\"logo\" src=\"https://noysdc.ir/assets/img/template/noys-logo-wordmark.png\" alt=\"NOYS\">\n<h1>ورود به پنل مدیریت</h1>\n<div class=\"muted\">دسترسی خصوصی · NOYS Core</div>\n<form id=\"f\">\n<label for=\"pin\">کد امنیتی هشت‌رقمی</label>\n<input id=\"pin\" name=\"pin\" type=\"password\" inputmode=\"numeric\" pattern=\"[0-9]{8}\" maxlength=\"8\" autocomplete=\"one-time-code\" required>\n<div class=\"error\" id=\"err\" role=\"alert\"></div>\n<button type=\"submit\">ورود به پنل</button>\n</form>\n</main>\n<script>document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const pin=document.getElementById('pin').value;const err=document.getElementById('err');err.textContent='';try{const r=await fetch('/admin/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin})});const d=await r.json();if(!r.ok)throw new Error(d.error||'ورود انجام نشد');location.replace('/admin/')}catch(x){err.textContent=x.message;document.getElementById('pin').value=''}});</script>\n</body></html>");
}


const ANALYTICS_ORIGIN = "https://noysdc.ir";
function analyticsLabel(value, max = 100) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
  return cleaned || null;
}
async function readLimitedJson(request, maxBytes) {
  const reader = request.body && request.body.getReader ? request.body.getReader() : null;
  if (!reader) {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBytes) throw new RangeError("payload too large");
    return JSON.parse(raw);
  }
  const chunks = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel(); } catch (_) {}
      throw new RangeError("payload too large");
    }
    chunks.push(part.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function analyticsRateAllowed(request, env, limit) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!ip) return true;
  const ipHash = await hmac("analytics-ip:" + ip, env.RATE_LIMIT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "INSERT INTO analytics_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) " +
    "ON CONFLICT(ip_hash) DO UPDATE SET " +
    "request_count=CASE WHEN excluded.window_start-analytics_rate_limits.window_start>=60 THEN 1 ELSE analytics_rate_limits.request_count+1 END, " +
    "window_start=CASE WHEN excluded.window_start-analytics_rate_limits.window_start>=60 THEN excluded.window_start ELSE analytics_rate_limits.window_start END " +
    "RETURNING request_count"
  ).bind(ipHash, now).first();
  return Number(row?.request_count || 0) <= limit;
}
async function analyticsPageView(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin !== ANALYTICS_ORIGIN) return json({ error: "Origin not allowed" }, 403);
  const cors = {
    "access-control-allow-origin": ANALYTICS_ORIGIN,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
  if (!env.DB || !env.RATE_LIMIT_SECRET) return json({ error: "Analytics is not configured" }, 503, cors);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ error: "Payload too large" }, 413, cors);
  let body;
  try { body = await readLimitedJson(request, 4096); }
  catch (error) {
    if (error instanceof RangeError) return json({ error: "Payload too large" }, 413, cors);
    return json({ error: "Invalid payload" }, 400, cors);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid payload" }, 400, cors);
  const visitorId = typeof body.visitor_id === "string" ? body.visitor_id : "";
  const sessionId = typeof body.session_id === "string" ? body.session_id : "";
  const path = analyticsLabel(body.path, 300);
  if (!/^[A-Za-z0-9-]{16,64}$/.test(visitorId) || !/^[A-Za-z0-9-]{16,64}$/.test(sessionId) ||
      !path || !path.startsWith("/") || path.includes("?") || path.includes("#") || path.startsWith("//")) {
    return json({ error: "Invalid event fields" }, 400, cors);
  }
  let referrerHost = analyticsLabel(body.referrer_host, 253);
  if (referrerHost && (!/^[a-z0-9.-]+$/i.test(referrerHost) || ["noysdc.ir", "www.noysdc.ir"].includes(referrerHost.toLowerCase()))) referrerHost = null;
  const source = analyticsLabel(body.utm_source, 100);
  const medium = analyticsLabel(body.utm_medium, 100);
  const campaign = analyticsLabel(body.utm_campaign, 120);
  const visitorHash = await hmac("visitor:" + visitorId, env.RATE_LIMIT_SECRET);
  const sessionHash = await hmac("session:" + sessionId, env.RATE_LIMIT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  try {
    if (!await analyticsRateAllowed(request, env, 180)) return json({ error: "Rate limit exceeded" }, 429, { ...cors, "retry-after": "60" });
    await env.DB.prepare("INSERT INTO page_views(occurred_at,visitor_hash,session_hash,path,referrer_host,utm_source,utm_medium,utm_campaign) VALUES(?,?,?,?,?,?,?,?)")
      .bind(now, visitorHash, sessionHash, path, referrerHost, source, medium, campaign).run();
  } catch {
    return json({ error: "Event could not be stored" }, 503, cors);
  }
  return json({ ok: true }, 202, cors);
}


const ANALYTICS_EVENT_TYPES = new Set(["audio_play", "audio_progress", "search_used", "ad_impression", "ad_click"]);
const EVENT_METADATA_KEYS = new Set(["player", "source", "duration_bucket", "query_length_bucket", "listened_seconds_bucket"]);
const AD_PLACEMENTS = new Set(["homepage-feed", "article-middle", "article-after", "podcast-directory", "podcast-page", "case-page", "footer-banner"]);
async function analyticsEvent(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin !== ANALYTICS_ORIGIN) return json({ error: "Origin not allowed" }, 403);
  const cors = {
    "access-control-allow-origin": ANALYTICS_ORIGIN,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);
  if (!env.DB || !env.RATE_LIMIT_SECRET) return json({ error: "Analytics is not configured" }, 503, cors);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4096) return json({ error: "Payload too large" }, 413, cors);
  let body;
  try { body = await readLimitedJson(request, 4096); }
  catch (error) {
    if (error instanceof RangeError) return json({ error: "Payload too large" }, 413, cors);
    return json({ error: "Invalid payload" }, 400, cors);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid payload" }, 400, cors);
  const eventType = typeof body.event_type === "string" ? body.event_type : "";
  const visitorId = typeof body.visitor_id === "string" ? body.visitor_id : "";
  const sessionId = typeof body.session_id === "string" ? body.session_id : "";
  if (!ANALYTICS_EVENT_TYPES.has(eventType) ||
      !/^[A-Za-z0-9-]{16,64}$/.test(visitorId) ||
      !/^[A-Za-z0-9-]{16,64}$/.test(sessionId)) {
    return json({ error: "Invalid event fields" }, 400, cors);
  }
  const contentId = analyticsLabel(body.content_id, 180);
  const campaignId = (eventType === "ad_impression" || eventType === "ad_click") ? analyticsLabel(body.campaign_id, 80) : null;
  const placement = (eventType === "ad_impression" || eventType === "ad_click") ? analyticsLabel(body.placement, 80) : null;
  if ((eventType === "ad_impression" || eventType === "ad_click") &&
      (!campaignId || !/^[a-z0-9][a-z0-9_-]{1,79}$/.test(campaignId) || !placement || !AD_PLACEMENTS.has(placement))) {
    return json({ error: "Invalid advertising fields" }, 400, cors);
  }
  if ((eventType === "audio_play" || eventType === "audio_progress") &&
      (!contentId || (!contentId.startsWith("/") || contentId.startsWith("//") || /[?#\\\u0000-\u001f\u007f]/.test(contentId)))) {
    return json({ error: "Invalid content identifier" }, 400, cors);
  }
  let progress = null;
  if (eventType === "audio_progress") {
    progress = Number(body.progress_percent);
    if (!Number.isInteger(progress) || progress < 1 || progress > 100) return json({ error: "Invalid progress" }, 400, cors);
  }
  let resultCount = null;
  if (eventType === "search_used") {
    resultCount = Number(body.result_count);
    if (!Number.isInteger(resultCount) || resultCount < 0 || resultCount > 10000) return json({ error: "Invalid result count" }, 400, cors);
  }
  const metadata = {};
  if (body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)) {
    for (const [key, value] of Object.entries(body.metadata)) {
      if (!EVENT_METADATA_KEYS.has(key)) continue;
      if (typeof value === "string") metadata[key] = value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 40);
      else if (Number.isInteger(value) && value >= 0 && value <= 100000) metadata[key] = value;
    }
  }
  const metadataJson = Object.keys(metadata).length ? JSON.stringify(metadata) : null;
  const visitorHash = await hmac("visitor:" + visitorId, env.RATE_LIMIT_SECRET);
  const sessionHash = await hmac("session:" + sessionId, env.RATE_LIMIT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  try {
    if (!await analyticsRateAllowed(request, env, 90)) return json({ error: "Rate limit exceeded" }, 429, { ...cors, "retry-after": "60" });
    await env.DB.prepare(
      "INSERT INTO events(event_type,occurred_at,content_id,campaign_id,placement,progress_percent,result_count,visitor_hash,session_hash,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)"
    ).bind(eventType, now, contentId, campaignId, placement, progress, resultCount, visitorHash, sessionHash, metadataJson).run();
  } catch {
    return json({ error: "Event could not be stored" }, 503, cors);
  }
  return json({ ok: true }, 202, cors);
}

async function analyticsOverview(request, env) {
  const url = new URL(request.url);
  const requestedRange = Number(url.searchParams.get("range") || 30);
  const range = [1, 7, 30, 90, 365].includes(requestedRange) ? requestedRange : 30;
  const now = Math.floor(Date.now() / 1000);
  // Use complete UTC calendar days so every selected day has one chart slot,
  // including days with zero views. The range is inclusive and exact.
  const today = new Date(now * 1000);
  const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const since = Math.floor((endDate.getTime() - (range - 1) * 86400000) / 1000);
  const until = Math.floor(endDate.getTime() / 1000) + 86400;
  try {
    const queries = await Promise.allSettled([
      env.DB.prepare("SELECT COUNT(*) AS total_views, COUNT(DISTINCT visitor_hash) AS unique_visitors, COUNT(DISTINCT path) AS pages_count FROM page_views WHERE occurred_at>=? AND occurred_at<? AND path NOT LIKE '/podcasts/%'").bind(since, until).first(),
      env.DB.prepare("SELECT date(occurred_at,'unixepoch') AS day, COUNT(*) AS views FROM page_views WHERE occurred_at>=? AND occurred_at<? AND path NOT LIKE '/podcasts/%' GROUP BY date(occurred_at,'unixepoch') ORDER BY day ASC").bind(since, until).all(),
      env.DB.prepare("SELECT path, COUNT(*) AS views FROM page_views WHERE occurred_at>=? AND occurred_at<? AND path NOT LIKE '/podcasts/%' GROUP BY path ORDER BY views DESC, path ASC LIMIT 8").bind(since, until).all(),
      env.DB.prepare("SELECT CASE WHEN utm_source IS NOT NULL THEN utm_source WHEN referrer_host IS NOT NULL THEN referrer_host ELSE 'ورود مستقیم' END AS source, COUNT(*) AS views FROM page_views WHERE occurred_at>=? AND occurred_at<? AND path NOT LIKE '/podcasts/%' GROUP BY CASE WHEN utm_source IS NOT NULL THEN utm_source WHEN referrer_host IS NOT NULL THEN referrer_host ELSE 'ورود مستقیم' END ORDER BY views DESC LIMIT 6").bind(since, until).all()
    ]);
    if (queries[0].status !== "fulfilled") throw queries[0].reason;
    const totals = queries[0].value || {};
    const daily = queries[1].status === "fulfilled" ? queries[1].value : { results: [] };
    const topPages = queries[2].status === "fulfilled" ? queries[2].value : { results: [] };
    const sources = queries[3].status === "fulfilled" ? queries[3].value : { results: [] };
    const totalViews = Number(totals.total_views || 0);
    const observedDays = new Map((daily.results || []).map(item => [String(item.day), Number(item.views || 0)]));
    const dailySeries = [];
    for (let offset = 0; offset < range; offset++) {
      const day = new Date(since * 1000 + offset * 86400000).toISOString().slice(0, 10);
      dailySeries.push({ day, views: observedDays.get(day) || 0 });
    }
    return json({
      range,
      updated_at: now,
      total_views: totalViews,
      unique_visitors: Number(totals.unique_visitors || 0),
      pages_count: Number(totals.pages_count || 0),
      average_per_day: Math.round((totalViews / range) * 10) / 10,
      daily: dailySeries,
      top_pages: topPages.results || [],
      sources: sources.results || [],
      partial: queries.slice(1).some(item => item.status !== "fulfilled")
    }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("NOYS analytics overview query failed", error);
    return json({ error: "آمار در حال حاضر در دسترس نیست." }, 503, { "cache-control": "no-store" });
  }
}






function jalaliDateToUtcDate(year, month, day) {
  const offset = month <= 6 ? (month - 1) * 31 + day - 1 : 186 + (month - 7) * 30 + day - 1;
  const approximate = Date.UTC(year + 621, 2, 20 + offset, 12);
  const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
  for (let delta = -3; delta <= 3; delta++) {
    const candidate = new Date(approximate + delta * 86400000);
    const p = Object.fromEntries(formatter.formatToParts(candidate).filter(x => x.type !== "literal").map(x => [x.type, Number(x.value)]));
    if (p.year === year && p.month === month && p.day === day) return new Date(Date.UTC(candidate.getUTCFullYear(), candidate.getUTCMonth(), candidate.getUTCDate()));
  }
  throw new Error("تبدیل ماه شمسی ناموفق بود.");
}
function adsMonthBounds(value) {
  const month = String(value || "");
  const match = month.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return null;
  const year = Number(match[1]), monthNumber = Number(match[2]);
  if (year >= 1200 && year <= 1600) {
    const startDate = jalaliDateToUtcDate(year, monthNumber, 1);
    const nextDate = jalaliDateToUtcDate(monthNumber === 12 ? year + 1 : year, monthNumber === 12 ? 1 : monthNumber + 1, 1);
    const start = Math.floor(startDate.getTime() / 1000), end = Math.floor(nextDate.getTime() / 1000);
    return { month, start, end, start_date: startDate.toISOString().slice(0, 10), end_date: new Date(nextDate.getTime() - 86400000).toISOString().slice(0, 10) };
  }
  const start = Math.floor(Date.UTC(year, monthNumber - 1, 1) / 1000);
  const end = Math.floor(Date.UTC(year, monthNumber, 1) / 1000);
  return { month, start, end, start_date: month + "-01", end_date: new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10) };
}

async function analyticsAdsMonthlyReport(request, env) {
  const url = new URL(request.url);
  const month = url.searchParams.get("month") || new Date().toISOString().slice(0, 7);
  const bounds = adsMonthBounds(month);
  if (!bounds) return json({ error: "ماه باید با قالب YYYY-MM ارسال شود." }, 400, { "cache-control": "no-store" });
  try {
    const queries = await Promise.allSettled([
      env.DB.prepare("SELECT SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? AND occurred_at<?").bind(bounds.start, bounds.end).first(),
      env.DB.prepare("SELECT campaign_id, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? AND occurred_at<? GROUP BY campaign_id ORDER BY impressions DESC, clicks DESC, campaign_id ASC").bind(bounds.start, bounds.end).all(),
      env.DB.prepare("SELECT placement, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? AND occurred_at<? GROUP BY placement ORDER BY impressions DESC, placement ASC").bind(bounds.start, bounds.end).all(),
      env.DB.prepare("SELECT date(occurred_at,'unixepoch') AS day, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? AND occurred_at<? GROUP BY date(occurred_at,'unixepoch') ORDER BY day ASC").bind(bounds.start, bounds.end).all()
    ]);
    if (queries[0].status !== "fulfilled") throw queries[0].reason;
    const totals = queries[0].value || {};
    const withCtr = result => (result.status === "fulfilled" ? (result.value?.results || []) : []).map(row => {
      const impressions = Number(row.impressions || 0), clicks = Number(row.clicks || 0);
      return { ...row, impressions, clicks, ctr: impressions ? Math.round(clicks * 10000 / impressions) / 100 : 0 };
    });
    const impressions = Number(totals.impressions || 0), clicks = Number(totals.clicks || 0);
    return json({
      month: bounds.month, start_date: bounds.start_date, end_date: bounds.end_date,
      updated_at: Math.floor(Date.now() / 1000), impressions, clicks,
      ctr: impressions ? Math.round(clicks * 10000 / impressions) / 100 : 0,
      by_campaign: withCtr(queries[1]), by_placement: withCtr(queries[2]),
      daily: withCtr(queries[3]),
      partial: queries.slice(1).some(item => item.status !== "fulfilled")
    }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("NOYS monthly advertising report failed", error);
    return json({ error: "گزارش ماهانه تبلیغات در حال حاضر در دسترس نیست." }, 503, { "cache-control": "no-store" });
  }
}

async function analyticsAdsMonthlyCsvExport(request, env) {
  const response = await analyticsAdsMonthlyReport(request, env);
  const data = await response.json();
  if (!response.ok) return json({ error: data.error || "گزارش ماهانه آماده نیست." }, response.status);
  const csvCell = value => {
    let cell = String(value ?? "");
    if (/^[=+@-]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replace(/"/g, '""') + '"';
  };
  const rows = [
    ["نوع گزارش","ماه","کمپین","جایگاه","نمایش","کلیک","CTR","تاریخ"],
    ["خلاصه",data.month,"","",data.impressions,data.clicks,String(data.ctr) + "%",""],
    ...(data.by_campaign || []).map(item => ["کمپین",data.month,item.campaign_id,"",item.impressions,item.clicks,String(item.ctr) + "%",""]),
    ...(data.by_placement || []).map(item => ["جایگاه",data.month,"",item.placement,item.impressions,item.clicks,String(item.ctr) + "%",""]),
    ...(data.daily || []).map(item => ["روزانه",data.month,"","",item.impressions,item.clicks,String(item.ctr) + "%",item.day])
  ];
  const body = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="noys-ads-month-' + data.month + '.csv"',
      "cache-control": "no-store", "x-content-type-options": "nosniff"
    }
  });
}

async function analyticsAdsOverview(request, env) {
  const url = new URL(request.url);
  const requestedRange = Number(url.searchParams.get("range") || 30);
  const range = [1, 7, 30, 90, 365].includes(requestedRange) ? requestedRange : 30;
  const since = Math.floor(Date.now() / 1000) - range * 86400;
  try {
    const queries = await Promise.allSettled([
      env.DB.prepare("SELECT SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=?").bind(since).first(),
      env.DB.prepare("SELECT campaign_id, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? GROUP BY campaign_id ORDER BY impressions DESC, clicks DESC, campaign_id ASC").bind(since).all(),
      env.DB.prepare("SELECT placement, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? GROUP BY placement ORDER BY impressions DESC, placement ASC").bind(since).all(),
      env.DB.prepare("SELECT date(occurred_at,'unixepoch') AS day, SUM(CASE WHEN event_type='ad_impression' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN event_type='ad_click' THEN 1 ELSE 0 END) AS clicks FROM events WHERE event_type IN ('ad_impression','ad_click') AND occurred_at>=? GROUP BY date(occurred_at,'unixepoch') ORDER BY day ASC").bind(since).all()
    ]);
    if (queries[0].status !== "fulfilled") throw queries[0].reason;
    const totals = queries[0].value || {};
    const withCtr = result => {
      const rows = result.status === "fulfilled" ? (result.value?.results || []) : [];
      return rows.map(row => {
        const shown = Number(row.impressions || 0);
        const clicked = Number(row.clicks || 0);
        return { ...row, impressions: shown, clicks: clicked, ctr: shown ? Math.round(clicked * 10000 / shown) / 100 : 0 };
      });
    };
    const impressions = Number(totals.impressions || 0);
    const clicks = Number(totals.clicks || 0);
    return json({
      range,
      updated_at: Math.floor(Date.now() / 1000),
      impressions,
      clicks,
      ctr: impressions ? Math.round(clicks * 10000 / impressions) / 100 : 0,
      by_campaign: withCtr(queries[1]),
      by_placement: withCtr(queries[2]),
      daily: withCtr(queries[3]),
      partial: queries.slice(1).some(item => item.status !== "fulfilled")
    }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("NOYS analytics ads query failed", error);
    return json({ error: "گزارش تبلیغات در حال حاضر در دسترس نیست." }, 503, { "cache-control": "no-store" });
  }
}



async function analyticsPodcastOverview(request, env) {
  const url = new URL(request.url);
  const requestedRange = Number(url.searchParams.get("range") || 30);
  const range = [1, 7, 30, 90, 365].includes(requestedRange) ? requestedRange : 30;
  const since = Math.floor(Date.now() / 1000) - range * 86400;
  try {
    const [plays, listeners, searches, topEpisodes, milestones] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total FROM events WHERE event_type='audio_play' AND occurred_at>=?").bind(since).first(),
      env.DB.prepare("SELECT COUNT(DISTINCT visitor_hash) AS total FROM events WHERE event_type='audio_play' AND occurred_at>=?").bind(since).first(),
      env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(AVG(result_count),0) AS average_results FROM events WHERE event_type='search_used' AND occurred_at>=?").bind(since).first(),
      env.DB.prepare("SELECT content_id, COUNT(*) AS starts, COUNT(DISTINCT visitor_hash) AS listeners FROM events WHERE event_type='audio_play' AND occurred_at>=? GROUP BY content_id ORDER BY starts DESC, content_id ASC LIMIT 10").bind(since).all(),
      env.DB.prepare("SELECT progress_percent, COUNT(*) AS events FROM events WHERE event_type='audio_progress' AND occurred_at>=? AND json_extract(metadata_json,'$.listened_seconds_bucket') IS NULL GROUP BY progress_percent ORDER BY progress_percent ASC").bind(since).all()
    ]);
    return json({
      range,
      updated_at: Math.floor(Date.now() / 1000),
      audio_starts: Number(plays?.total || 0),
      unique_listeners: Number(listeners?.total || 0),
      listened_seconds: Number((await env.DB.prepare("SELECT COALESCE(SUM(CAST(json_extract(metadata_json,'$.listened_seconds_bucket') AS INTEGER)),0) AS total FROM events WHERE event_type='audio_progress' AND occurred_at>=?").bind(since).first())?.total || 0),
      searches: Number(searches?.total || 0),
      average_search_results: Math.round(Number(searches?.average_results || 0) * 10) / 10,
      top_episodes: topEpisodes.results || [],
      listening_milestones: milestones.results || []
    }, 200, { "cache-control": "no-store" });
  } catch {
    return json({ error: "گزارش پادکست در حال حاضر در دسترس نیست." }, 503, { "cache-control": "no-store" });
  }
}


async function analyticsCsvExport(request, env, reportType) {
  const url = new URL(request.url);
  const requestedRange = Number(url.searchParams.get("range") || 30);
  const range = [1, 7, 30, 90, 365].includes(requestedRange) ? requestedRange : 30;
  const csvCell = value => {
    let cell = String(value ?? "");
    if (/^[=+@-]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replace(/"/g, '""') + '"';
  };
  const rows = reportType === "ads"
    ? [["بخش","کمپین","جایگاه","نمایش","کلیک","CTR","تاریخ"]]
    : [["بخش","شاخص","مقدار","جزئیات"]];
  try {
    const response = reportType === "ads"
      ? await analyticsAdsOverview(request, env)
      : await analyticsOverview(request, env);
    const data = await response.json();
    if (!response.ok) return json({ error: data.error || "گزارش آماده نیست." }, response.status);
    if (reportType === "ads") {
      rows.push(["جمع کل","","",data.impressions,data.clicks,String(data.ctr) + "٪",""]);
      (data.by_campaign || []).forEach(item => rows.push(["کمپین",item.campaign_id,"",item.impressions,item.clicks,String(item.ctr) + "٪",""]));
      (data.by_placement || []).forEach(item => rows.push(["جایگاه","",item.placement,item.impressions,item.clicks,String(item.ctr) + "٪",""]));
      (data.daily || []).forEach(item => rows.push(["روزانه","","",item.impressions,item.clicks,String(item.ctr) + "٪",item.day]));
    } else {
      rows.push(["بازدید","کل بازدید",data.total_views,""]);
      rows.push(["بازدید","بازدیدکننده یکتا",data.unique_visitors,""]);
      rows.push(["بازدید","میانگین روزانه",data.average_per_day,""]);
      rows.push(["بازدید","صفحات دارای بازدید",data.pages_count,""]);
      (data.daily || []).forEach(item => rows.push(["روند روزانه",item.day,item.views,"بازدید"]));
      (data.top_pages || []).forEach(item => rows.push(["صفحات پربازدید",item.path,item.views,"بازدید"]));
      (data.sources || []).forEach(item => rows.push(["منابع ورودی",item.source,item.views,"بازدید"]));
      const podcastResponse = await analyticsPodcastOverview(request, env);
      if (podcastResponse.ok) {
        const podcast = await podcastResponse.json();
        rows.push(["پادکست","شروع پخش",podcast.audio_starts,""]);
        rows.push(["پادکست","شنونده یکتا",podcast.unique_listeners,""]);
        rows.push(["پادکست","ثانیه شنیده‌شده",podcast.listened_seconds,""]);
        rows.push(["جست‌وجو","تعداد جست‌وجو",podcast.searches,""]);
        (podcast.top_episodes || []).forEach(item => rows.push(["اپیزودها",item.content_id,item.starts,"شنونده یکتا: " + item.listeners]));
        (podcast.listening_milestones || []).forEach(item => rows.push(["پیشرفت شنیدن",String(item.progress_percent) + "٪",item.events,"رویداد"]));
      }
      const adsResponse = await analyticsAdsOverview(request, env);
      if (adsResponse.ok) {
        const adsData = await adsResponse.json();
        rows.push(["تبلیغات","نمایش",adsData.impressions,""]);
        rows.push(["تبلیغات","کلیک",adsData.clicks,""]);
        rows.push(["تبلیغات","نرخ کلیک",String(adsData.ctr) + "٪",""]);
        (adsData.by_campaign || []).forEach(item => rows.push(["کمپین تبلیغاتی",item.campaign_id,item.impressions,"کلیک: " + item.clicks + "؛ CTR: " + item.ctr + "٪"]));
        (adsData.by_placement || []).forEach(item => rows.push(["جایگاه تبلیغاتی",item.placement,item.impressions,"کلیک: " + item.clicks + "؛ CTR: " + item.ctr + "٪"]));
        (adsData.daily || []).forEach(item => rows.push(["روند تبلیغات",item.day,item.impressions,"کلیک: " + item.clicks]));
      }
    }
    const body = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
    const filename = reportType === "ads" ? "noys-ads-" + range + "d.csv" : "noys-analytics-" + range + "d.csv";
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="' + filename + '"',
        "cache-control": "no-store",
        "x-content-type-options": "nosniff"
      }
    });
  } catch (error) {
    console.error("NOYS analytics CSV export failed", error);
    return json({ error: "ساخت فایل خروجی ناموفق بود. گزارش را دوباره بارگذاری کنید." }, 503);
  }
}

function dashboardWithAnalytics() {
  const rangeControl = '<select class="pill" id="analytics-range" aria-label="بازه زمانی"><option value="7">۷ روز گذشته</option><option value="30">۳۰ روز گذشته</option><option value="90" selected>۹۰ روز گذشته</option><option value="365">یک سال گذشته</option></select>';
  const script = `<script>
(() => {
  const $ = (selector) => document.querySelector(selector);
  const number = (value) => new Intl.NumberFormat('fa-IR').format(Number(value || 0));
  const range = $('#analytics-range');
  const metrics = document.querySelectorAll('#overview-metrics .metric');
  let latestOverview = null;
  let latestPodcast = null;
  let latestAds = null;
  const exportButton = document.getElementById('analytics-export') || document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'pill';
  exportButton.textContent = 'خروجی CSV';
  exportButton.disabled = true;
  if (!exportButton.isConnected) document.querySelector('.actions')?.appendChild(exportButton);
  exportButton.addEventListener('click', () => {
    location.href = '/admin/api/analytics/export?range=' + encodeURIComponent(range.value);
  });
  const notice = $('.notice');
  const chart = $('.chart');
  const topBody = $('#overview-top-body');
  const sourceRows = document.querySelectorAll('#overview-sources .source');
  const sourceBars = document.querySelectorAll('#overview-sources .bar i');
  const updated = document.getElementById('analytics-updated');
  const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const chartModes = document.getElementById('analytics-chart-modes');
  let chartType = 'bar';
  function renderChart(items) {
    const rows = Array.isArray(items) ? items : [];
    const values = rows.map(item => Math.max(0, Number(item.views || 0)));
    const maxValue = Math.max(1, ...values);
    const axisMax = Math.max(4, Math.ceil(maxValue / 4) * 4);
    const top = 30, bottom = 220, plotWidth = 800;
    const left = 465 - plotWidth / 2, right = left + plotWidth;
    const slotWidth = rows.length ? plotWidth / rows.length : plotWidth;
    const barWidth = Math.max(2, Math.min(22, slotWidth * .58));
    const xAt = index => left + slotWidth * index + slotWidth / 2;
    const yAt = value => bottom - (value / axisMax) * (bottom - top);
    const blue = "#3ea6ff", cyan = "#00c6d7";
    const jalaliDigits = value => String(value).replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
    const chartDateLabel = raw => {
      // This script is embedded in a Worker template literal: avoid backslash regex escapes here.
      const dateParts = String(raw || "").trim().slice(0, 10).split("-");
      if (dateParts.length !== 3 || dateParts[0].length !== 4 || dateParts[1].length !== 2 || dateParts[2].length !== 2 ||
          dateParts.some(part => !Number.isInteger(Number(part)))) return jalaliDigits(raw || "");
      const [year, month, day] = dateParts.map(Number);
      const date = new Date(Date.UTC(year, month - 1, day, 12));
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return jalaliDigits(raw || "");
      const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
        timeZone:"UTC", year:"numeric", month:"2-digit", day:"2-digit"
      }).formatToParts(date);
      const part = type => parts.find(item => item.type === type)?.value || "";
      return jalaliDigits(part("year") + "/" + part("month") + "/" + part("day"));
    };
    const grid = [0,1,2,3,4].map(index => {
      const y = top + index * (bottom - top) / 4;
      const value = Math.round(axisMax * (4-index) / 4);
      return '<path d="M'+left.toFixed(1)+' '+y.toFixed(1)+'H'+right.toFixed(1)+'" stroke="rgba(170,195,220,.13)" stroke-width="1"/><text x="'+(left-13).toFixed(1)+'" y="'+(y+4).toFixed(1)+'" fill="#aebbc8" opacity=".82" font-size="11" text-anchor="end">'+number(value)+'</text>';
    }).join("");
    const points = values.map((value,index)=>({x:xAt(index),y:yAt(value),value,index}));
    const linePath = points.length > 1
      ? points.slice(1).reduce((path, point, index) => {
          const previous = points[index], mid = (previous.x + point.x) / 2;
          return path + " Q" + mid.toFixed(1) + " " + previous.y.toFixed(1) + " " + point.x.toFixed(1) + " " + point.y.toFixed(1);
        }, "M"+points[0].x.toFixed(1)+" "+points[0].y.toFixed(1))
      : points.length ? "M"+points[0].x.toFixed(1)+" "+points[0].y.toFixed(1) : "";
    let series = "";
    if (chartType === "bar") {
      series = '<defs><linearGradient id="noys-chart-bars" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="'+blue+'"/><stop offset="100%" stop-color="#176da9"/></linearGradient></defs>' +
        values.map((value,index) => {
          const x=xAt(index)-barWidth/2, y=yAt(value), height=Math.max(2,bottom-y);
          return '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+barWidth.toFixed(1)+'" height="'+height.toFixed(1)+'" rx="'+Math.min(5,barWidth/2).toFixed(1)+'" fill="url(#noys-chart-bars)" opacity=".96"><title>'+safe(chartDateLabel(rows[index]?.day))+' · '+number(value)+' بازدید</title></rect>';
        }).join("");
    } else {
      if (chartType === "area" && points.length) {
        const areaPath = linePath + " L"+points[points.length-1].x.toFixed(1)+" "+bottom+" L"+points[0].x.toFixed(1)+" "+bottom+" Z";
        series += '<defs><linearGradient id="noys-chart-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="'+blue+'" stop-opacity=".38"/><stop offset="72%" stop-color="'+cyan+'" stop-opacity=".12"/><stop offset="100%" stop-color="'+cyan+'" stop-opacity=".015"/></linearGradient><linearGradient id="noys-chart-line" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stop-color="'+blue+'"/><stop offset="100%" stop-color="'+cyan+'"/></linearGradient></defs><path d="'+areaPath+'" fill="url(#noys-chart-area)" stroke="none"/>';
      } else {
        series += '<defs><linearGradient id="noys-chart-line" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stop-color="'+blue+'"/><stop offset="100%" stop-color="'+cyan+'"/></linearGradient></defs>';
      }
      series += '<path d="'+linePath+'" fill="none" stroke="url(#noys-chart-line)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
      series += points.map(point=>'<circle cx="'+point.x.toFixed(1)+'" cy="'+point.y.toFixed(1)+'" r="4" fill="'+blue+'" stroke="#17212b" stroke-width="2.5"><title>'+safe(chartDateLabel(rows[point.index]?.day))+' · '+number(point.value)+' بازدید</title></circle>').join("");
    }
    const ticks = rows.length ? Array.from(new Set([0,Math.round((rows.length-1)*.25),Math.round((rows.length-1)*.5),Math.round((rows.length-1)*.75),rows.length-1])) : [];
    const xLabels = ticks.map(index => {
      const raw=String(rows[index]?.day||"");
      const label=raw?chartDateLabel(raw):number(index+1);
      return '<text x="'+xAt(index).toFixed(1)+'" y="254" fill="#b8c6d3" opacity=".92" font-size="10.5" text-anchor="middle" direction="ltr">'+safe(label)+'</text>';
    }).join("");
    const empty='<text x="465" y="142" fill="#aebbc8" opacity=".78" font-size="14" text-anchor="middle">هنوز داده‌ای در این بازه ثبت نشده است</text>';
    chart.setAttribute("viewBox","0 0 930 280");
    chart.setAttribute("preserveAspectRatio","none");
    chart.setAttribute("role","img");
    chart.setAttribute("aria-label","نمودار فارسی روند روزانه بازدید");
    chart.setAttribute("lang","fa");
    chart.innerHTML='<rect x="48" y="12" width="834" height="226" rx="14" fill="#101820" opacity=".58"/>'+grid+'<path d="M'+left+" "+bottom+"H"+right+'" stroke="rgba(180,205,225,.22)" stroke-width="1.2"/>'+series+xLabels+(rows.length?"":empty);
    if(chartModes) chartModes.querySelectorAll('button[data-chart-type]').forEach(button=>{
      const active=button.dataset.chartType===chartType;
      button.classList.toggle("active",active);
      button.setAttribute("aria-pressed",String(active));
    });
  }
  if(chartModes) chartModes.addEventListener('click',event=>{
    const button=event.target.closest('button[data-chart-type]');
    if(!button)return;
    chartType=button.dataset.chartType;
    renderChart(latestOverview?.daily||[]);
  });
  async function load() {
    notice.textContent = 'در حال دریافت آمار واقعی از NOYS Core…';
    try {
      const response = await fetch('/admin/api/analytics/overview?range=' + encodeURIComponent(range.value), {credentials:'same-origin', cache:'no-store'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'دریافت آمار ناموفق بود');
      latestOverview = data;
      exportButton.disabled = false;
      metrics[0].textContent = number(data.total_views);
      metrics[1].textContent = number(data.unique_visitors);
      metrics[2].textContent = number(data.average_per_day);
      metrics[3].textContent = number(data.pages_count);
      const labels = document.querySelectorAll('#overview-metrics .sub');
      if (labels[2]) labels[2].textContent = 'میانگین بازدید در هر روز';
      if (labels[3]) labels[3].textContent = 'تعداد مسیرهای دارای بازدید';
      const cards = document.querySelectorAll('#overview-metrics .metric-top span:first-child');
      if (cards[2]) cards[2].textContent = 'میانگین روزانه';
      if (cards[3]) cards[3].textContent = 'صفحات پربازدید';
      renderChart(data.daily || []);
      topBody.innerHTML = (data.top_pages || []).length ? data.top_pages.map(row =>
        '<tr><td><strong>' + safe(row.path) + '</strong></td><td>صفحه</td><td>' + number(row.views) + '</td><td><span class="status">ثبت‌شده</span></td></tr>'
      ).join('') : '<tr><td colspan="4" class="muted">در این بازه بازدیدی ثبت نشده است.</td></tr>';
      const sourceList = data.sources || [];
      sourceRows.forEach((row, index) => {
        const item = sourceList[index];
        row.innerHTML = '<span>' + (item ? safe(item.source) : '—') + '</span><b>' + (item ? number(item.views) : '—') + '</b>';
        const bar = sourceBars[index];
        if (bar) bar.style.width = item && data.total_views ? Math.max(0, Math.min(100, item.views * 100 / data.total_views)) + '%' : '0%';
      });
      const date = new Date(data.updated_at * 1000);
      updated.textContent = 'به‌روزرسانی: ' + date.toLocaleTimeString('fa-IR', {hour:'2-digit',minute:'2-digit'});
      const selectedRange = range.options[range.selectedIndex]?.text || (range.value + ' روز');
      notice.textContent = 'آمار زنده از دیتابیس NOYS Core · بازه: ' + selectedRange;
      const heading = document.querySelector('.chart-card .section-head .sub');
      if (heading) heading.textContent = 'روند روزانه بازدید · ' + range.options[range.selectedIndex].text;
    } catch (error) {
      notice.textContent = 'خطا در دریافت آمار: ' + error.message;
    }
  }
  async function loadAdsForExport() {
    try {
      const response = await fetch('/admin/api/analytics/ads?range=' + encodeURIComponent(range.value), {credentials:'same-origin', cache:'no-store'});
      const data = await response.json();
      if (response.ok) latestAds = data;
    } catch (_) { latestAds = null; }
  }
  range.addEventListener('change', () => { load(); loadAdsForExport(); });
  load();
  loadAdsForExport();
})();
</script>`;
  const podcastSection = `
<section class="section card">
  <div class="section-head"><h2>عملکرد پادکست و جست‌وجو</h2><span class="sub">آمار رویدادهای واقعی · همان بازه زمانی</span></div>
  <div class="grid" id="podcast-metrics">
    <article class="card"><div class="metric-top"><span>شروع پخش</span></div><div class="metric">—</div><div class="sub">تعداد شروع پخش ثبت‌شده</div></article>
    <article class="card"><div class="metric-top"><span>شنونده یکتا</span></div><div class="metric">—</div><div class="sub">بر اساس شناسه ناشناس</div></article>
    <article class="card"><div class="metric-top"><span>زمان شنیدن</span></div><div class="metric">—</div><div class="sub">دقیقه فعال پخش</div></article>
    <article class="card"><div class="metric-top"><span>جست‌وجوها</span></div><div class="metric">—</div><div class="sub">جلسه‌های جست‌وجوی ثبت‌شده</div></article>
  </div>
  <div class="two section">
    <div class="card"><div class="section-head"><h2>اپیزودهای پربازدید</h2></div><div class="table-wrap"><table><thead><tr><th>صفحه اپیزود</th><th>شروع پخش</th><th>شنونده یکتا</th></tr></thead><tbody id="podcast-top-body"><tr><td colspan="3" class="muted">در انتظار داده</td></tr></tbody></table></div></div>
    <div class="card"><div class="section-head"><h2>نقاط پیشرفت شنیدن</h2></div><div class="table-wrap"><table><thead><tr><th>پیشرفت</th><th>تعداد</th></tr></thead><tbody id="podcast-milestone-body"><tr><td colspan="2" class="muted">در انتظار داده</td></tr></tbody></table></div></div>
  </div>
  <p class="footnote" id="podcast-report-notice">پس از اجرای Migration 0003 و Deploy نسخه جدید Worker، داده‌های تازه اینجا نمایش داده می‌شوند.</p>
</section>`;
  const podcastScript = `<script>
(() => {
  const range = document.getElementById('analytics-range');
  const cards = document.querySelectorAll('#podcast-metrics .metric');
  const topBody = document.getElementById('podcast-top-body');
  const milestoneBody = document.getElementById('podcast-milestone-body');
  const notice = document.getElementById('podcast-report-notice');
  const number = value => new Intl.NumberFormat('fa-IR').format(Number(value || 0));
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function loadPodcast() {
    try {
      const response = await fetch('/admin/api/analytics/podcast?range=' + encodeURIComponent(range.value), { credentials:'same-origin', cache:'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'گزارش در دسترس نیست');
      latestPodcast = data;
      cards[0].textContent = number(data.audio_starts);
      cards[1].textContent = number(data.unique_listeners);
      cards[2].textContent = number(Math.round((data.listened_seconds || 0) / 60));
      cards[3].textContent = number(data.searches);
      topBody.innerHTML = (data.top_episodes || []).length ? data.top_episodes.map(item =>
        '<tr><td>' + safe(item.content_id) + '</td><td>' + number(item.starts) + '</td><td>' + number(item.listeners) + '</td></tr>'
      ).join('') : '<tr><td colspan="3" class="muted">هنوز شروع پخشی ثبت نشده است.</td></tr>';
      milestoneBody.innerHTML = (data.listening_milestones || []).length ? data.listening_milestones.map(item =>
        '<tr><td>' + number(item.progress_percent) + '٪</td><td>' + number(item.events) + '</td></tr>'
      ).join('') : '<tr><td colspan="2" class="muted">هنوز پیشرفت شنیدن ثبت نشده است.</td></tr>';
      notice.textContent = 'گزارش پادکست به‌روزرسانی شد · ' + range.options[range.selectedIndex].text;
    } catch (error) {
      notice.textContent = 'گزارش پادکست هنوز آماده نیست: ' + error.message;
    }
  }
  range.addEventListener('change', loadPodcast);
  loadPodcast();
})();
</script>`;
  return applyAdminTheme(DASHBOARD_HTML
    .replace(/<nav class="nav">[\s\S]*?<\/nav>/, ADMIN_NAV)
    .replace('<span class="pill">۳۰ روز گذشته⌄</span>', rangeControl)
    .replace('<section class="section two">', podcastSection + '<section class="section two">')
    .replace('</body>', script + podcastScript + adminNotificationScript() + '</body>'));
}


function adsDashboardWithAnalytics() {
  const script = `<script>
(() => {
  const root = document;
  const actions = root.querySelector('.top .actions');
  const range = root.createElement('select');
  range.id = 'ads-range';
  range.className = 'btn';
  range.setAttribute('aria-label', 'بازه گزارش تبلیغات');
  range.innerHTML = '<option value="7">۷ روز گذشته</option><option value="30" selected>۳۰ روز گذشته</option><option value="90">۹۰ روز گذشته</option><option value="365">۱۲ ماه گذشته</option>';
  if (actions) actions.prepend(range);
  const monthInput = root.createElement('input');
  monthInput.type = 'month';
  monthInput.id = 'ads-month';
  monthInput.className = 'btn';
  monthInput.setAttribute('aria-label', 'ماه گزارش تبلیغات');
  monthInput.value = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit"}).format(new Date());
  if (actions) actions.appendChild(monthInput);
  const monthlyButton = root.createElement('button');
  monthlyButton.type = 'button';
  monthlyButton.className = 'btn';
  monthlyButton.textContent = 'گزارش ماهانه';
  if (actions) actions.appendChild(monthlyButton);
  monthlyButton.addEventListener('click', () => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthInput.value)) return;
    location.href = '/admin/api/analytics/ads-monthly-export?month=' + encodeURIComponent(monthInput.value);
  });
  const number = value => new Intl.NumberFormat('fa-IR').format(Number(value || 0));
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let latestData = null;
  const exportButton = root.getElementById('ads-export') || root.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'btn';
  exportButton.textContent = 'خروجی CSV';
  exportButton.disabled = true;
  if (!exportButton.isConnected && actions) actions.appendChild(exportButton);
  exportButton.addEventListener('click', () => {
    location.href = '/admin/api/analytics/ads-export?range=' + encodeURIComponent(range.value);
  });
  const stats = root.querySelectorAll('.stats .card');
  const campaignSection = root.querySelector('.section:not(.card) .campaign');
  const campaignHeading = root.querySelector('.section:not(.card) .section-head .sub');
  const placementBody = root.querySelector('.section.card table tbody');
  const notice = root.querySelector('.notice');
  async function load() {
    if (notice) notice.textContent = 'در حال دریافت آمار تبلیغات از NOYS Core…';
    try {
      const response = await fetch('/admin/api/analytics/ads?range=' + encodeURIComponent(range.value), {credentials:'same-origin',cache:'no-store'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'گزارش تبلیغات دریافت نشد');
      latestData = data;
      exportButton.disabled = false;
      if (stats[0]) {
        const label = stats[0].querySelector('.k');
        const value = stats[0].querySelector('.v');
        if (label) label.textContent = 'کمپین‌های دارای داده';
        if (value) value.textContent = number((data.by_campaign || []).length);
      }
      if (stats[1] && stats[1].querySelector('.v')) stats[1].querySelector('.v').textContent = number(data.impressions);
      if (stats[2] && stats[2].querySelector('.v')) stats[2].querySelector('.v').textContent = number(data.ctr) + '٪';
      if (stats[1]) { const sub=stats[1].querySelector('.sub'); if(sub) sub.textContent='نمایش‌های واقعی و قابل مشاهده'; }
      if (stats[2]) { const sub=stats[2].querySelector('.sub'); if(sub) sub.textContent=number(data.clicks)+' کلیک ÷ '+number(data.impressions)+' نمایش'; }
      if (campaignHeading) campaignHeading.textContent = 'گزارش بر اساس شناسه کمپین';
      if (campaignSection) {
        campaignSection.innerHTML = (data.by_campaign || []).length ? data.by_campaign.map(item =>
          '<div class="card" style="display:grid;gap:5px"><strong>' + safe(item.campaign_id || 'بدون شناسه') + '</strong><span class="sub">نمایش: ' + number(item.impressions) + ' · کلیک: ' + number(item.clicks) + ' · CTR: ' + number(item.ctr) + '٪</span></div>'
        ).join('') : '<div class="empty">هنوز رویداد تبلیغاتی در این بازه ثبت نشده است.</div>';
      }
      if (placementBody) {
        placementBody.innerHTML = (data.by_placement || []).length ? data.by_placement.map(item =>
          '<tr><td>' + safe(item.placement || '—') + '</td><td>جایگاه سایت</td><td>' + number(item.impressions) + '</td><td>' + number(item.clicks) + '</td><td>' + number(item.ctr) + '٪</td></tr>'
        ).join('') : '<tr><td colspan="5" class="empty">هنوز داده‌ای ثبت نشده است.</td></tr>';
      }
      if (notice) notice.textContent = 'گزارش زنده از NOYS Core · بازه: ' + range.options[range.selectedIndex].text + ' · نمایش و کلیک تبلیغات جدا از بازدید صفحه محاسبه می‌شوند.';
    } catch (error) {
      if (notice) notice.textContent = 'خطا در دریافت گزارش تبلیغات: ' + error.message;
    }
  }
  range.addEventListener('change', load);
  load();
})();
</script>`;
  const managerMarkup = '<details class="section card ad-collapsible"><summary><span><b>جایگاه‌های تبلیغ</b><small>اتصال کمپین‌ها به محل نمایش و تنظیم تاریخ هر جایگاه</small></span><span class="ad-summary-count">۶ جایگاه</span></summary><div id="ad-placement-list"></div></details><section class="section card"><div class="section-head"><div><h2>مدیریت کمپین‌ها</h2><span class="sub">فهرست کمپین‌ها؛ از همین‌جا ویرایش، توقف یا فعال‌سازی را انجام بده.</span></div><div class="ad-list-tools"><input id="ad-search" type="search" placeholder="جست‌وجوی نام، تبلیغ‌دهنده یا شناسه…"><button class="btn primary" id="ad-new" type="button">＋ کمپین جدید</button></div></div><div class="notice" id="ad-notice">در حال دریافت کمپین‌ها…</div><div id="ad-list"></div></section><section class="section card" id="ad-editor" hidden><h2>ثبت یا ویرایش کمپین</h2><p class="sub ad-editor-intro">اطلاعات اصلی را وارد کن؛ متن‌های کم‌رنگ داخل کادرها راهنمای هر فیلد هستند. تنظیمات تکمیلی اختیاری‌اند.</p><form id="ad-form"><input type="hidden" id="ad-existing"><div class="ad-grid"><label>شناسه کمپین<input id="ad-id" placeholder="مثلاً persianpod-intro؛ فقط حروف انگلیسی و خط تیره" required></label><label>تبلیغ‌دهنده<input id="ad-brand" placeholder="نام برند یا مجموعه سفارش‌دهنده" required></label><label>عنوان<input id="ad-title" placeholder="عنوان اصلی که مخاطب در تبلیغ می‌بیند" required></label><label>توضیحات<textarea id="ad-desc" placeholder="یک توضیح کوتاه درباره محصول، خدمت یا پیشنهاد تبلیغاتی"></textarea></label><label>متن دکمه<input id="ad-cta" placeholder="مثلاً مشاهده وب‌سایت یا اطلاعات بیشتر"></label><label>لینک مقصد HTTPS<input id="ad-url" type="url" placeholder="https://example.com" required></label><label>تاریخ شروع<small class="ad-field-hint">از چه روزی نمایش آغاز شود؟ خالی = بدون محدودیت</small><input id="ad-start" type="date" title="روز آغاز نمایش کمپین؛ خالی یعنی بدون محدودیت شروع"></label><label>تاریخ پایان<small class="ad-field-hint">تا چه روزی نمایش ادامه یابد؟ خالی = بدون محدودیت</small><input id="ad-end" type="date" title="آخرین روز نمایش کمپین؛ خالی یعنی بدون محدودیت پایان"></label></div><details class="ad-advanced" id="ad-advanced"><summary>تنظیمات تکمیلی و اختیاری</summary><div class="ad-grid"><label>عنوان کوچک<input id="ad-eyebrow" placeholder="متن کوتاه بالای عنوان؛ اختیاری"></label><label>برچسب<input id="ad-label" value="تبلیغ" placeholder="مثلاً تبلیغ یا پیشنهاد ویژه"></label><label>اولویت<input id="ad-priority" type="number" value="10" placeholder="عدد بزرگ‌تر یعنی اولویت بیشتر"></label><label>سقف نمایش کل<input id="ad-cap" type="number" placeholder="اختیاری؛ خالی یعنی بدون سقف"></label><label>سقف نمایش روزانه<input id="ad-daycap" type="number" placeholder="اختیاری؛ خالی یعنی بدون سقف روزانه"></label><label>یادداشت داخلی<textarea id="ad-notes" placeholder="یادداشت برای مدیر؛ برای مخاطب نمایش داده نمی‌شود"></textarea></label></div></details><h3>جایگاه‌ها و تصویر اختصاصی هرکدام</h3><p class="sub ad-editor-intro">فقط جایگاه‌هایی را تیک بزن که این کمپین باید در آن‌ها نمایش داده شود. برای هر جایگاه می‌توانی تصویر و تاریخ جداگانه تعیین کنی.</p><div id="ad-slots"></div><div class="ad-form-footer"><label class="ad-active-toggle"><input type="checkbox" id="ad-active" checked> فعال باشد</label><div class="ad-form-actions"><button class="btn primary" id="ad-save" type="submit">ذخیره کمپین</button><button class="btn" id="ad-close" type="button">انصراف</button></div></div></form></section><style>.ad-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ad-grid label,#ad-form label{display:grid;gap:5px;font-size:12px;color:var(--muted)}#ad-form input:not([type=checkbox]):not([type=file]),#ad-form textarea{width:100%;padding:9px;border-radius:8px;border:1px solid var(--line);background:#16191f;color:var(--text);font:inherit}.ad-slot-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px;margin:8px 0}.ad-slot-dates{display:grid;grid-template-columns:1fr 1fr;gap:8px;grid-column:1/-1}.ad-placement-group{border:1px solid var(--line);border-radius:12px;padding:12px;margin:9px 0}.ad-placement-head{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px}.ad-placement-head small,.ad-placement-item small{display:block;color:var(--muted);font-size:11px}.ad-placement-item{display:grid;grid-template-columns:minmax(150px,1fr) 150px 150px auto auto;gap:8px;align-items:end;border-top:1px solid var(--line);padding:10px 0}.ad-placement-item label{display:grid;gap:4px;font-size:11px;color:var(--muted)}.ad-placement-item input{min-width:0;width:100%;padding:7px;border:1px solid var(--line);border-radius:8px;background:#16191f;color:var(--text);font:inherit}.ad-placement-actions{display:flex;gap:6px;flex-wrap:wrap}.ad-placement-actions button{white-space:nowrap}.ad-row{display:flex;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--line);border-radius:10px;margin:8px 0}.ad-row small{display:block;color:var(--muted)}@media(max-width:900px){.ad-placement-item{grid-template-columns:1fr 1fr}.ad-placement-item>div:first-child{grid-column:1/-1}.ad-placement-actions{grid-column:1/-1}}@media(max-width:700px){.ad-grid,.ad-slot-row{grid-template-columns:1fr}.ad-slot-dates{grid-template-columns:1fr 1fr}.ad-row{flex-direction:column}.ad-placement-item{grid-template-columns:1fr 1fr}.ad-placement-actions button{flex:1}}.ad-collapsible>summary,.ad-advanced>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none;padding:4px 0}.ad-collapsible>summary::-webkit-details-marker,.ad-advanced>summary::-webkit-details-marker{display:none}.ad-collapsible>summary span:first-child{display:grid;gap:4px}.ad-collapsible>summary small{color:var(--muted);font-size:12px;font-weight:400}.ad-summary-count{color:var(--muted);font-size:12px}.ad-advanced{grid-column:1/-1;border:1px solid var(--line);border-radius:10px;padding:12px;margin:4px 0 10px}.ad-advanced>summary{color:var(--muted);font-size:13px}.ad-advanced[open]>summary{margin-bottom:12px}.ad-editor-intro{margin:4px 0 14px;font-size:12px;line-height:1.8}.ad-list-tools{display:flex;gap:8px;align-items:center}.ad-list-tools input{min-width:210px;padding:9px 11px;border-radius:9px;border:1px solid var(--line);background:#16191f;color:var(--text);font:inherit}.ad-grid input::placeholder,.ad-grid textarea::placeholder,.ad-list-tools input::placeholder,.ad-slot-row input::placeholder{color:var(--muted);opacity:.72}.ad-slot-row small,.ad-field-hint{color:var(--muted);font-size:11px;font-weight:400;line-height:1.6}@media(max-width:700px){.ad-list-tools{width:100%;flex-direction:column;align-items:stretch}.ad-list-tools input{width:100%;min-width:0}.ad-collapsible>summary{align-items:flex-start}.ad-advanced .ad-grid{grid-template-columns:1fr}}</style>';
  const managerScript = '<script>(()=>{const $=id=>document.getElementById(id),slots=' + JSON.stringify(MANAGED_AD_PLACEMENTS) + ';let rows=[];async function api(url,opt){const r=await fetch(url,{credentials:"same-origin",cache:"no-store",...(opt||{}),headers:{"content-type":"application/json"}}),d=await r.json();if(!r.ok)throw Error(d.error||"خطا");return d;}function msg(t){$("ad-notice").textContent=t;}function reset(){$("ad-form").reset();$("ad-advanced").open=false;$("ad-existing").value="";$("ad-id").disabled=false;$("ad-label").value="تبلیغ";$("ad-priority").value=10;$("ad-active").checked=true;$("ad-slots").innerHTML=slots.map(s=>"<div class=ad-slot-row><label><input type=checkbox id=ad-on-"+s.id+"> "+s.label+"<small>برای نمایش این کمپین در این محل، فعالش کن.</small></label><label>لینک تصویر (HTTPS)<input id=ad-url-"+s.id+" type=url placeholder=https-image-url></label><label>آپلود تصویر<input id=ad-file-"+s.id+" type=file accept=image/jpeg,image/png,image/webp,image/gif><small>حداکثر ۶۵۰ کیلوبایت؛ یا لینک تصویر را وارد کن.</small></label><label>متن جایگزین<input id=ad-alt-"+s.id+" placeholder=image-alt-text></label><div class=ad-slot-dates><label>شروع جایگاه<input id=ad-start-"+s.id+" type=date></label><label>پایان جایگاه<input id=ad-end-"+s.id+" type=date></label></div><input type=hidden id=ad-asset-"+s.id+"></div>").join("");window.initNoysPersianDatePickers?.();}function render(){const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll(String.fromCharCode(34),"&quot;").replaceAll(String.fromCharCode(39),"&#39;");const q=String($("ad-search")?.value||"").trim().toLowerCase();const visible=rows.filter(c=>[c.campaign_id,c.advertiser,c.title].some(v=>String(v||"").toLowerCase().includes(q)));$("ad-list").innerHTML=visible.map(c=>"<div class=ad-row><div><b>"+esc(c.advertiser)+" · "+esc(c.title)+"</b><small>"+esc(c.campaign_id)+" · "+(c.active?"فعال":"متوقف")+" · اولویت "+esc(c.priority)+" · "+(c.start_date||"بدون شروع")+" تا "+(c.end_date||"بدون پایان")+"</small></div><div><button class=btn data-edit="+esc(c.campaign_id)+">ویرایش</button> <button class=btn data-toggle="+esc(c.campaign_id)+" data-active="+(!c.active)+">"+(c.active?"توقف":"فعال‌سازی")+"</button></div></div>").join("")||(rows.length?"موردی با این جست‌وجو پیدا نشد.":"هنوز کمپینی ثبت نشده است.");$("ad-placement-list").innerHTML=slots.map(slot=>{const assigned=rows.flatMap(c=>(c.placements||[]).filter(p=>p.placement_id===slot.id).map(p=>({campaign:c,placement:p})));return "<div class=ad-placement-group><div class=ad-placement-head><div><b>"+esc(slot.label)+"</b><small>"+esc(slot.id)+"</small></div><small>"+assigned.filter(x=>x.campaign.active&&x.placement.enabled).length+" فعال از "+assigned.length+" تخصیص</small></div>"+(assigned.length?assigned.map(x=>"<div class=ad-placement-item data-place-row data-campaign="+esc(x.campaign.campaign_id)+" data-placement="+esc(slot.id)+"><div><b>"+esc(x.campaign.advertiser)+" · "+esc(x.campaign.title)+"</b><small>"+esc(x.campaign.campaign_id)+" · "+(x.campaign.active?"کمپین فعال":"کمپین متوقف")+"</small></div><label>شروع جایگاه<input type=date data-place-start value="+esc(x.placement.start_date||"")+"></label><label>پایان جایگاه<input type=date data-place-end value="+esc(x.placement.end_date||"")+"></label><div class=ad-placement-actions><button class=btn data-place-save>ذخیره تاریخ</button><button class=btn data-place-toggle data-enabled="+(!x.placement.enabled)+">"+(x.placement.enabled?"غیرفعال‌کردن":"فعال‌کردن")+"</button></div></div>").join(""):"<div class=empty>هنوز کمپینی به این جایگاه اختصاص داده نشده است.</div>")+"</div>"}).join("");window.initNoysPersianDatePickers?.();}async function load(){try{rows=(await api("/admin/api/ads/campaigns")).campaigns||[];render();msg("کمپین‌ها از NOYS Core دریافت شدند.");}catch(e){msg(e.message);}}function edit(c){reset();$("ad-existing").value=c.campaign_id;$("ad-id").value=c.campaign_id;$("ad-id").disabled=true;[["advertiser","ad-brand"],["title","ad-title"],["eyebrow","ad-eyebrow"],["description","ad-desc"],["cta","ad-cta"],["label","ad-label"],["target_url","ad-url"],["start_date","ad-start"],["end_date","ad-end"],["priority","ad-priority"],["total_impression_cap","ad-cap"],["daily_impression_cap","ad-daycap"],["notes","ad-notes"]].forEach(x=>$(x[1]).value=c[x[0]]??"");$("ad-active").checked=!!c.active;(c.placements||[]).forEach(p=>{$("ad-on-"+p.placement_id).checked=!!p.enabled;$("ad-url-"+p.placement_id).value=p.asset_id?"":p.image_url||"";$("ad-asset-"+p.placement_id).value=p.asset_id||"";$("ad-alt-"+p.placement_id).value=p.image_alt||"";$("ad-start-"+p.placement_id).value=p.start_date||"";$("ad-end-"+p.placement_id).value=p.end_date||"";});$("ad-editor").hidden=false;window.initNoysPersianDatePickers?.();}function fileData(f){if(f.size>650000)throw Error("حجم هر تصویر باید کمتر از ۶۵۰ کیلوبایت باشد.");return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(",")[1]);r.onerror=()=>no(Error("خواندن تصویر ناموفق بود"));r.readAsDataURL(f);});}$("ad-search").oninput=render;const openNewCampaign=()=>{reset();$("ad-editor").hidden=false;$("ad-editor").scrollIntoView({behavior:"smooth",block:"start"});};$("ad-new").onclick=openNewCampaign;$("ad-new-top").onclick=openNewCampaign;$("ad-close").onclick=()=>$("ad-editor").hidden=true;$("ad-placement-list").onclick=async e=>{const row=e.target.closest("[data-place-row]");if(!row)return;const toggle=e.target.closest("[data-place-toggle]"),save=e.target.closest("[data-place-save]");if(!toggle&&!save)return;const body={campaign_id:row.dataset.campaign,placement_id:row.dataset.placement,enabled:toggle?toggle.dataset.enabled==="true":!!rows.find(c=>c.campaign_id===row.dataset.campaign)?.placements?.find(p=>p.placement_id===row.dataset.placement)?.enabled,start_date:row.querySelector("[data-place-start]").value,end_date:row.querySelector("[data-place-end]").value};try{await api("/admin/api/ads/placements",{method:"POST",body:JSON.stringify(body)});msg("تنظیم جایگاه ذخیره شد.");await load();}catch(x){msg(x.message);}};$("ad-list").onclick=async e=>{const a=e.target.closest("[data-edit]"),b=e.target.closest("[data-toggle]");if(a){const c=rows.find(x=>x.campaign_id===a.dataset.edit);if(c)edit(c);}if(b){try{await api("/admin/api/ads/campaigns/"+b.dataset.toggle+"/status",{method:"POST",body:JSON.stringify({active:b.dataset.active==="true"})});await load();}catch(x){msg(x.message);}}};$("ad-form").onsubmit=async e=>{e.preventDefault();const btn=$("ad-save");btn.disabled=true;try{const placements=[];for(const s of slots){const f=$("ad-file-"+s.id).files[0];placements.push({placement_id:s.id,enabled:$("ad-on-"+s.id).checked,start_date:$("ad-start-"+s.id).value,end_date:$("ad-end-"+s.id).value,image_url:$("ad-url-"+s.id).value,image_base64:f?await fileData(f):"",image_mime:f?f.type:"",image_alt:$("ad-alt-"+s.id).value});}const v={campaign_id:$("ad-existing").value||$("ad-id").value,advertiser:$("ad-brand").value,title:$("ad-title").value,eyebrow:$("ad-eyebrow").value,description:$("ad-desc").value,cta:$("ad-cta").value,label:$("ad-label").value,target_url:$("ad-url").value,start_date:$("ad-start").value,end_date:$("ad-end").value,priority:$("ad-priority").value,total_impression_cap:$("ad-cap").value,daily_impression_cap:$("ad-daycap").value,notes:$("ad-notes").value,active:$("ad-active").checked,placements};await api("/admin/api/ads/campaigns",{method:"POST",body:JSON.stringify(v)});msg("کمپین ذخیره شد.");$("ad-editor").hidden=true;await load();}catch(x){msg(x.message);}finally{btn.disabled=false;}};$("ad-id").oninput=e=>{if(!$("ad-existing").value)e.target.value=e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g,"");};reset();load();})();</script>';
  const cleanAdsHtml = ADS_HTML.replace(/<section class="section">[\s\S]*?<h2>کمپین‌ها<\/h2>[\s\S]*?<\/section>/, "").replace(/<section class="section card">[\s\S]*?<h2>عملکرد جایگاه‌ها<\/h2>[\s\S]*?<\/section>/, "").replace(/<p class="footnote">وضعیت کمپین از Front Matter فایل‌ها خوانده خواهد شد[\s\S]*?<\/p>/, "");
  return applyAdminTheme(cleanAdsHtml.replace(/<nav class="nav">[\s\S]*?<\/nav>/, ADMIN_NAV).replace('<div class="footnote"><a href="/admin/api/logout"', managerMarkup + '<div class="footnote"><a href="/admin/api/logout"').replace("</body>", managerScript + script + adminNotificationScript() + "</body>"));
}


const ADMIN_NAV = "<nav class=\"nav\"><span class=\"nav-title\">مدیریت</span><a href=\"/admin/\"><span class=\"ico\">▦</span><span>نمای کلی</span></a><a href=\"/admin/ads/\"><span class=\"ico\">▣</span><span>تبلیغات</span></a><a href=\"/admin/content/\"><span class=\"ico\">◉</span><span>محتوا</span></a><a href=\"/admin/editorial-boxes/\"><span class=\"ico\">✦</span><span>پرسش‌ها و کوتاه‌نوشت‌ها</span></a><a href=\"/admin/series/\"><span class=\"ico\">▤</span><span>پرونده‌ها</span></a><a href=\"/admin/podcast/\"><span class=\"ico\">♫</span><span>پادکست</span></a><a href=\"/admin/sources/\"><span class=\"ico\">↗</span><span>منابع ورودی</span></a><a href=\"/admin/comments/\"><span class=\"ico\">✎</span><span>دیدگاه‌ها</span></a><a href=\"/admin/publishing/\"><span class=\"ico\">➤</span><span>انتشار تلگرام</span></a><a href=\"/admin/calendar/\"><span class=\"ico\">▦</span><span>تقویم انتشار</span></a><a href=\"/admin/queue/\"><span class=\"ico\">☷</span><span>صف انتشار</span></a><a href=\"/admin/substack/\"><span class=\"ico\">✎</span><span>Substack</span></a><a href=\"/admin/health/\"><span class=\"ico\">♥</span><span>سلامت سرویس‌ها</span></a><a href=\"/admin/backup/\"><span class=\"ico\">⇩</span><span>بکاپ دیتابیس</span></a><a href=\"/admin/requests/\"><span class=\"ico\">✉</span><span>صندوق درخواست‌ها</span><span class=\"nav-badge\" data-notification=\"requests\" hidden></span></a><a href=\"/admin/social/\"><span class=\"ico\">◎</span><span>شبکه‌های اجتماعی</span></a><a href=\"/admin/chat/\"><span class=\"ico\">☏</span><span>چت فوری</span><span class=\"nav-badge\" data-notification=\"chat\" hidden></span></a></nav>";

function adminNotificationScript() {
  return `<style>.nav a{position:relative}.nav-badge{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 5px;margin-inline-start:auto;border:1px solid rgba(255,242,0,.42);border-radius:999px;background:rgba(255,242,0,.13);color:#fff200;font:700 10px/1 Vazirmatn,'Tahoma',sans-serif;font-variant-numeric:tabular-nums}</style><script>(()=>{const links={chat:document.querySelector('[data-notification="chat"]'),requests:document.querySelector('[data-notification="requests"]')};let busy=false;function paint(key,count){const el=links[key];if(!el)return;const n=Math.max(0,Number(count)||0);el.hidden=!n;el.textContent=n>99?'۹۹+':new Intl.NumberFormat('fa-IR').format(n);el.setAttribute('aria-label',n+' مورد خوانده‌نشده')}async function refresh(){if(busy||document.visibilityState==='hidden')return;busy=true;try{const r=await fetch('/admin/api/notifications',{credentials:'same-origin',cache:'no-store'});if(r.status===401)return;if(!r.ok)throw Error('notifications unavailable');const d=await r.json();paint('chat',d.chat_unread);paint('requests',d.requests_unread)}catch(_){}finally{busy=false}}async function mark(section){try{await fetch('/admin/api/notifications/read',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({section}),cache:'no-store'});refresh()}catch(_){}}const path=location.pathname.endsWith('/')?location.pathname.slice(0,-1):location.pathname;if(path==='/admin/chat')mark('chat');refresh();setInterval(refresh,12000);document.addEventListener('visibilitychange',refresh);})();</script>`;
}

function adminSectionPage(title, subtitle, content, script) {
  const main = '<main class="main"><header class="top"><div><div class="eyebrow">NOYS / ANALYTICS</div><h1>' + title + '</h1><div class="sub">' + subtitle + '</div></div><div class="actions"><a class="pill" href="/admin/">بازگشت به نمای کلی</a><span class="pill" id="section-updated">در حال دریافت گزارش…</span></div></header>' + content + '</main>';
  let page = DASHBOARD_HTML
    .replace(/<nav class="nav">[\s\S]*?<\/nav>/, ADMIN_NAV)
    .replace(/<main class="main">[\s\S]*?<\/main>/, main);
  return html(applyAdminTheme(page.replace('</body>', script + adminNotificationScript() + '</body>')));
}

function telegramQueueDestinationLabel(type) {
  if (type === "both") return "کانال و گروه";
  return type === "channel" ? "کانال" : "گروه";
}

function telegramQueueDashboard() {
  const content = '<div class="notice" id="queue-notice">در حال دریافت وضعیت صف انتشار…</div><section class="grid" id="queue-metrics"><article class="card"><div class="metric-top"><span>کل سوابق</span></div><div class="metric" id="queue-total">—</div><div class="sub">کانال و گروه</div></article><article class="card"><div class="metric-top"><span>در انتظار</span></div><div class="metric" id="queue-pending">—</div><div class="sub">منتظر ارسال</div></article><article class="card"><div class="metric-top"><span>ناموفق</span></div><div class="metric" id="queue-failed">—</div><div class="sub">نیازمند پیگیری</div></article><article class="card"><div class="metric-top"><span>ارسال موفق</span></div><div class="metric" id="queue-sent">—</div><div class="sub">ثبت‌شده در کانال و گروه</div></article></section><section class="section card"><div class="section-head"><h2>مقاله‌های در صف انتشار خودکار</h2><span class="sub">زمان پیش‌بینی‌شده · ساعت تهران</span></div><p class="footnote" id="queue-upcoming-note">شنبه، دوشنبه و چهارشنبه؛ حداکثر دو مقاله برای هر مقصد در روز، ساعت ۱۸ تا ۱۸:۳۰ تهران. این فهرست پیش‌بینی است؛ ارسال واقعی فقط در سوابق تلگرام تأیید می‌شود.</p><div class="table-wrap"><table><thead><tr><th>مقاله</th><th>مقصد</th><th>وضعیت</th><th>زمان پیش‌بینی‌شده</th></tr></thead><tbody id="queue-upcoming-rows"><tr><td colspan="4">در انتظار داده…</td></tr></tbody></table></div></section><section class="section card"><div class="section-head"><h2>سوابق انتشار</h2><button class="btn" id="queue-refresh" type="button">به‌روزرسانی</button></div><div class="table-wrap"><table><thead><tr><th>مقصد</th><th>مقاله</th><th>وضعیت</th><th>تلاش</th><th>آخرین تغییر</th><th>آخرین خطا</th><th>اقدام</th></tr></thead><tbody id="queue-rows"><tr><td colspan="6">در انتظار داده…</td></tr></tbody></table></div></section>';
  const script = '<script>(()=>{const telegramQueueDestinationLabel=type=>type==="both"?"کانال و گروه":type==="channel"?"کانال":"گروه";const n=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));const labels={baseline:"از صف خارج‌شده / آرشیو",pending:"در انتظار",sending:"در حال ارسال",sent:"ارسال‌شده",failed:"ناموفق",deferred:"در انتظار نوبت روزانه"};const upcomingLabels={...labels,pending:"نوبت پیش‌بینی‌شده"};const body=document.getElementById("queue-rows"),upcomingBody=document.getElementById("queue-upcoming-rows"),notice=document.getElementById("queue-notice");async function load(){notice.textContent="در حال دریافت سوابق انتشار…";try{const r=await fetch("/admin/api/telegram/queue",{credentials:"same-origin",cache:"no-store",headers:{"accept":"application/json"}});const contentType=r.headers.get("content-type")||"";const responseText=await r.text();let d;try{d=JSON.parse(responseText)}catch{const kind=contentType.includes("text/html")||/^\s*<!doctype html|^\s*<html/i.test(responseText)?"HTML":"غیر JSON";throw Error("پاسخ API صف انتشار "+kind+" برگرداند (HTTP "+r.status+"؛ "+(contentType||"بدون Content-Type")+"). نشست ورود یا پاسخ Worker را بررسی کنید.")}if(!r.ok)throw Error(d.error||("دریافت صف انتشار ناموفق بود · HTTP "+r.status+(d.error_code?" · Cloudflare "+d.error_code:"")));const counts=d.counts||[];const total=counts.reduce((a,x)=>a+Number(x.total||0),0);const count=status=>counts.filter(x=>x.status===status).reduce((a,x)=>a+Number(x.total||0),0);document.getElementById("queue-total").textContent=n(total);document.getElementById("queue-pending").textContent=n(count("pending")+count("sending"));document.getElementById("queue-failed").textContent=n(count("failed"));document.getElementById("queue-sent").textContent=n(count("sent"));const forecastNote=document.getElementById("queue-upcoming-note");upcomingBody.replaceChildren();if(!d.schedule?.enabled){forecastNote.textContent="انتشار خودکار تلگرام غیرفعال است؛ فقط ارسال دستی کار می‌کند."}else if(d.upcoming_error){forecastNote.textContent="برآورد زمان‌بندی انجام نشد: "+d.upcoming_error}else if(!(d.upcoming||[]).length){forecastNote.textContent="در حال حاضر مقاله تازه‌ای برای انتشار خودکار در صف پیش‌بینی‌شده نیست؛ اگر اولین اجرای هر مقصد باشد، ابتدا آرشیو موجود فقط به‌عنوان مبنا ثبت می‌شود."}else{forecastNote.textContent="برآورد بر اساس شنبه، دوشنبه و چهارشنبه؛ حداکثر دو مقاله برای هر مقصد در هر روز، در بازه ۱۸:۰۰ تا ۱۸:۳۰ تهران است. قدیمی‌ترها زودتر نوبت می‌گیرند. این فهرست پیش‌بینی است؛ ارسال واقعی فقط با وضعیت «ارسال‌شده» در سوابق تلگرام تأیید می‌شود."}for(const item of d.upcoming||[]){const tr=document.createElement("tr");const values=[item.title,telegramQueueDestinationLabel(item.destination_type),upcomingLabels[item.status]||item.status,item.scheduled_at?new Date(item.scheduled_at*1000).toLocaleString("fa-IR",{timeZone:"Asia/Tehran"}):"در حال ارسال"];values.forEach((value,index)=>{const td=document.createElement("td");if(index===0&&item.url){const a=document.createElement("a");a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=String(value);td.appendChild(a)}else td.textContent=String(value);tr.appendChild(td)});upcomingBody.appendChild(tr)}if(!upcomingBody.children.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.textContent="مقاله‌ای برای نمایش وجود ندارد.";tr.appendChild(td);upcomingBody.appendChild(tr)}body.replaceChildren();for(const item of d.items||[]){const tr=document.createElement("tr");const cells=[telegramQueueDestinationLabel(item.destination_type),item.entry_title||item.entry_url,labels[item.status]||item.status,n(item.attempts),item.updated_at?new Date(Number(item.updated_at)*1000).toLocaleString("fa-IR"):"—",item.last_error||"—"];cells.forEach((value,index)=>{const td=document.createElement("td");if(index===1&&item.entry_url&&String(item.entry_url).startsWith("https://noysdc.ir/")){const a=document.createElement("a");a.href=item.entry_url;a.target="_blank";a.rel="noopener";a.textContent=String(value);td.appendChild(a)}else{td.textContent=String(value)}tr.appendChild(td)});const action=document.createElement("td");if(["pending","failed"].includes(item.status)){const remove=document.createElement("button");remove.type="button";remove.className="btn";remove.textContent="خارج‌کردن از صف";remove.addEventListener("click",async()=>{if(!confirm("این مورد از صف انتشار خودکار خارج شود؟ خود صفحه سایت حذف نمی‌شود."))return;remove.disabled=true;try{const response=await fetch("/admin/api/telegram/queue/remove",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({id:item.id})});const result=await response.json();if(!response.ok)throw Error(result.error||"خارج‌کردن از صف ناموفق بود");notice.textContent="مورد با موفقیت از صف انتشار خودکار خارج شد.";await load()}catch(error){notice.textContent=error.message;remove.disabled=false}});action.appendChild(remove)}if(["sent","pending","failed","baseline"].includes(item.status)){const publish=document.createElement("a");publish.className="btn";publish.style.marginTop="5px";publish.href="/admin/publishing/?url="+encodeURIComponent(item.entry_url)+"&destination="+encodeURIComponent(item.destination_type)+(item.status==="sent"?"&resend=1":"");publish.textContent=item.status==="sent"?"ارسال مجدد":"ارسال خارج از نوبت";action.appendChild(publish)}if(!action.children.length)action.textContent=item.status==="baseline"?"خارج‌شده":"—";tr.appendChild(action);body.appendChild(tr)}if(!body.children.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=7;td.textContent="هنوز سابقه‌ای برای انتشار ثبت نشده است.";tr.appendChild(td);body.appendChild(tr)}notice.textContent="گزارش زنده صف انتشار · "+n(total)+" سابقه · به‌روزرسانی "+new Date(d.updated_at*1000).toLocaleTimeString("fa-IR");document.getElementById("section-updated").textContent="به‌روزرسانی: "+new Date(d.updated_at*1000).toLocaleTimeString("fa-IR")}catch(e){notice.textContent="خطا در دریافت صف انتشار: "+e.message}}document.getElementById("queue-refresh").addEventListener("click",load);load()})();</script>';
  return adminSectionPage("صف انتشار تلگرام", "پیگیری جداگانه وضعیت ارسال مقاله‌ها به کانال و گروه", content, script);
}
function publicationCalendarDashboard() {
  const content = '<div class="notice" id="calendar-notice">در حال دریافت برنامه انتشار…</div><section class="section card"><div class="section-head"><div><h2>پیش‌بینی انتشار خودکار تلگرام</h2><span class="sub">مقاله‌های تازه‌ای که طبق برنامه نوبت انتشار می‌گیرند · ساعت تهران</span></div><a class="btn" href="/admin/publishing/">ارسال دستی تلگرام</a></div><p class="footnote" id="calendar-telegram-note">زمان‌ها پیش‌بینی هستند و به فعال‌بودن Cron، سلامت Worker و دسترسی ربات وابسته‌اند.</p><div class="table-wrap"><table><thead><tr><th>محتوا</th><th>مقصد</th><th>وضعیت</th><th>روز و ساعت پیش‌بینی‌شده</th><th>اقدام</th></tr></thead><tbody id="calendar-telegram-rows"><tr><td colspan="5">در انتظار داده…</td></tr></tbody></table></div></section><section class="section card"><div class="section-head"><div><h2>زمان‌بندی‌های ثبت‌شده در صف انتشار</h2><span class="sub">مواردی که برایشان تاریخ و ساعت مشخص کرده‌ای</span></div><a class="btn" href="/admin/queue/">مدیریت صف انتشار</a></div><div class="table-wrap"><table><thead><tr><th>محتوا</th><th>مقصد</th><th>وضعیت</th><th>روز و ساعت ثبت‌شده</th><th>اقدام</th></tr></thead><tbody id="calendar-distribution-rows"><tr><td colspan="5">در انتظار داده…</td></tr></tbody></table></div></section><section class="section card"><div class="section-head"><h2>مواردی که هنوز زمان ندارند</h2><span class="sub">پیش‌نویس‌ها و موارد تأییدشده بدون زمان مشخص</span></div><div class="table-wrap"><table><thead><tr><th>محتوا</th><th>مقصد</th><th>وضعیت</th><th>تعیین زمان</th><th>ارسال</th></tr></thead><tbody id="calendar-unscheduled-rows"><tr><td colspan="5">در انتظار داده…</td></tr></tbody></table></div></section>';
  const script = '<script>(()=>{const $=id=>document.getElementById(id),fa=v=>new Intl.NumberFormat("fa-IR").format(Number(v||0));const platforms={telegram:"تلگرام",threads:"Threads",x:"X",instagram:"Instagram",substack:"Substack",newsletter:"خبرنامه"};const statuses={pending:"در انتظار تأیید",approved:"تأییدشده",copied:"کپی‌شده",scheduled:"زمان‌بندی‌شده",published:"منتشرشده",failed:"ناموفق",sent:"ارسال‌شده",sending:"در حال ارسال"};const dateTime=(epoch,tz)=>epoch?new Date(Number(epoch)*1000).toLocaleString("fa-IR",{timeZone:tz||"Asia/Tehran",dateStyle:"full",timeStyle:"short"}):"زمان هنوز تعیین نشده";function cell(row,value){const td=document.createElement("td");td.textContent=String(value??"—");row.appendChild(td)}function linkCell(row,title,url){const td=document.createElement("td");if(url){const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=title||url;td.appendChild(a)}else td.textContent=title||"—";row.appendChild(td)}function empty(body,message){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent=message;tr.appendChild(td);body.appendChild(tr)}function actionCell(row,url,destination="both",resend=false,label="ارسال خارج از نوبت"){const td=document.createElement("td");if(!url){td.textContent="—";row.appendChild(td);return}const a=document.createElement("a");a.className="btn";a.href="/admin/publishing/?url="+encodeURIComponent(url)+"&destination="+encodeURIComponent(destination)+(resend?"&resend=1":"");a.textContent=label;td.appendChild(a);row.appendChild(td)}async function load(){ $("calendar-notice").textContent="در حال دریافت پیش‌بینی تلگرام و زمان‌بندی‌های صف انتشار…";try{const [telegram,distribution]=await Promise.all([fetch("/admin/api/telegram/queue",{credentials:"same-origin",cache:"no-store"}),fetch("/admin/api/distribution/queue",{credentials:"same-origin",cache:"no-store"})]);const t=await telegram.json(),d=await distribution.json();if(!telegram.ok)throw Error(t.error||"گزارش تلگرام دریافت نشد");if(!distribution.ok)throw Error(d.error||"صف انتشار دریافت نشد");const tb=$("calendar-telegram-rows");tb.replaceChildren();if(!t.schedule?.enabled){$("calendar-telegram-note").textContent="انتشار خودکار تلگرام غیرفعال است؛ برنامه آینده‌ای برای ارسال خودکار محاسبه نمی‌شود."}else if(t.upcoming_error){$("calendar-telegram-note").textContent="محاسبه پیش‌بینی تلگرام با خطا روبه‌رو شد: "+t.upcoming_error}else if(!(t.upcoming||[]).length){$("calendar-telegram-note").textContent="در حال حاضر مقاله تازه‌ای برای پیش‌بینی نوبت وجود ندارد. مقاله‌های موجود در زمان راه‌اندازی اولیه فقط به‌عنوان آرشیو مبنا ثبت می‌شوند و خودکار بازنشر نمی‌شوند."}else{$("calendar-telegram-note").textContent="برنامه هفتگی: شنبه، دوشنبه و چهارشنبه حدود ساعت ۱۸ تا ۱۸:۳۰ تهران؛ فاصله حداقل ۲۴ ساعت بین مقاله‌ها. این‌ها نوبت‌های پیش‌بینی‌شده‌اند، نه تضمین ارسال."}for(const item of t.upcoming||[]){const tr=document.createElement("tr");linkCell(tr,item.title,item.url);cell(tr,item.destination_type==="channel"?"کانال":item.destination_type==="group"?"گروه":"کانال و گروه");cell(tr,statuses[item.status]||item.status);cell(tr,dateTime(item.scheduled_at,"Asia/Tehran"));actionCell(tr,item.url,item.destination_type||"both",false,"ارسال خارج از نوبت");tb.appendChild(tr)}if(!tb.children.length)empty(tb,"مقاله‌ای برای نمایش در پیش‌بینی فعلی وجود ندارد.");const items=d.items||[],scheduled=items.filter(x=>["pending","approved","copied","scheduled"].includes(x.status)&&Number(x.scheduled_at)>0).sort((a,b)=>a.scheduled_at-b.scheduled_at),unscheduled=items.filter(x=>["pending","approved","copied"].includes(x.status)&&!Number(x.scheduled_at));const db=$("calendar-distribution-rows");db.replaceChildren();for(const item of scheduled){const tr=document.createElement("tr");linkCell(tr,item.source_title,item.source_url);cell(tr,platforms[item.platform]||item.platform);cell(tr,statuses[item.status]||item.status);cell(tr,dateTime(item.scheduled_at));if(item.platform==="telegram")actionCell(tr,item.source_url,"both",false,"ارسال خارج از نوبت");else actionCell(tr,"");db.appendChild(tr)}if(!db.children.length)empty(db,"هنوز زمان‌بندی ثبت‌شده‌ای در صف انتشار وجود ندارد.");const ub=$("calendar-unscheduled-rows");ub.replaceChildren();for(const item of unscheduled){const tr=document.createElement("tr");linkCell(tr,item.source_title,item.source_url);cell(tr,platforms[item.platform]||item.platform);cell(tr,statuses[item.status]||item.status);const td=document.createElement("td"),a=document.createElement("a");a.href="/admin/queue/";a.textContent="تعیین زمان در صف";td.appendChild(a);tr.appendChild(td);if(item.platform==="telegram")actionCell(tr,item.source_url,"both",false,"ارسال خارج از نوبت");else actionCell(tr,"");ub.appendChild(tr)}if(!ub.children.length)empty(ub,"موردی بدون زمان در وضعیت انتظار یا تأیید وجود ندارد.");$("calendar-notice").textContent="تقویم به‌روزرسانی شد · "+fa((t.upcoming||[]).length)+" نوبت پیش‌بینی‌شده تلگرام · "+fa(scheduled.length)+" زمان‌بندی ثبت‌شده در صف انتشار · "+fa(unscheduled.length)+" مورد بدون زمان";$("section-updated").textContent="به‌روزرسانی: "+new Date().toLocaleTimeString("fa-IR")}catch(error){$("calendar-notice").textContent="خطا در دریافت تقویم انتشار: "+error.message}}load()})();</script>';
  return adminSectionPage("تقویم انتشار", "نمای یکپارچه نوبت‌های پیش‌بینی‌شده تلگرام و زمان‌بندی‌های ثبت‌شده برای سایر مقصدها", content, script);
}
function systemHealthDashboard() {
  const content = '<div class="notice" id="health-notice">در حال بررسی سرویس‌ها…</div><section class="section card"><div class="section-head"><h2>وضعیت اجزای اصلی</h2><button class="btn" id="health-refresh" type="button">بررسی دوباره</button></div><div class="grid" id="health-checks"></div></section><section class="section card"><div class="section-head"><h2>تنظیمات و اتصال تلگرام</h2></div><div class="grid" id="health-telegram"></div></section><p class="footnote">این صفحه فقط وضعیت را می‌خواند و هیچ تنظیم، webhook یا داده‌ای را تغییر نمی‌دهد.</p>';
  const script = '<script>(()=>{const notice=document.getElementById("health-notice");function card(label,ok,detail){const el=document.createElement("article");el.className="card";const head=document.createElement("div");head.className="metric-top";const title=document.createElement("span");title.textContent=label;head.appendChild(title);const state=document.createElement("div");state.className="metric";state.textContent=ok?"سالم":"نیازمند بررسی";state.style.fontSize="18px";const sub=document.createElement("div");sub.className="sub";sub.textContent=detail||"";el.append(head,state,sub);return el}async function load(){notice.textContent="در حال بررسی D1، webhook و دسترسی مقصدها…";try{const r=await fetch("/admin/api/health",{credentials:"same-origin",cache:"no-store",headers:{"accept":"application/json"}});const ct=r.headers.get("content-type")||"";if(!ct.includes("application/json"))throw Error("پاسخ سرویس JSON نیست (HTTP "+r.status+"). نشست ورود را بررسی کنید.");const d=await r.json();if(!r.ok)throw Error((d.error||"پاسخ ناموفق از سرویس سلامت")+" · HTTP "+r.status+(d.code?" · "+d.code:""));const checks=document.getElementById("health-checks"),telegram=document.getElementById("health-telegram");checks.replaceChildren();telegram.replaceChildren();for(const x of d.checks||[])checks.appendChild(card(x.label,x.ok,x.error||"اتصال و جدول در دسترس است"));for(const x of d.telegram||[])telegram.appendChild(card(x.label,x.ok,x.detail||""));notice.textContent=(d.overall_ok?"همه بررسی‌های ضروری موفق بودند.":"برخی بررسی‌ها نیازمند پیگیری‌اند.")+" · آخرین بررسی: "+new Date(d.updated_at*1000).toLocaleTimeString("fa-IR");document.getElementById("section-updated").textContent="به‌روزرسانی: "+new Date(d.updated_at*1000).toLocaleTimeString("fa-IR")}catch(e){notice.textContent="خطا در بررسی سلامت: "+e.message}}document.getElementById("health-refresh").addEventListener("click",load);load()})();</script>';
  return adminSectionPage("سلامت سرویس‌ها", "بررسی فقط‌خواندنی Worker، دیتابیس، webhook و دسترسی ربات", content, script);
}

function telegramTehranDate(epochSeconds = Math.floor(Date.now() / 1000)) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(Number(epochSeconds) * 1000));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}
// Admin preview only (the publisher does not use these helpers).
// Tehran is a fixed UTC+03:30 offset, so this needs no Intl calls. Stepping through
// five-minute slots with Intl exceeded the Worker CPU limit once several articles were queued.
const TELEGRAM_TEHRAN_OFFSET_SECONDS = 12600;
function telegramPreviewTehranDate(epochSeconds) {
  return new Date((Number(epochSeconds) + TELEGRAM_TEHRAN_OFFSET_SECONDS) * 1000).toISOString().slice(0, 10);
}
function nextTelegramArticleSlot(afterEpoch) {
  const threshold = Math.max(0, Number(afterEpoch || 0));
  const firstDay = Math.floor((threshold + TELEGRAM_TEHRAN_OFFSET_SECONDS) / 86400);
  // Both daily articles share the 18:00 Tehran batch time. The 18:15/18:30
  // Cron runs are recovery checks, not additional publication slots.
  for (let day = firstDay; day <= firstDay + 14; day++) {
    const windowStart = day * 86400 - TELEGRAM_TEHRAN_OFFSET_SECONDS + 18 * 3600;
    const windowEnd = windowStart + 1800;
    const weekday = new Date(day * 86400 * 1000).getUTCDay(); // 1 = Mon, 3 = Wed, 6 = Sat
    if ((weekday === 1 || weekday === 3 || weekday === 6) && windowEnd >= threshold) return windowStart;
  }
  return null;
}
function isTelegramAutoExcludedArticle(item) {
  if (!item || item.kind !== "article") return false;
  const url = String(item.url || "").replace(/\/$/, "");
  const title = String(item.title || "").normalize("NFC").replace(/[\s‌]+/g, " ").trim();
  return url === "https://noysdc.ir/about-me"
    || title.startsWith("سلب مسئولیت و درباره");
}
async function adminTelegramQueue(request, env) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { allow: "GET" });
  try {
    const [counts, recent] = await Promise.all([
      env.DB.prepare("SELECT destination_type,status,COUNT(*) AS total FROM telegram_publications GROUP BY destination_type,status ORDER BY destination_type,status").all(),
      env.DB.prepare("SELECT id,destination_type,entry_title,entry_url,status,attempts,last_error,created_at,updated_at,sent_at FROM telegram_publications ORDER BY updated_at DESC LIMIT 100").all()
    ]);
    const now = Math.floor(Date.now() / 1000);
    const upcoming = [];
    let upcoming_error = null;
    const destinations = [
      normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID) ? { id: normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID), type: "channel" } : null,
      normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID) ? { id: normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID), type: "group" } : null
    ].filter(Boolean);
    if (env.TELEGRAM_AUTO_PUBLISH === "true" && destinations.length) {
      try {
        const response = await fetch(ORIGIN + "/feed.xml", {
          headers: { "accept": "application/atom+xml, application/xml, text/xml", "user-agent": "NOYS-Telegram-Queue-Preview/1.0" },
          redirect: "manual",
          cache: "no-store"
        });
        if (!response.ok) throw new Error("فید سایت در دسترس نیست (HTTP " + response.status + ").");
        const feed = parseTelegramFeed(await response.text(), { metadataOnly: true });
        const destinationIds = destinations.map(destination => destination.id);
        const placeholders = destinationIds.map(() => "?").join(",");
        const [ledgerRows, sentArticleRows] = await Promise.all([
          env.DB.prepare(`SELECT destination_id,entry_key,status,updated_at FROM telegram_publications WHERE destination_id IN (${placeholders}) ORDER BY updated_at DESC LIMIT 1000`).bind(...destinationIds).all(),
          env.DB.prepare(`SELECT destination_id,entry_key,sent_at FROM telegram_publications WHERE destination_id IN (${placeholders}) AND entry_kind='article' AND status='sent'`).bind(...destinationIds).all()
        ]);
        const knownByDestination = new Map(destinations.map(destination => [destination.id, new Map()]));
        for (const row of ledgerRows.results || []) {
          knownByDestination.get(row.destination_id)?.set(row.entry_key, row);
        }
        // Do not forecast until every configured destination has an initialized ledger.
        if (destinations.every(destination => knownByDestination.get(destination.id).size > 0)) {
          const sentByEntry = new Map();
          for (const row of sentArticleRows.results || []) {
            const sentAt = Number(row.sent_at || 0);
            if (sentAt) sentByEntry.set(row.entry_key, Math.max(sentAt, sentByEntry.get(row.entry_key) || 0));
          }
          let cursor = now;
          let forecastDay = telegramPreviewTehranDate(now);
          let forecastDayCount = [...sentByEntry.values()].filter(sentAt => telegramPreviewTehranDate(sentAt) === forecastDay).length;
          const articles = feed.filter(item => item.kind === "article" && !isTelegramAutoExcludedArticle(item)).slice().reverse();
          for (const item of articles) {
            const destinationRows = destinations.map(destination => ({
              destination,
              row: knownByDestination.get(destination.id).get(item.key)
            }));
            const statuses = destinationRows.map(({ row }) => row?.status || "pending");
            if (statuses.every(status => status === "sent" || status === "baseline")) continue;
            const inProgress = destinationRows.some(({ row }) => row?.status === "sending" && Number(row.updated_at || 0) > now - 900);
            if (inProgress) {
              upcoming.push({
                title: item.title, url: item.url,
                destination_type: destinations.length > 1 ? "both" : destinations[0].type,
                destination_statuses: destinationRows.map(({ destination, row }) => ({ type: destination.type, status: row?.status || "pending" })),
                status: "sending", scheduled_at: null, forecast: true
              });
              continue;
            }
            let scheduledAt = nextTelegramArticleSlot(cursor);
            if (scheduledAt) {
              let scheduledDay = telegramPreviewTehranDate(scheduledAt);
              if (scheduledDay === forecastDay && forecastDayCount >= 2) {
                const endOfDailyWindow = Math.floor(Date.parse(forecastDay + "T18:30:00+03:30") / 1000);
                // Move strictly beyond today's recovery window: 18:30 is a
                // check/retry, never a third article slot.
                scheduledAt = nextTelegramArticleSlot(endOfDailyWindow + 1);
                scheduledDay = scheduledAt ? telegramPreviewTehranDate(scheduledAt) : forecastDay;
              }
              if (scheduledDay !== forecastDay) {
                forecastDay = scheduledDay;
                forecastDayCount = 0;
              }
              forecastDayCount++;
              cursor = scheduledAt;
            }
            const anySent = statuses.includes("sent");
            const status = anySent ? "partial" : statuses.includes("failed") ? "failed" : "pending";
            upcoming.push({
              title: item.title,
              url: item.url,
              destination_type: destinations.length > 1 ? "both" : destinations[0].type,
              destination_statuses: destinationRows.map(({ destination, row }) => ({ type: destination.type, status: row?.status || "pending" })),
              status,
              scheduled_at: scheduledAt,
              forecast: true
            });
          }
        }
      } catch (error) {
        upcoming_error = String(error?.message || error).slice(0, 220);
      }
    }
    upcoming.sort((a, b) => {
      const at = Number(a.scheduled_at || Number.MAX_SAFE_INTEGER);
      const bt = Number(b.scheduled_at || Number.MAX_SAFE_INTEGER);
      return at - bt || a.destination_type.localeCompare(b.destination_type);
    });
    return json({
      updated_at: now,
      counts: counts.results || [],
      items: recent.results || [],
      upcoming,
      upcoming_error,
      schedule: {
        enabled: env.TELEGRAM_AUTO_PUBLISH === "true",
        timezone: "Asia/Tehran",
        allowed_days: ["شنبه", "دوشنبه", "چهارشنبه"],
        window: "18:00–18:30",
        daily_article_limit: 2,
        cron_interval_minutes: 5
      }
    }, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error("NOYS admin Telegram queue failed", String(error));
    return json({
      error: "صف انتشار تلگرام در دسترس نیست. خواندن سوابق از D1 ناموفق بود: " + String(error?.message || error).slice(0, 160),
      code: "TELEGRAM_LEDGER_READ_FAILED"
    }, 503, { "cache-control": "no-store" });
  }
}
async function healthTelegramApiRequest(env, method, payload) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, error: "توکن ربات تنظیم نشده است", status: null };
  let response;
  try {
    response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    return { ok: false, error: String(error?.message || error).slice(0, 300), status: null };
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok) {
    return { ok: false, error: String(result?.description || "Telegram API error").slice(0, 300), status: response.status };
  }
  return { ok: true, result: result.result || true, status: response.status };
}

async function healthTelegramDestination(env, dest) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, error: "توکن ربات تنظیم نشده است." };
  const chat = await healthTelegramApiRequest(env, "getChat", { chat_id: dest.id });
  if (!chat.ok) return { ok: false, error: "getChat: " + chat.error };
  const expectedTypeOk = dest.type === "channel"
    ? chat.result?.type === "channel"
    : ["group", "supergroup"].includes(chat.result?.type);
  if (!expectedTypeOk) {
    return { ok: false, title: chat.result?.title || "", error: "نوع مقصد با تنظیم کانال/گروه مطابقت ندارد." };
  }
  const me = await healthTelegramApiRequest(env, "getMe", {});
  if (!me.ok) return { ok: false, title: chat.result?.title || "", error: "getMe: " + me.error };
  const member = await healthTelegramApiRequest(env, "getChatMember", { chat_id: dest.id, user_id: me.result.id });
  if (!member.ok) return { ok: false, title: chat.result?.title || "", error: "getChatMember: " + member.error };
  const status = member.result?.status || "unknown";
  const canPost = dest.type === "channel"
    ? status === "creator" || (status === "administrator" && member.result?.can_post_messages === true)
    : ["member", "administrator", "creator"].includes(status) || (status === "restricted" && member.result?.can_send_messages === true);
  const canDelete = dest.type !== "group" || status === "creator" || (status === "administrator" && member.result?.can_delete_messages === true);
  const ok = canPost && canDelete;
  const error = !canPost
    ? (dest.type === "channel" ? "ربات مدیر کانال نیست یا اجازه انتشار پیام ندارد." : "ربات عضو فعال گروه نیست یا اجازه ارسال پیام ندارد.")
    : (!canDelete ? "ربات باید در گروه اجازه حذف پیام‌ها داشته باشد تا ضداسپم فعال شود." : "");
  return { ok, title: chat.result?.title || chat.result?.username || "", bot_status: status, can_delete_messages: canDelete, error };
}

async function adminSystemHealth(request, env) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { allow: "GET" });
  const tableChecks = [
    ["دیدگاه‌ها", "SELECT 1 FROM comments LIMIT 1"],
    ["صندوق درخواست‌ها", "SELECT 1 FROM contact_requests LIMIT 1"],
    ["بازدیدها", "SELECT 1 FROM page_views LIMIT 1"],
    ["رویدادهای تحلیلی", "SELECT 1 FROM events LIMIT 1"],
    ["سوابق عملیات تلگرام", "SELECT 1 FROM telegram_admin_audit LIMIT 1"],
    ["سوابق انتشار تلگرام", "SELECT 1 FROM telegram_publications LIMIT 1"],
    ["سامانه ضداسپم گروه", "SELECT 1 FROM telegram_group_moderation LIMIT 1"],
    ["پیش‌نویس‌های Substack", "SELECT 1 FROM substack_drafts LIMIT 1"],
    ["نشست‌های مدیریت", "SELECT 1 FROM admin_sessions LIMIT 1"]
  ];
  const checks = await Promise.all(tableChecks.map(async ([label, sql]) => {
    try { await env.DB.prepare(sql).first(); return { label, ok: true, error: "" }; }
    catch (error) { return { label, ok: false, error: String(error?.message || "جدول در دسترس نیست").slice(0, 180) }; }
  }));
  const telegram = [];
  const configured = [
    ["توکن ربات", !!env.TELEGRAM_BOT_TOKEN],
    ["شناسه چت مدیر", !!env.TELEGRAM_CHAT_ID],
    ["راز webhook", !!env.TELEGRAM_WEBHOOK_SECRET],
    ["کلید امضای دکمه‌ها", !!env.COMMENTS_ACTION_SECRET],
    ["شناسه کانال", !!normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID)],
    ["شناسه گروه", !!normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID)]
  ];
  for (const [label, ok] of configured) telegram.push({ label, ok, detail: ok ? "تنظیم شده" : "تنظیم نشده" });
  telegram.push({ label: "انتشار خودکار", ok: env.TELEGRAM_AUTO_PUBLISH === "true", detail: env.TELEGRAM_AUTO_PUBLISH === "true" ? "فعال" : "غیرفعال" });
  telegram.push({ label: "شناسه اختصاصی مدیر", ok: !!env.TELEGRAM_ADMIN_USER_ID, detail: env.TELEGRAM_ADMIN_USER_ID ? "ارسال لینک در گروه فقط برای این حساب مجاز است" : "تنظیم نشده؛ هیچ‌کس مجاز به ارسال لینک نخواهد بود" });
  if (env.TELEGRAM_BOT_TOKEN) {
    const webhook = await healthTelegramApiRequest(env, "getWebhookInfo", {});
    const expectedUrl = WORKER_ORIGIN + "/api/v1/telegram/webhook";
    const webhookOk = webhook.ok && webhook.result?.url === expectedUrl;
    telegram.push({ label: "Webhook تلگرام", ok: !!webhookOk, detail: webhookOk ? "نشانی webhook صحیح است · صف معوق: " + Number(webhook.result?.pending_update_count || 0) : webhook.error || (webhook.ok ? "نشانی webhook با آدرس مورد انتظار یکسان نیست" : "وضعیت webhook دریافت نشد") });
    for (const [label, id, type] of [["دسترسی کانال", normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID), "channel"], ["دسترسی گروه", normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID), "group"]]) {
      if (!id) { telegram.push({ label, ok: false, detail: "شناسه مقصد تنظیم نشده است" }); continue; }
      const result = await healthTelegramDestination(env, { id: normalizeTelegramDestinationId(id), type });
      telegram.push({ label, ok: !!result.ok, detail: [result.title, result.bot_status, result.error].filter(Boolean).join(" · ") || (result.ok ? "دسترسی تأیید شد" : "دسترسی تأیید نشد") });
    }
  } else {
    telegram.push({ label: "Webhook تلگرام", ok: false, detail: "توکن ربات تنظیم نشده است" });
    telegram.push({ label: "دسترسی کانال و گروه", ok: false, detail: "برای بررسی واقعی، توکن ربات لازم است" });
  }
  const requiredLabels = ["توکن ربات", "شناسه چت مدیر", "راز webhook", "کلید امضای دکمه‌ها", "شناسه کانال", "شناسه گروه", "شناسه اختصاصی مدیر", "Webhook تلگرام", "دسترسی کانال", "دسترسی گروه"];
  const overallOk = checks.every(x => x.ok) && telegram.filter(x => requiredLabels.includes(x.label)).every(x => x.ok);
  return json({ updated_at: Math.floor(Date.now()/1000), overall_ok: overallOk, checks, telegram }, 200, { "cache-control": "no-store" });
}

function publishingDashboard() {
  const content = '<div class="notice">ارسال دستی مستقل از زمان‌بندی خودکار است. می‌توانی مقاله را خارج از نوبت منتشر کنی یا برای مقصدی که قبلاً دریافت کرده، ارسال مجدد انجام بدهی. سابقه هر عملیات در همین صفحه نگه داشته می‌شود. <a href="/admin/calendar/">بازگشت به تقویم</a></div><section class="section card" id="telegram-article-picker"><div class="section-head"><h2>انتخاب مقاله از آرشیو NOYS</h2><button class="btn" id="telegram-articles-refresh" type="button">به‌روزرسانی فهرست</button></div><label for="telegram-article-search" class="muted">جست‌وجو در عنوان مقاله‌ها</label><input id="telegram-article-search" type="search" placeholder="عنوان مقاله را جست‌وجو کن…" autocomplete="off" style="display:block;width:100%;margin:8px 0;padding:11px;border:1px solid var(--line);border-radius:10px;color:var(--text);font:inherit"><label for="telegram-article-select" class="muted">مقاله‌های منتشرشده</label><div id="telegram-article-select" role="listbox" aria-label="فهرست مقاله‌های منتشرشده" style="display:block;width:100%;max-height:390px;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;margin:10px 0;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--panel);scrollbar-width:thin;scrollbar-color:var(--muted) var(--panel)"><div class="sub" style="padding:12px">در حال دریافت فهرست مقاله‌ها…</div></div><div class="sub" id="telegram-articles-count" role="status">فهرست از فید زنده سایت خوانده می‌شود.</div><div id="telegram-article-preview" style="display:none;align-items:center;gap:12px;margin-top:12px"><img id="telegram-article-image" alt="" style="width:88px;height:58px;object-fit:cover;border-radius:8px;border:1px solid var(--line)"><div class="sub" id="telegram-article-title"></div></div><p class="footnote">با انتخاب مقاله، لینک آن در فرم انتشار قرار می‌گیرد؛ ارسال فقط پس از فشردن دکمه «ارسال فوری» انجام می‌شود.</p></section><section class="section card"><div class="section-head"><h2>ارسال یک مقاله</h2><span class="sub">ارسال فوری · بدون انتظار برای Cron</span></div><label for="telegram-publish-url" class="muted">لینک مقاله یا اپیزود در سایت نویز (قابل ویرایش)</label><input id="telegram-publish-url" type="url" inputmode="url" placeholder="https://noysdc.ir/article/" autocomplete="url" required style="display:block;width:100%;margin:10px 0 14px;padding:12px;border:1px solid var(--line);border-radius:10px;color:var(--text);font:inherit"><fieldset style="border:1px solid var(--line);border-radius:10px;padding:10px;margin:12px 0"><legend class="muted">مقصد ارسال</legend><label style="display:inline-flex;gap:8px;align-items:center;margin:6px 14px 6px 0"><input id="telegram-target-channel" type="checkbox" checked> کانال</label><label style="display:inline-flex;gap:8px;align-items:center;margin:6px 0"><input id="telegram-target-group" type="checkbox" checked> گروه</label></fieldset><fieldset style="border:1px solid var(--line);border-radius:10px;padding:10px;margin:12px 0"><legend class="muted">ارسال مجدد (اختیاری)</legend><label style="display:inline-flex;gap:8px;align-items:center;margin:6px 14px 6px 0"><input id="telegram-force-resend-channel" type="checkbox"> حتی اگر قبلاً در کانال ارسال شده</label><label style="display:inline-flex;gap:8px;align-items:center;margin:6px 0"><input id="telegram-force-resend-group" type="checkbox"> حتی اگر قبلاً در گروه ارسال شده</label><p class="footnote">ارسال مجدد فقط برای مقصد انتخاب‌شده انجام می‌شود؛ سابقه عملیات قبلی حذف نمی‌شود.</p></fieldset><div class="actions"><button class="btn primary" id="telegram-publish-button" type="button">ارسال فوری</button></div><p id="telegram-publish-result" class="sub" role="status" aria-live="polite">مقصدها را انتخاب کن؛ اگر مقاله قبلاً ارسال شده، گزینه ارسال مجدد همان مقصد را فعال کن.</p></section><section class="section card"><div class="section-head"><h2>تاریخچه ارسال‌های دستی</h2><button class="btn" id="telegram-history-refresh" type="button">به‌روزرسانی</button></div><div class="table-wrap"><table><thead><tr><th>مقاله</th><th>نتیجه کانال</th><th>نتیجه گروه</th><th>زمان عملیات</th></tr></thead><tbody id="telegram-manual-history"><tr><td colspan="4">در حال دریافت سوابق…</td></tr></tbody></table></div></section>';
  const script = "<script>(()=>{const input=document.getElementById('telegram-publish-url');const button=document.getElementById('telegram-publish-button');const result=document.getElementById('telegram-publish-result');const channel=document.getElementById('telegram-target-channel'),group=document.getElementById('telegram-target-group');const forceChannel=document.getElementById('telegram-force-resend-channel'),forceGroup=document.getElementById('telegram-force-resend-group');const params=new URLSearchParams(location.search);const preset=params.get('url');if(preset)input.value=preset;const articleSearch=document.getElementById('telegram-article-search'),articleSelect=document.getElementById('telegram-article-select'),articleCount=document.getElementById('telegram-articles-count'),articlePreview=document.getElementById('telegram-article-preview'),articleImage=document.getElementById('telegram-article-image'),articleTitle=document.getElementById('telegram-article-title'),articleRefresh=document.getElementById('telegram-articles-refresh');let articleItems=[];function renderArticleOptions(){const query=articleSearch.value.trim().toLocaleLowerCase('fa');const filtered=articleItems.filter(item=>(item.title+' '+item.url).toLocaleLowerCase('fa').includes(query));const selected=input.value.trim();articleSelect.replaceChildren();articleCount.textContent=filtered.length+' مقاله از '+articleItems.length+' مقاله منتشرشده'+(query?' · نتیجه جست‌وجو':'');if(!filtered.length){const empty=document.createElement('div');empty.className='sub';empty.style.cssText='padding:14px 12px;text-align:center;line-height:2';empty.textContent=articleItems.length?'مقاله‌ای با این عبارت پیدا نشد.':'مقاله‌ای در فید سایت پیدا نشد.';articleSelect.appendChild(empty);return}for(const item of filtered){const option=document.createElement('button');option.type='button';option.setAttribute('role','option');option.setAttribute('aria-selected',String(item.url===selected));option.style.cssText='display:block;width:100%;min-height:48px;margin:0 0 7px;padding:10px 13px;border:1px solid '+(item.url===selected?'var(--yellow)':'var(--line)')+';border-radius:9px;background:'+(item.url===selected?'var(--panel2)':'transparent')+';color:var(--text);font:inherit;font-size:13px;line-height:1.9;text-align:right;white-space:normal;overflow-wrap:anywhere;cursor:pointer;transition:background .15s,border-color .15s';option.textContent=item.title;option.addEventListener('click',()=>{showArticle(item);renderArticleOptions()});articleSelect.appendChild(option)}}async function loadArticles(){articleRefresh.disabled=true;articleCount.textContent='در حال دریافت فهرست مقاله‌ها از سایت…';try{const response=await fetch('/admin/api/telegram/articles',{credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'فهرست مقاله‌ها دریافت نشد');articleItems=Array.isArray(data.items)?data.items:[];renderArticleOptions();if(preset){const found=articleItems.find(item=>item.url===preset);if(found){showArticle(found);renderArticleOptions()}}}catch(error){articleCount.textContent='خطا در دریافت فهرست: '+error.message;articleSelect.replaceChildren();const empty=document.createElement('div');empty.className='sub';empty.style.cssText='padding:14px 12px;text-align:center;line-height:2';empty.textContent='فهرست در دسترس نیست؛ می‌توانی لینک را دستی وارد کنی.';articleSelect.appendChild(empty)}finally{articleRefresh.disabled=false}}function showArticle(item){input.value=item.url;articleTitle.textContent=item.title;articlePreview.style.display='flex';if(item.image){articleImage.src=item.image;articleImage.style.display='block'}else{articleImage.removeAttribute('src');articleImage.style.display='none'}}articleSearch.addEventListener('input',renderArticleOptions);articleRefresh.addEventListener('click',loadArticles);loadArticles();const target=params.get('destination');if(target==='channel'){channel.checked=true;group.checked=false}else if(target==='group'){channel.checked=false;group.checked=true}else if(target==='both'){channel.checked=true;group.checked=true}if(params.get('resend')==='1'){if(target==='channel')forceChannel.checked=true;else if(target==='group')forceGroup.checked=true;else{forceChannel.checked=true;forceGroup.checked=true}}const labels={sent:'ارسال شد',failed:'ناموفق',partial:'ناقص',already_sent:'قبلاً ارسال شده',baseline:'بدون ارسال جدید',in_progress:'در حال ارسال',pending:'در انتظار'};button.addEventListener('click',async()=>{const url=input.value.trim(),destinations=[...(channel.checked?['channel']:[]),...(group.checked?['group']:[])],force_resend_destinations=[...(forceChannel.checked?['channel']:[]),...(forceGroup.checked?['group']:[])];if(!url){result.textContent='لینک مقاله را وارد کن.';input.focus();return}if(!destinations.length){result.textContent='حداقل یک مقصد را انتخاب کن.';return}if(force_resend_destinations.some(x=>!destinations.includes(x))){result.textContent='برای ارسال مجدد، همان مقصد باید انتخاب شده باشد.';return}if(force_resend_destinations.length&&!confirm('ارسال مجدد ممکن است پیام تکراری در تلگرام ایجاد کند. ادامه می‌دهی؟'))return;button.disabled=true;button.textContent='در حال ارسال…';result.textContent='در حال بررسی مقاله و ارسال به مقصدهای انتخاب‌شده…';try{const response=await fetch('/admin/api/telegram/publish',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({url,destinations,force_resend_destinations})});const data=await response.json();if(!response.ok)throw new Error(data.error||'ارسال انجام نشد.');const per=(data.destination_results||[]).map(x=>(x.type==='channel'?'کانال':'گروه')+': '+(labels[x.status]||x.status)+(x.error?' — '+x.error:''));result.textContent=(per.length?per.join(' | ')+' · ':'')+'موفق: '+data.sent+' · خطا: '+data.failed+' · قبلاً ارسال شده: '+data.already_sent;loadHistory()}catch(error){result.textContent='خطا: '+error.message}finally{button.disabled=false;button.textContent='ارسال فوری'}});async function loadHistory(){const body=document.getElementById('telegram-manual-history');body.replaceChildren();try{const response=await fetch('/admin/api/telegram/manual-history',{credentials:'same-origin',cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'سوابق دریافت نشد');for(const item of data.items||[]){const tr=document.createElement('tr'),link=document.createElement('td'),a=document.createElement('a');a.href=item.target_id||'#';a.textContent=item.title||item.target_id||'مقاله';a.target='_blank';a.rel='noopener noreferrer';link.appendChild(a);tr.appendChild(link);const details=item.details||{},destinations=details.destinations||[];for(const type of ['channel','group']){const td=document.createElement('td'),entry=destinations.find(x=>x.type===type);td.textContent=entry?(labels[entry.status]||entry.status)+(entry.error?' · '+entry.error:''):'—';tr.appendChild(td)}const time=document.createElement('td');time.textContent=item.created_at?new Date(Number(item.created_at)*1000).toLocaleString('fa-IR',{timeZone:'Asia/Tehran'}):'—';tr.appendChild(time);body.appendChild(tr)}if(!body.children.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='هنوز ارسال دستی ثبت نشده است.';tr.appendChild(td);body.appendChild(tr)}}catch(error){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='خطا در دریافت سوابق: '+error.message;tr.appendChild(td);body.appendChild(tr)}}document.getElementById('telegram-history-refresh').addEventListener('click',loadHistory);loadHistory()})();</script>";
  return adminSectionPage('انتشار تلگرام', 'ارسال فوری و ارسال مجدد کنترل‌شده برای مقاله‌ها و اپیزودهای NOYS', content, script);
}
function contentDashboard() {
  const content = '<div class="notice" id="section-notice">در حال دریافت گزارش عملکرد محتوا…</div><p class="footnote">این بخش ابزار ویرایش یا انتشار مقاله نیست؛ گزارش می‌دهد کدام صفحه‌های منتشرشده بیشتر دیده شده‌اند. برای آماده‌سازی و زمان‌بندی انتشار، از <a href="/admin/queue/">صف انتشار</a> استفاده کن.</p><section class="grid"><article class="card"><div class="metric-top"><span>کل بازدید</span></div><div class="metric" id="content-views">—</div><div class="sub">در بازه انتخاب‌شده</div></article><article class="card"><div class="metric-top"><span>بازدیدکنندگان</span></div><div class="metric" id="content-visitors">—</div><div class="sub">برآورد یکتای مخاطبان</div></article><article class="card"><div class="metric-top"><span>صفحات دارای بازدید</span></div><div class="metric" id="content-pages">—</div><div class="sub">تعداد مسیرهای ثبت‌شده</div></article><article class="card"><div class="metric-top"><span>میانگین روزانه</span></div><div class="metric" id="content-average">—</div><div class="sub">بازدید در هر روز</div></article></section><section class="section card"><div class="section-head"><h2>محتوای پربازدید</h2><select class="pill" id="section-range" aria-label="بازه گزارش"><option value="7">۷ روز گذشته</option><option value="30" selected>۳۰ روز گذشته</option><option value="90">۹۰ روز گذشته</option><option value="365">۱۲ ماه گذشته</option></select></div><div class="table-wrap"><table><thead><tr><th>مسیر صفحه</th><th>بازدید</th></tr></thead><tbody id="content-table"><tr><td colspan="2">در انتظار داده…</td></tr></tbody></table></div></section>';
  const script = "<script>(()=>{const n=v=>new Intl.NumberFormat('fa-IR').format(Number(v||0));const safe=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));const range=document.getElementById('section-range');async function load(){const notice=document.getElementById('section-notice');notice.textContent='در حال دریافت گزارش…';try{const r=await fetch('/admin/api/analytics/overview?range='+encodeURIComponent(range.value),{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'گزارش دریافت نشد');document.getElementById('content-views').textContent=n(d.total_views);document.getElementById('content-visitors').textContent=n(d.unique_visitors);document.getElementById('content-pages').textContent=n(d.pages_count);document.getElementById('content-average').textContent=n(d.average_per_day);document.getElementById('content-table').innerHTML=(d.top_pages||[]).map(x=>'<tr><td><a href=\"'+safe(x.path)+'\" target=\"_blank\" rel=\"noopener\">'+safe(x.path)+'</a></td><td>'+n(x.views)+'</td></tr>').join('')||'<tr><td colspan=\"2\">در این بازه داده‌ای ثبت نشده است.</td></tr>';notice.textContent='گزارش محتوای NOYS · '+range.options[range.selectedIndex].text;document.getElementById('section-updated').textContent='به‌روزرسانی: '+new Date(d.updated_at*1000).toLocaleTimeString('fa-IR')}catch(e){notice.textContent='خطا در دریافت گزارش: '+e.message}}range.addEventListener('change',load);load()})();</script>";
  return adminSectionPage('عملکرد محتوا', 'گزارش تحلیلی بازدید صفحات منتشرشده در سایت NOYS', content, script);
}
function sourcesDashboard() {
  const content = '<div class="notice" id="section-notice">در حال دریافت منابع ورودی…</div><section class="grid"><article class="card"><div class="metric-top"><span>کل بازدید</span></div><div class="metric" id="sources-total">—</div><div class="sub">مبنای محاسبه سهم منابع</div></article><article class="card"><div class="metric-top"><span>منابع ثبت‌شده</span></div><div class="metric" id="sources-count">—</div><div class="sub">دسته‌های دارای داده</div></article></section><section class="section card"><div class="section-head"><h2>تفکیک منابع ورودی</h2><select class="pill" id="section-range" aria-label="بازه گزارش"><option value="7">۷ روز گذشته</option><option value="30" selected>۳۰ روز گذشته</option><option value="90">۹۰ روز گذشته</option><option value="365">۱۲ ماه گذشته</option></select></div><div id="sources-list"></div></section>';
  const script = "<script>(()=>{const n=v=>new Intl.NumberFormat('fa-IR').format(Number(v||0));const safe=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));const range=document.getElementById('section-range');async function load(){const notice=document.getElementById('section-notice');notice.textContent='در حال دریافت گزارش منابع…';try{const r=await fetch('/admin/api/analytics/overview?range='+encodeURIComponent(range.value),{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'گزارش دریافت نشد');const items=d.sources||[];document.getElementById('sources-total').textContent=n(d.total_views);document.getElementById('sources-count').textContent=n(items.length);document.getElementById('sources-list').innerHTML=items.map(x=>'<div class=\"source\"><span>'+safe(x.source)+'</span><b>'+n(x.views)+' · '+(d.total_views?Math.round(x.views*100/d.total_views):0)+'٪</b></div><div class=\"bar\"><i style=\"width:'+(d.total_views?Math.max(0,Math.min(100,x.views*100/d.total_views)):0)+'%\"></i></div>').join('')||'<p class=\"muted\">در این بازه منبع ورودی ثبت نشده است.</p>';notice.textContent='گزارش منابع ورودی · '+range.options[range.selectedIndex].text;document.getElementById('section-updated').textContent='به‌روزرسانی: '+new Date(d.updated_at*1000).toLocaleTimeString('fa-IR')}catch(e){notice.textContent='خطا در دریافت گزارش: '+e.message}}range.addEventListener('change',load);load()})();</script>";
  return adminSectionPage('منابع ورودی', 'بررسی سهم جست‌وجو، شبکه‌های اجتماعی، ورود مستقیم و سایر منابع', content, script);
}
function podcastDashboard() {
  const content = '<div class="notice" id="section-notice">در حال دریافت آمار پادکست…</div><section class="section card"><div class="section-head"><h2>عملکرد پادکست</h2><select class="pill" id="section-range" aria-label="بازه گزارش"><option value="7">۷ روز گذشته</option><option value="30" selected>۳۰ روز گذشته</option><option value="90">۹۰ روز گذشته</option><option value="365">۱۲ ماه گذشته</option></select></div><div class="grid" id="podcast-metrics"><article class="card"><div class="metric-top"><span>شروع پخش</span></div><div class="metric">—</div><div class="sub">تعداد شروع پخش ثبت‌شده</div></article><article class="card"><div class="metric-top"><span>شنونده یکتا</span></div><div class="metric">—</div><div class="sub">بر اساس شناسه ناشناس</div></article><article class="card"><div class="metric-top"><span>زمان شنیدن</span></div><div class="metric">—</div><div class="sub">دقیقه فعال پخش</div></article><article class="card"><div class="metric-top"><span>جست‌وجوها</span></div><div class="metric">—</div><div class="sub">جلسه‌های جست‌وجوی ثبت‌شده</div></article></div></section><section class="section two"><div class="card"><div class="section-head"><h2>اپیزودهای پربازدید</h2></div><div class="table-wrap"><table><thead><tr><th>صفحه اپیزود</th><th>شروع پخش</th><th>شنونده یکتا</th></tr></thead><tbody id="podcast-top-body"><tr><td colspan="3">در انتظار داده…</td></tr></tbody></table></div></div><div class="card"><div class="section-head"><h2>نقاط پیشرفت شنیدن</h2></div><div class="table-wrap"><table><thead><tr><th>پیشرفت</th><th>تعداد</th></tr></thead><tbody id="podcast-milestone-body"><tr><td colspan="2">در انتظار داده…</td></tr></tbody></table></div></div></section>';
  const script = "<script>(()=>{const n=v=>new Intl.NumberFormat('fa-IR').format(Number(v||0));const safe=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));const range=document.getElementById('section-range');const cards=document.querySelectorAll('#podcast-metrics .metric');async function load(){const notice=document.getElementById('section-notice');notice.textContent='در حال دریافت گزارش پادکست…';try{const r=await fetch('/admin/api/analytics/podcast?range='+encodeURIComponent(range.value),{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'گزارش دریافت نشد');cards[0].textContent=n(d.audio_starts);cards[1].textContent=n(d.unique_listeners);cards[2].textContent=n(Math.round((d.listened_seconds||0)/60));cards[3].textContent=n(d.searches);document.getElementById('podcast-top-body').innerHTML=(d.top_episodes||[]).map(x=>'<tr><td>'+safe(x.content_id)+'</td><td>'+n(x.starts)+'</td><td>'+n(x.listeners)+'</td></tr>').join('')||'<tr><td colspan=\"3\">هنوز شروع پخشی ثبت نشده است.</td></tr>';document.getElementById('podcast-milestone-body').innerHTML=(d.listening_milestones||[]).map(x=>'<tr><td>'+n(x.progress_percent)+'٪</td><td>'+n(x.events)+'</td></tr>').join('')||'<tr><td colspan=\"2\">هنوز پیشرفت شنیدنی ثبت نشده است.</td></tr>';notice.textContent='گزارش پادکست به‌روزرسانی شد · '+range.options[range.selectedIndex].text;document.getElementById('section-updated').textContent='به‌روزرسانی: '+new Date().toLocaleTimeString('fa-IR')}catch(e){notice.textContent='گزارش پادکست آماده نیست: '+e.message}}range.addEventListener('change',load);load()})();</script>";
  return adminSectionPage('آمار پادکست', 'شنونده‌ها، شروع پخش، زمان شنیدن و اپیزودهای پربازدید', content, script);
}

const handleCommentsRequest = (() => {
const COOKIE_NAME = "__Host-noys_admin";
const encoder = new TextEncoder();
const fa = new Intl.NumberFormat("fa-IR");

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "same-origin",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
function clean(value, max) {
  return typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max) : "";
}
async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return base64url(new Uint8Array(digest));
}
function cookie(request, name) {
  for (const part of (request.headers.get("cookie") || "").split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
async function isAdmin(request, env) {
  // Reuse the canonical admin session validator used by the main dashboard.
  // This keeps comments, inbox, and the rest of the admin area on one auth path.
  return !!(await currentSession(request, env));
}
async function rateAllowed(request, env, knownIpHash) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = knownIpHash || await hash((env.RATE_LIMIT_SECRET || "") + ":comments:" + ip);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "INSERT INTO comments_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) " +
    "ON CONFLICT(ip_hash) DO UPDATE SET " +
    "request_count=CASE WHEN excluded.window_start-comments_rate_limits.window_start>=3600 THEN 1 ELSE comments_rate_limits.request_count+1 END, " +
    "window_start=CASE WHEN excluded.window_start-comments_rate_limits.window_start>=3600 THEN excluded.window_start ELSE comments_rate_limits.window_start END " +
    "RETURNING request_count"
  ).bind(ipHash, now).first();
  return { allowed: Number(row?.request_count || 0) <= 5, ipHash };
}
function validPagePath(value) {
  return typeof value === "string" && value.length <= 300 && value.startsWith("/") &&
    !value.startsWith("//") && !/[?#\u0000-\u001f]/.test(value) && value !== "/admin/" &&
    !value.startsWith("/api/");
}
function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function signAction(payload, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))));
}
function safeEqual(a, b) {
  const aa = encoder.encode(a), bb = encoder.encode(b);
  let diff = aa.length ^ bb.length;
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) diff |= (aa[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
async function actionUrl(id, action, env) {
  const expires = Math.floor(Date.now() / 1000) + 7 * 86400;
  const payload = id + "." + action + "." + expires;
  const signature = await signAction(payload, env.COMMENTS_ACTION_SECRET);
  return WORKER_ORIGIN + "/api/v1/comments/action?payload=" + encodeURIComponent(payload) + "&sig=" + encodeURIComponent(signature);
}
async function telegramApiRequest(env, method, payload) {
  let response;
  try {
    response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });
  } catch (error) {
    // A timeout/network failure is ambiguous: Telegram may have accepted the
    // message before the response was lost. Never auto-retry it blindly.
    return { ok: false, error: String(error?.message || error).slice(0, 300), status: null, uncertain: true };
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok) return {
    ok: false,
    error: String(result?.description || "Telegram API error").slice(0, 300),
    error_code: result?.error_code || null,
    retry_after: Number(result?.parameters?.retry_after || 0),
    status: response.status,
    uncertain: response.status >= 500
  };
  return { ok: true, result: result.result || true, status: response.status };
}
async function telegramApi(env, method, payload) {
  const outcome = await telegramApiRequest(env, method, payload);
  if (!outcome.ok) { console.error("NOYS Telegram API request failed", method, outcome.status, outcome.error); return null; }
  return outcome.result;
}
async function telegramDestinationHealth(env, dest) {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, error: "توکن ربات تنظیم نشده است." };
  const chat = await telegramApiRequest(env, "getChat", { chat_id: dest.id });
  if (!chat.ok) return { ok: false, error: "getChat: " + chat.error };
  const expectedTypeOk = dest.type === "channel" ? chat.result?.type === "channel" : ["group", "supergroup"].includes(chat.result?.type);
  if (!expectedTypeOk) return { ok: false, title: chat.result?.title || "", error: "نوع مقصد با تنظیم کانال/گروه مطابقت ندارد." };
  const me = await telegramApiRequest(env, "getMe", {});
  if (!me.ok) return { ok: false, title: chat.result?.title || "", error: "getMe: " + me.error };
  const member = await telegramApiRequest(env, "getChatMember", { chat_id: dest.id, user_id: me.result.id });
  if (!member.ok) return { ok: false, title: chat.result?.title || "", error: "getChatMember: " + member.error };
  const status = member.result?.status || "unknown";
  const canPost = dest.type === "channel"
    ? status === "creator" || (status === "administrator" && member.result?.can_post_messages === true)
    : ["member", "administrator", "creator"].includes(status) || (status === "restricted" && member.result?.can_send_messages === true);
  const canDelete = dest.type !== "group" || status === "creator" || (status === "administrator" && member.result?.can_delete_messages === true);
  const ok = canPost && canDelete;
  const error = !canPost ? (dest.type === "channel" ? "ربات مدیر کانال نیست یا اجازه انتشار پیام ندارد." : "ربات عضو فعال گروه نیست یا اجازه ارسال پیام ندارد.") : (!canDelete ? "ربات باید در گروه اجازه حذف پیام‌ها داشته باشد تا ضداسپم فعال شود." : "");
  return { ok, title: chat.result?.title || chat.result?.username || "", bot_status: status, can_delete_messages: canDelete, error };
}
async function telegramButtonData(id, code, env) {
  const expires = Math.floor(Date.now() / 1000) + 7 * 86400;
  const payload = Number(id).toString(36) + "." + code + "." + expires.toString(36);
  const signature = (await signAction(payload, env.COMMENTS_ACTION_SECRET)).slice(0, 22);
  return "n." + payload + "." + signature;
}
async function telegramReplyMarker(id, env) {
  const expires = Math.floor(Date.now() / 1000) + 30 * 60;
  const payload = "reply." + Number(id).toString(36) + "." + expires.toString(36);
  const signature = (await signAction(payload, env.COMMENTS_ACTION_SECRET)).slice(0, 22);
  const [, id36, expires36] = payload.split(".");
  return "[noys-reply:" + id36 + ":" + expires36 + ":" + signature + "]";
}
async function telegramAnswerCallback(env, callbackId, message, alert=false) {
  if (!callbackId) return;
  await telegramApi(env, "answerCallbackQuery", { callback_query_id: callbackId, text: message, show_alert: alert });
}
async function telegramEditKeyboard(env, chatId, messageId, state) {
  let rows = [];
  if (state === "approved") rows = [[
    { text: "پاسخ‌گویی", callback_data: await telegramButtonData(messageId.commentId, "p", env) },
    { text: "مخفی‌کردن", callback_data: await telegramButtonData(messageId.commentId, "h", env) },
  ]];
  else if (state === "hidden") rows = [[
    { text: "پاسخ‌گویی", callback_data: await telegramButtonData(messageId.commentId, "p", env) },
    { text: "بازگرداندن", callback_data: await telegramButtonData(messageId.commentId, "u", env) },
  ]];
  await telegramApi(env, "editMessageReplyMarkup", { chat_id: chatId, message_id: messageId.messageId, reply_markup: { inline_keyboard: rows } });
}
async function notifyTelegram(env, comment) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const text = [
    "📝 دیدگاه جدید در NOYS",
    "مقاله: " + comment.page_path,
    "نام: " + comment.author_name,
    "",
    comment.body,
  ].join("\n");
  const payload = { chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true };
  if (env.COMMENTS_ACTION_SECRET && env.TELEGRAM_WEBHOOK_SECRET) {
    const [approve, reply, reject, hide] = await Promise.all([
      telegramButtonData(comment.id, "a", env),
      telegramButtonData(comment.id, "p", env),
      telegramButtonData(comment.id, "r", env),
      telegramButtonData(comment.id, "h", env),
    ]);
    payload.reply_markup = { inline_keyboard: [
      [
        { text: "تأیید", callback_data: approve },
        { text: "رد کردن", callback_data: reject },
      ],
      [
        { text: "پاسخ‌گویی", callback_data: reply },
        { text: "مخفی کردن", callback_data: hide },
      ],
    ] };
  }
  try {
    await telegramApi(env, "sendMessage", payload);
  } catch (_) {
    // A Telegram outage must never undo a successfully stored comment.
  }
}

async function telegramAudit(env, updateId, action, actorUserId, chatId, targetType, targetId, outcome, details) {
  try {
    if (!env.DB) return;
    const id = Number.isSafeInteger(Number(updateId)) ? Number(updateId) : null;
    await env.DB.prepare("INSERT OR IGNORE INTO telegram_admin_audit(update_id,action,actor_user_id,chat_id,target_type,target_id,outcome,details_json,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(id, String(action || "unknown").slice(0,60), actorUserId == null ? null : String(actorUserId).slice(0,40),
        chatId == null ? null : String(chatId).slice(0,40), targetType == null ? null : String(targetType).slice(0,40),
        targetId == null ? null : String(targetId).slice(0,80), String(outcome || "ok").slice(0,30),
        details ? JSON.stringify(details).slice(0,1000) : null, Math.floor(Date.now()/1000)).run();
  } catch (error) { console.error("NOYS Telegram audit write failed", String(error)); }
}
async function telegramContactButtonData(id, code, env) {
  const expires = Math.floor(Date.now()/1000) + 7*86400;
  const payload = Number(id).toString(36) + "." + code + "." + expires.toString(36);
  const signature = (await signAction(payload, env.COMMENTS_ACTION_SECRET)).slice(0,22);
  return "f." + payload + "." + signature;
}
function telegramNumber(value) { return new Intl.NumberFormat("fa-IR").format(Number(value || 0)); }
async function telegramReport(path, handler, env) {
  const response = await handler(new Request(WORKER_ORIGIN + path), env);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "گزارش در دسترس نیست.");
  return data;
}
async function handleTelegramCommand(update, env) {
  const message = update.message;
  const rawText = typeof message?.text === "string" ? message.text.trim() : "";
  if (!rawText.startsWith("/")) return false;
  const command = rawText.split(/\s+/,1)[0].toLowerCase().slice(1).split("@")[0];
  if (command === "cancel") return false;
  const chatId = message.chat?.id, actorId = message.from?.id;
  if (String(chatId) !== String(env.TELEGRAM_CHAT_ID) ||
      (env.TELEGRAM_ADMIN_USER_ID && String(actorId) !== String(env.TELEGRAM_ADMIN_USER_ID))) {
    await telegramAudit(env,update.update_id,"unauthorized_command",actorId,chatId,null,null,"denied",{command});
    return true;
  }
  if (command === "delete_chat_reply" || command === "حذف_پاسخ") return false;
  const send = (text, replyMarkup) => telegramApi(env,"sendMessage",{
    chat_id:chatId,text:String(text).slice(0,3900),disable_web_page_preview:true,
    ...(replyMarkup ? {reply_markup:replyMarkup} : {})
  });
  const help = [
    "🤖 مدیریت خصوصی NOYS","",
    "/start — شروع و نمایش راهنما","/help — راهنمای فرمان‌ها",
    "/stats — آمار کلی ۳۰ روز اخیر","/daily — گزارش ۲۴ ساعت اخیر","/weekly — گزارش ۷ روز اخیر","/monthly — گزارش ۳۰ روز اخیر","/top — مطالب پربازدید",
    "/articles — مقاله‌های پربازدید","/podcast — آمار پادکست",
    "/traffic — منابع ورودی","/ads — عملکرد تبلیغات",
    "/publish <لینک> [force] — ارسال مقاله یا اپیزود به کانال و گروه",
    "/poll پرسش | گزینه اول | گزینه دوم — ساخت نظرسنجی در گروه",
    "/queue — وضعیت صف و خطاهای انتشار تلگرام",
    "/comments — صف دیدگاه‌های منتظر بررسی","/inbox — صندوق درخواست‌ها؛ فیلتر وضعیت/نوع: all، progress، type:collaboration یا شماره",
    "/note <شماره> <متن> — ثبت یادداشت داخلی درخواست",
    "/feedback — میان‌بر درخواست‌های جدید","/health — سلامت سرویس‌ها و webhook","/help — راهنمای فرمان‌ها"
  ].join("\n");
  try {
    if (command === "start") {
      // Register the Telegram command menu only after the private-chat/admin gate above.
      // This makes the menu appear when the administrator presses Start, without
      // exposing private management commands to other chats or users.
      const menu = await telegramApi(env, "setMyCommands", {
        scope: { type: "chat", chat_id: chatId },
        commands: [
          { command: "start", description: "شروع و نمایش راهنما" },
          { command: "help", description: "راهنمای فرمان‌ها" },
          { command: "stats", description: "آمار کلی ۳۰ روز اخیر" },
          { command: "top", description: "مطالب پربازدید" },
          { command: "articles", description: "مقاله‌های پربازدید" },
          { command: "podcast", description: "آمار پادکست" },
          { command: "traffic", description: "منابع ورودی" },
          { command: "ads", description: "عملکرد تبلیغات" },
          { command: "publish", description: "ارسال مقاله یا اپیزود به کانال و گروه" },
          { command: "poll", description: "ساخت نظرسنجی در گروه" },
          { command: "queue", description: "وضعیت صف انتشار تلگرام" },
          { command: "comments", description: "صف دیدگاه‌های منتظر بررسی" },
          { command: "inbox", description: "صندوق درخواست‌ها" },
          { command: "note", description: "ثبت یادداشت داخلی درخواست" },
          { command: "feedback", description: "درخواست‌های جدید" },
          { command: "health", description: "سلامت سرویس‌ها و webhook" }
        ]
      });
      await send(help + (menu ? "\n\n✅ منوی فرمان‌های تلگرام فعال شد." : "\n\n⚠️ ثبت منوی فرمان‌ها ناموفق بود؛ دوباره /start را بزنید."));
    } else if (command === "help") {
      await send(help);
    } else if (command === "publish") {
      const args = rawText.split(/\s+/).slice(1);
      const articleUrl = args[0] || "";
      const force = args.slice(1).some(x => x.toLowerCase() === "force");
      if (!articleUrl) {
        await send("برای ارسال فوری مقاله یا اپیزود، لینک کامل را بعد از فرمان بفرست. برای ارسال مجدد بنویس force:\n/publish https://noysdc.ir/article/ force");
      } else {
        const result = await runTelegramPublisher(env, { manual: true, entryUrl: articleUrl, forceResendDestinations: force ? ["channel", "group"] : [] });
        const labels = { sent: "ارسال شد", failed: "ارسال ناموفق", partial: "ارسال ناقص", already_sent: "قبلاً ارسال شده", baseline: "بدون ارسال جدید", in_progress: "در حال ارسال", pending: "در انتظار" };
        await send([
          result.failed > 0 ? (result.sent > 0 ? "⚠️ بخشی از انتشار انجام شد." : "❌ انتشار انجام نشد.") : (result.sent > 0 ? "✅ انتشار انجام شد." : "ℹ️ ارسال جدیدی انجام نشد."),
          ...(result.destination_results || []).map(x => (x.type === "channel" ? "کانال" : "گروه") + ": " + (labels[x.status] || x.status) + (x.error ? "\nخطا: " + x.error.slice(0, 220) : "")),
          "",
          "ارسال موفق: " + telegramNumber(result.sent),
          "خطا: " + telegramNumber(result.failed),
          "قبلاً ارسال‌شده: " + telegramNumber(result.already_sent)
        ].join("\n"));
      }
    } else if (command === "poll") {
      const raw = rawText.replace(/^\/poll(?:@\w+)?\s*/i, "").trim();
      const parts = raw.split("|").map(x => x.trim()).filter(Boolean);
      if (!normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID)) await send("شناسه گروه تنظیم نشده است.");
      else if (parts.length < 3 || parts.length > 11 || parts[0].length > 300 || parts.slice(1).some(x => x.length > 100)) {
        await send("قالب درست:\n/poll پرسش نظرسنجی | گزینه اول | گزینه دوم\nحداقل دو و حداکثر ده گزینه لازم است.");
      } else {
        const result = await telegramApiRequest(env, "sendPoll", { chat_id: normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID), question: parts[0], options: parts.slice(1), is_anonymous: true, allows_multiple_answers: false });
        await send(result.ok ? "نظرسنجی در گروه منتشر شد." : "ارسال نظرسنجی ناموفق بود: " + result.error);
        await telegramAudit(env, update.update_id, "manual_group_poll", actorId, normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID), "poll", null, result.ok ? "ok" : "error", { option_count: parts.length - 1, error: result.ok ? null : String(result.error).slice(0, 180) });
      }
    } else if (command === "stats") {
      const results = await Promise.allSettled([
        telegramReport("/admin/api/analytics/overview?range=30",analyticsOverview,env),
        telegramReport("/admin/api/analytics/podcast?range=30",analyticsPodcastOverview,env),
        env.DB.prepare("SELECT COUNT(*) AS total FROM comments WHERE status='pending'").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM contact_requests WHERE status='pending'").first()
      ]);
      const o=results[0].status==="fulfilled"?results[0].value:{}, p=results[1].status==="fulfilled"?results[1].value:{};
      await send([
        "📊 خلاصه NOYS · ۳۰ روز اخیر",
        "بازدید صفحه: "+telegramNumber(o.total_views),
        "بازدیدکننده یکتا: "+telegramNumber(o.unique_visitors),
        "صفحه‌های دیده‌شده: "+telegramNumber(o.pages_count),
        "شروع پخش: "+telegramNumber(p.audio_starts),
        "شنونده یکتا: "+telegramNumber(p.unique_listeners),
        "زمان شنیدن فعال (ثانیه تخمینی): "+telegramNumber(p.listened_seconds),
        "دیدگاه‌های منتظر: "+(results[2].status==="fulfilled"?telegramNumber(results[2].value?.total):"نامشخص"),
        "درخواست‌های جدید: "+(results[3].status==="fulfilled"?telegramNumber(results[3].value?.total):"نامشخص"),
        ...(results[0].status==="rejected"||results[1].status==="rejected"?["","⚠️ بخشی از آمار در دسترس نبود."]:[])
      ].join("\n"));
    } else if (["daily", "weekly", "monthly"].includes(command)) {
      const range = command === "daily" ? 1 : command === "weekly" ? 7 : 30;
      const period = command === "daily" ? "۲۴ ساعت اخیر" : command === "weekly" ? "۷ روز اخیر" : "۳۰ روز اخیر";
      const results = await Promise.allSettled([
        telegramReport("/admin/api/analytics/overview?range=" + range, analyticsOverview, env),
        telegramReport("/admin/api/analytics/podcast?range=" + range, analyticsPodcastOverview, env),
        telegramReport("/admin/api/analytics/ads?range=" + range, analyticsAdsOverview, env),
        env.DB.prepare("SELECT COUNT(*) AS total FROM comments WHERE status='pending'").first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM contact_requests WHERE status='pending'").first()
      ]);
      const o = results[0].status === "fulfilled" ? results[0].value : null;
      const p = results[1].status === "fulfilled" ? results[1].value : null;
      const a = results[2].status === "fulfilled" ? results[2].value : null;
      const metric = (value, key) => value ? telegramNumber(value[key]) : "نامشخص";
      const top = (o?.top_pages || []).slice(0, 3);
      await send([
        "📊 گزارش " + period + " · NOYS",
        "بازدید صفحه: " + metric(o, "total_views"),
        "بازدیدکننده یکتا: " + metric(o, "unique_visitors"),
        "شروع پخش پادکست: " + metric(p, "audio_starts"),
        "شنونده یکتا: " + metric(p, "unique_listeners"),
        "نمایش تبلیغ: " + metric(a, "impressions"),
        "کلیک تبلیغ: " + metric(a, "clicks"),
        "دیدگاه‌های منتظر: " + (results[3].status === "fulfilled" ? telegramNumber(results[3].value?.total) : "نامشخص"),
        "درخواست‌های منتظر: " + (results[4].status === "fulfilled" ? telegramNumber(results[4].value?.total) : "نامشخص"),
        "",
        "صفحات پربازدید:",
        ...(top.length ? top.map((item, index) => (index + 1) + ". " + item.path + " — " + telegramNumber(item.views)) : ["داده‌ای ثبت نشده است."]),
        ...(results.slice(0, 3).some(result => result.status !== "fulfilled") ? ["", "⚠️ بخشی از آمار در دسترس نبود."] : [])
      ].join("\n"));
    } else if (command === "top" || command === "articles") {
      const data=await telegramReport("/admin/api/analytics/overview?range=30",analyticsOverview,env);
      let pages=data.top_pages||[];
      if(command==="articles") pages=pages.filter(x=>x.path!=="/"&&!/^\/podcasts?(\/|$)/.test(x.path));
      pages=pages.slice(0,command==="top"?5:10);
      await send((command==="top"?"🔥 مطالب پربازدید":"📰 مقاله‌های پربازدید")+" · ۳۰ روز اخیر\n\n"+
        (pages.length?pages.map((x,i)=>(i+1)+". "+x.path+"\n   "+telegramNumber(x.views)+" بازدید").join("\n"):"هنوز داده‌ای ثبت نشده است."));
    } else if (command === "podcast") {
      const d=await telegramReport("/admin/api/analytics/podcast?range=30",analyticsPodcastOverview,env);
      const episodes=(d.top_episodes||[]).slice(0,7);
      await send([
        "🎧 پادکست NOYS · ۳۰ روز اخیر","شروع پخش: "+telegramNumber(d.audio_starts),
        "شنونده یکتا: "+telegramNumber(d.unique_listeners),
        "زمان شنیدن فعال: "+telegramNumber(d.listened_seconds)+" ثانیه","",
        "اپیزودهای پربازدید:",
        ...(episodes.length?episodes.map((x,i)=>(i+1)+". "+(x.content_id||"بدون شناسه")+" — "+telegramNumber(x.starts)+" شروع"):["هنوز داده‌ای ثبت نشده است."])
      ].join("\n"));
    } else if (command === "traffic") {
      const d=await telegramReport("/admin/api/analytics/overview?range=30",analyticsOverview,env);
      const rows=d.sources||[];
      await send("↗ منابع ورودی · ۳۰ روز اخیر\n\n"+(rows.length?rows.map((x,i)=>(i+1)+". "+x.source+" — "+telegramNumber(x.views)).join("\n"):"هنوز داده‌ای ثبت نشده است."));
    } else if (command === "ads") {
      const d=await telegramReport("/admin/api/analytics/ads?range=30",analyticsAdsOverview,env);
      const rows=(d.by_campaign||[]).slice(0,5);
      await send([
        "▣ تبلیغات · ۳۰ روز اخیر","نمایش: "+telegramNumber(d.impressions),
        "کلیک: "+telegramNumber(d.clicks),"نرخ کلیک: "+Number(d.ctr||0).toLocaleString("fa-IR")+"%","",
        "کمپین‌ها:",...(rows.length?rows.map((x,i)=>(i+1)+". "+(x.campaign_id||"بدون شناسه")+" — "+telegramNumber(x.impressions)+" نمایش / "+telegramNumber(x.clicks)+" کلیک"):["داده‌ای ثبت نشده است."])
      ].join("\n"));
    } else if (command === "comments") {
      const r=await env.DB.prepare("SELECT id,page_path,author_name,body FROM comments WHERE status='pending' ORDER BY created_at ASC LIMIT 8").all();
      const items=r.results||[];
      if(!items.length) await send("✅ دیدگاه منتظر بررسی وجود ندارد.");
      else {
        const keyboard=[];
        for(const x of items) keyboard.push([
          {text:"تأیید #"+x.id,callback_data:await telegramButtonData(x.id,"a",env)},
          {text:"رد #"+x.id,callback_data:await telegramButtonData(x.id,"r",env)}
        ]);
        await send("📝 صف دیدگاه‌ها\n\n"+items.map((x,i)=>(i+1)+") "+x.author_name+" · "+x.page_path+"\n"+String(x.body||"").slice(0,160)).join("\n\n"),{inline_keyboard:keyboard});
      }
    } else if (command === "feedback" || command === "inbox") {
      const args = rawText.split(/\s+/).slice(1);
      const arg = args[0] || "";
      const statusMap = {all:"all",new:"pending",pending:"pending",progress:"in_progress",in_progress:"in_progress",answered:"answered",archived:"archived"};
      const typeArg = args.find(value => value.startsWith("type:"))?.slice(5) || (TELEGRAM_CONTACT_TYPES[args[1]] ? args[1] : (TELEGRAM_CONTACT_TYPES[arg] ? arg : "all"));
      const selectedType = Object.prototype.hasOwnProperty.call(TELEGRAM_CONTACT_TYPES, typeArg) ? typeArg : "all";
      const selectedStatus = TELEGRAM_CONTACT_TYPES[arg] ? "all" : (statusMap[arg] || "pending");
      let items = [];
      if (/^\d+$/.test(arg)) {
        const item = await env.DB.prepare("SELECT id,request_type,topic,name,email,telegram,subject,message,page_path,metadata_json,admin_note,status FROM contact_requests WHERE id=?").bind(Number(arg)).first();
        if (item) items = [item];
      } else {
        const conditions = [], values = [];
        if (selectedStatus !== "all") { conditions.push("status=?"); values.push(selectedStatus); }
        if (selectedType !== "all") { conditions.push("request_type=?"); values.push(selectedType); }
        const sql = "SELECT id,request_type,topic,name,email,telegram,subject,message,page_path,metadata_json,admin_note,status FROM contact_requests" +
          (conditions.length ? " WHERE " + conditions.join(" AND ") : "") + " ORDER BY created_at ASC LIMIT 8";
        let query = env.DB.prepare(sql);
        if (values.length) query = query.bind(...values);
        const r = await query.all();
        items = r.results || [];
      }
      if (!items.length) await send("✅ درخواستی در این فیلتر وجود ندارد.\\nبرای همه درخواست‌ها /inbox all را در پنل ببین.");
      else {
        const statusLabels={pending:"جدید",in_progress:"در حال بررسی",answered:"پاسخ داده‌شده",archived:"بایگانی"};
        const keyboard=[];
        for(const x of items) keyboard.push([
          {text:"بررسی #"+x.id,callback_data:await telegramContactButtonData(x.id,"i",env)},
          {text:"پاسخ شد #"+x.id,callback_data:await telegramContactButtonData(x.id,"a",env)},
          {text:"بایگانی #"+x.id,callback_data:await telegramContactButtonData(x.id,"r",env)}
        ]);
        await send("📥 صندوق درخواست‌ها\n\n"+items.map((x,i)=>(i+1)+") #"+x.id+" · "+(TELEGRAM_CONTACT_TYPES[x.request_type]||x.request_type)+"\\n"+(x.topic||"بدون دسته")+" · "+x.name+"\\n"+(x.subject||"بدون عنوان")+"\\n"+String(x.message||"").slice(0,300)+"\\nوضعیت: "+(statusLabels[x.status]||x.status)+(x.admin_note?"\\nیادداشت: "+x.admin_note:"")).join("\n\n"),{inline_keyboard:keyboard});
      }
    } else if (command === "note") {
      const match = rawText.match(/^\/note(?:@\w+)?\s+(\d+)\s+([\s\S]{1,2000})$/i);
      if (!match) {
        await send("برای ثبت یادداشت، این قالب را بفرست:\n/note 25 متن یادداشت داخلی");
      } else {
        const note = clean(match[2], 2000);
        const result = await env.DB.prepare("UPDATE contact_requests SET admin_note=? WHERE id=?").bind(note, Number(match[1])).run();
        await send(result?.meta?.changes ? "📝 یادداشت درخواست #" + match[1] + " ذخیره شد." : "درخواستی با این شماره پیدا نشد.");
      }
    } else if (command === "queue") {
      const counts=await env.DB.prepare("SELECT destination_type,status,COUNT(*) AS total FROM telegram_publications GROUP BY destination_type,status ORDER BY destination_type,status").all();
      const pending=await env.DB.prepare("SELECT destination_type,status,entry_title,entry_url,last_error FROM telegram_publications WHERE status IN ('pending','failed','sending') ORDER BY updated_at DESC LIMIT 8").all();
      const labels={pending:"در صف",sending:"در حال ارسال",failed:"ناموفق",sent:"ارسال‌شده",baseline:"آرشیو ثبت‌شده"};
      const lines=(counts.results||[]).map(x=>(x.destination_type==="channel"?"کانال":"گروه")+" · "+(labels[x.status]||x.status)+": "+telegramNumber(x.total));
      const recent=pending.results||[];
      await send(["📬 وضعیت انتشار تلگرام","",...(lines.length?lines:["هنوز سابقه‌ای برای انتشار ثبت نشده است."]),"", "موارد نیازمند پیگیری:",...(recent.length?recent.map((x,i)=>(i+1)+". "+(x.destination_type==="channel"?"کانال":"گروه")+" · "+(labels[x.status]||x.status)+"\n"+String(x.entry_title||x.entry_url).slice(0,100)+(x.last_error?"\nخطا: "+String(x.last_error).slice(0,240):"")):["موردی در صف یا دارای خطا نیست."])].join("\n"));
    } else if (command === "health") {
      const checks=[
        ["دیدگاه‌ها","SELECT 1 FROM comments LIMIT 1"],
        ["درخواست‌ها","SELECT 1 FROM contact_requests LIMIT 1"],
        ["بازدیدها","SELECT 1 FROM page_views LIMIT 1"],
        ["رویدادها","SELECT 1 FROM events LIMIT 1"],
        ["سوابق ربات","SELECT 1 FROM telegram_admin_audit LIMIT 1"],
        ["سوابق انتشار تلگرام","SELECT 1 FROM telegram_publications LIMIT 1"]
      ];
      const rows=await Promise.all(checks.map(async ([label,sql])=>{
        try{await env.DB.prepare(sql).first();return "🟢 "+label;}
        catch(_){return "🔴 "+label+" — جدول یا migration در دسترس نیست";}
      }));
      const webhook=env.TELEGRAM_BOT_TOKEN?await telegramApi(env,"getWebhookInfo",{}):null;
      const webhookOk=!!webhook&&webhook.url===WORKER_ORIGIN+"/api/v1/telegram/webhook";
      await send([
        "🩺 سلامت NOYS",...rows,
        env.DB?"🟢 اتصال D1 برقرار":"🔴 اتصال D1 موجود نیست",
        env.TELEGRAM_BOT_TOKEN?"🟢 توکن ربات تنظیم شده":"🔴 توکن ربات تنظیم نشده",
        env.TELEGRAM_WEBHOOK_SECRET?"🟢 راز webhook تنظیم شده":"🔴 راز webhook تنظیم نشده",
        env.COMMENTS_ACTION_SECRET?"🟢 امضای دکمه‌ها تنظیم شده":"🔴 امضای دکمه‌ها تنظیم نشده",
        env.TELEGRAM_ADMIN_USER_ID?"🟢 شناسه مدیر محدود شده":"🟠 فقط chat_id کنترل می‌شود؛ TELEGRAM_ADMIN_USER_ID تنظیم نشده",
        webhookOk?"🟢 webhook متصل است":"🔴 نشانی webhook تأیید نشد",
        webhook?"صف به‌روزرسانی تلگرام: "+telegramNumber(webhook.pending_update_count):"⚠️ وضعیت webhook دریافت نشد",
        env.TELEGRAM_AUTO_PUBLISH==="true"?"🟢 انتشار خودکار فعال است":"🟠 انتشار خودکار غیرفعال است",
        normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID)?"🟢 شناسه کانال تنظیم شده":"🟠 شناسه کانال تنظیم نشده",
        normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID)?"🟢 شناسه گروه تنظیم شده":"🟠 شناسه گروه تنظیم نشده",
        ...(await Promise.all([
          normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID) ? telegramDestinationHealth(env,{id:normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID),type:"channel"}).then(x=>(x.ok?"🟢":"🔴")+" دسترسی کانال"+(x.title?" · "+x.title:"")+(x.error?" — "+x.error:"")) : Promise.resolve("🟠 بررسی کانال انجام نشد؛ شناسه تنظیم نشده"),
          normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID) ? telegramDestinationHealth(env,{id:normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID),type:"group"}).then(x=>(x.ok?"🟢":"🔴")+" دسترسی گروه"+(x.title?" · "+x.title:"")+(x.error?" — "+x.error:"")) : Promise.resolve("🟠 بررسی گروه انجام نشد؛ شناسه تنظیم نشده")
        ])),
        webhook?.last_error_message?"آخرین خطا: "+String(webhook.last_error_message).slice(0,220):""
      ].filter(Boolean).join("\n"));
    } else {
      await send("فرمان شناخته‌شده نیست. برای راهنما /help را بفرست.");
    }
    await telegramAudit(env,update.update_id,"command_"+(command||"unknown"),actorId,chatId,null,null,"ok",{});
  } catch(error) {
    console.error("NOYS Telegram command failed",command,String(error));
    await send("⚠️ اجرای فرمان کامل نشد: "+String(error?.message||"خطای داخلی").slice(0,240));
    await telegramAudit(env,update.update_id,"command_"+(command||"unknown"),actorId,chatId,null,null,"error",{error:String(error).slice(0,300)});
  }
  return true;
}

async function handleTelegramCallback(update, env) {
  const q = update.callback_query;
  const chat = q?.message?.chat;
  const chatId = chat?.id;
  if (!q?.id || String(chatId) !== String(env.TELEGRAM_CHAT_ID)) {
    await telegramAnswerCallback(env, q?.id, "این گفت‌وگو مجاز نیست.", true);
    return;
  }
  if (env.TELEGRAM_ADMIN_USER_ID && String(q.from?.id) !== String(env.TELEGRAM_ADMIN_USER_ID)) {
    await telegramAnswerCallback(env, q.id, "اجازه انجام این عملیات را ندارید.", true);
    return;
  }
  const data = String(q.data || "");
  const websiteChatDelete = data.match(/^wc_del:(\d+)$/);
  const websiteChatDeleteById = data.match(/^wc_del_id:(\d+)$/);
  if (websiteChatDelete || websiteChatDeleteById) {
    if (!env.TELEGRAM_ADMIN_USER_ID || String(q.from?.id) !== String(env.TELEGRAM_ADMIN_USER_ID) || !env.DB) {
      await telegramAnswerCallback(env,q.id,"فقط مدیر اصلی می‌تواند این پیام را حذف کند.",true); return;
    }
    try {
      const value = Number((websiteChatDeleteById || websiteChatDelete)[1]);
      let target = websiteChatDeleteById
        ? await env.DB.prepare("SELECT id,session_id,telegram_message_id FROM website_chat_messages WHERE id=? AND sender='admin'").bind(value).first()
        : null;
      if (!target) target = await env.DB.prepare("SELECT id,session_id,telegram_message_id FROM website_chat_messages WHERE sender='admin' AND telegram_message_id=? ORDER BY id DESC LIMIT 1").bind(value).first();
      if (!target) {
        await telegramAnswerCallback(env,q.id,"این پاسخ در تاریخچه سایت پیدا نشد؛ ممکن است قبلاً حذف شده باشد یا دکمه قدیمی باشد.",true);
        await telegramAudit(env,update.update_id,"website_chat_reply_delete",q.from?.id,chatId,"website_chat",null,"not_found",{callback_data:data});
        return;
      }
      const removed = await env.DB.prepare("DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender='admin'").bind(target.id,target.session_id).run();
      const changes = Number(removed?.meta?.changes ?? removed?.changes ?? 0);
      if (!changes) {
        await telegramAnswerCallback(env,q.id,"دیتابیس پاسخ را حذف نکرد؛ لطفاً دوباره تلاش کن.",true);
        await telegramAudit(env,update.update_id,"website_chat_reply_delete",q.from?.id,chatId,"website_chat",target.session_id,"delete_failed",{message_id:target.id,callback_data:data});
        return;
      }
      await telegramAnswerCallback(env,q.id,"همین پاسخ از تاریخچه چت سایت و پنل حذف شد.");
      try { await telegramApi(env,"editMessageReplyMarkup",{chat_id:chatId,message_id:q.message.message_id,reply_markup:{inline_keyboard:[]}}); } catch(error) { console.error("NOYS chat delete button cleanup failed",String(error)); }
      await telegramAudit(env,update.update_id,"website_chat_reply_delete",q.from?.id,chatId,"website_chat",target.session_id,"ok",{message_id:target.id,telegram_message_id:target.telegram_message_id});
    } catch(error) {
      console.error("NOYS Telegram website chat deletion failed",error&&error.stack?error.stack:String(error));
      await telegramAnswerCallback(env,q.id,"خطا هنگام حذف از تاریخچه سایت: "+String(error?.message||"خطای داخلی").slice(0,120),true);
      await telegramAudit(env,update.update_id,"website_chat_reply_delete",q.from?.id,chatId,"website_chat",null,"error",{error:String(error).slice(0,240),callback_data:data});
    }
    return;
  }
  const feedbackMatch = data.match(/^f\.([0-9a-z]+)\.([vciar])\.([0-9a-z]+)\.([A-Za-z0-9_-]{22})$/);
  if (feedbackMatch) {
    const [, id36, code, exp36, signature] = feedbackMatch;
    const payload=id36+"."+code+"."+exp36;
    const expected=(await signAction(payload,env.COMMENTS_ACTION_SECRET)).slice(0,22);
    const expires=parseInt(exp36,36), id=parseInt(id36,36);
    if(!Number.isSafeInteger(id)||id<1||!safeEqual(signature,expected)||!Number.isFinite(expires)||expires<Math.floor(Date.now()/1000)){
      await telegramAnswerCallback(env,q.id,"این دکمه منقضی یا نامعتبر است.",true); return;
    }
    const status=({v:"in_progress",i:"in_progress",a:"answered",c:"archived",r:"archived"})[code];
    const result=await env.DB.prepare("UPDATE contact_requests SET status=? WHERE id=? AND status!='archived'").bind(status,id).run();
    if(!result?.meta?.changes){await telegramAnswerCallback(env,q.id,"این درخواست پیدا نشد یا قبلاً بایگانی شده است.",true);return;}
    await telegramAnswerCallback(env,q.id,({in_progress:"درخواست به وضعیت در حال بررسی منتقل شد.",answered:"درخواست به‌عنوان پاسخ‌داده‌شده ثبت شد.",archived:"درخواست بایگانی شد."})[status]);
    await telegramApi(env,"editMessageReplyMarkup",{chat_id:chatId,message_id:q.message.message_id,reply_markup:{inline_keyboard:[]}});
    await telegramAudit(env,update.update_id,"feedback_"+status,q.from?.id,chatId,"contact_request",id,"ok",{});
    return;
  }
  const match = data.match(/^n\.([0-9a-z]+)\.([arphu])\.([0-9a-z]+)\.([A-Za-z0-9_-]{22})$/);
  if (!match || !env.COMMENTS_ACTION_SECRET || !env.DB) {
    await telegramAnswerCallback(env, q.id, "دکمه معتبر نیست یا تنظیمات کامل نیست.", true);
    return;
  }
  const [, id36, code, exp36, signature] = match;
  const payload = id36 + "." + code + "." + exp36;
  const expected = (await signAction(payload, env.COMMENTS_ACTION_SECRET)).slice(0, 22);
  const expires = parseInt(exp36, 36);
  const id = parseInt(id36, 36);
  if (!Number.isSafeInteger(id) || id < 1 || !safeEqual(signature, expected) || !Number.isFinite(expires) || expires < Math.floor(Date.now()/1000)) {
    await telegramAnswerCallback(env, q.id, "این دکمه منقضی یا نامعتبر است.", true);
    return;
  }
  const actions = { a: "approve", r: "reject", p: "reply", h: "hide", u: "restore" };
  const action = actions[code];
  if (!action) {
    await telegramAnswerCallback(env, q.id, "عملیات نامعتبر است.", true);
    return;
  }
  if (action === "reply") {
    const comment = await env.DB.prepare("SELECT id,status FROM comments WHERE id=?").bind(id).first();
    if (!comment || comment.status !== "approved") {
      await telegramAnswerCallback(env, q.id, "برای پاسخ‌گویی، ابتدا دیدگاه را تأیید کنید.", true);
      return;
    }
    const marker = await telegramReplyMarker(id, env);
    const sent = await telegramApi(env, "sendMessage", {
      chat_id: chatId,
      text: "پاسخ عمومی را در قالب یک پیام و در پاسخ به همین پیام بفرستید. برای لغو، /cancel را ارسال کنید.\n" + marker,
      reply_to_message_id: q.message.message_id,
      reply_markup: { force_reply: true, input_field_placeholder: "پاسخ عمومی به دیدگاه…" },
    });
    await telegramAnswerCallback(env, q.id, sent ? "منتظر متن پاسخ شما هستم." : "ارسال پیام پاسخ ناموفق بود.", !sent);
    await telegramAudit(env, update.update_id, "comment_reply_prompt", q.from?.id, chatId, "comment", id, sent ? "ok" : "error", {});
    return;
  }
  const now = Math.floor(Date.now()/1000);
  let result, successMessage, state;
  if (action === "approve") {
    result = await env.DB.prepare("UPDATE comments SET status='approved',moderated_at=?,moderated_by='telegram' WHERE id=? AND status='pending'").bind(now,id).run();
    successMessage = "دیدگاه تأیید شد و در سایت نمایش داده می‌شود.";
    state = "approved";
  } else if (action === "reject") {
    result = await env.DB.prepare("UPDATE comments SET status='rejected',moderated_at=?,moderated_by='telegram' WHERE id=? AND status='pending'").bind(now,id).run();
    successMessage = "دیدگاه رد شد.";
    state = "rejected";
  } else if (action === "hide") {
    result = await env.DB.prepare("UPDATE comments SET status='approved',moderated_at=COALESCE(moderated_at,?),moderated_by=COALESCE(moderated_by,'telegram'),hidden_at=?,hidden_by='telegram' WHERE id=? AND ((status='pending') OR (status='approved' AND hidden_at IS NULL))").bind(now,now,id).run();
    successMessage = "دیدگاه از سایت مخفی شد.";
    state = "hidden";
  } else {
    result = await env.DB.prepare("UPDATE comments SET hidden_at=NULL,hidden_by=NULL WHERE id=? AND status='approved' AND hidden_at IS NOT NULL").bind(id).run();
    successMessage = "دیدگاه دوباره در سایت نمایش داده می‌شود.";
    state = "approved";
  }
  if (!result?.meta?.changes) {
    await telegramAnswerCallback(env, q.id, "این دیدگاه قبلاً تغییر کرده یا در وضعیت مناسبی نیست.", true);
    return;
  }
  await telegramAnswerCallback(env, q.id, successMessage);
  await telegramEditKeyboard(env, chatId, { messageId: q.message.message_id, commentId: id }, state);
  await telegramAudit(env, update.update_id, "comment_" + action, q.from?.id, chatId, "comment", id, "ok", { state });
}
async function handleTelegramReply(update, env) {
  const message = update.message;
  if (!message?.reply_to_message || String(message.chat?.id) !== String(env.TELEGRAM_CHAT_ID)) return;
  if (env.TELEGRAM_ADMIN_USER_ID && String(message.from?.id) !== String(env.TELEGRAM_ADMIN_USER_ID)) return;
  const prompt = String(message.reply_to_message.text || "");
  const markerMatch = prompt.match(/\[noys-reply:([0-9a-z]+):([0-9a-z]+):([A-Za-z0-9_-]{22})\]/);
  if (!markerMatch) return;
  const [, id36, exp36, signature] = markerMatch;
  const payload = "reply." + id36 + "." + exp36;
  const expected = (await signAction(payload, env.COMMENTS_ACTION_SECRET)).slice(0,22);
  const id = parseInt(id36,36), expires = parseInt(exp36,36);
  if (!safeEqual(signature,expected) || !Number.isSafeInteger(id) || id<1 || !Number.isFinite(expires) || expires<Math.floor(Date.now()/1000)) {
    await telegramApi(env,"sendMessage",{chat_id:message.chat.id,text:"درخواست پاسخ منقضی یا نامعتبر است."});
    return;
  }
  const replyText = clean(message.text,2000);
  if (replyText === "/cancel") {
    await telegramApi(env,"sendMessage",{chat_id:message.chat.id,text:"پاسخ‌گویی لغو شد."});
    return;
  }
  if (replyText.length<2) {
    await telegramApi(env,"sendMessage",{chat_id:message.chat.id,text:"متن پاسخ باید حداقل دو نویسه داشته باشد. لطفاً دوباره در پاسخ به پیام قبلی ارسال کنید."});
    return;
  }
  const saved = await env.DB.prepare("UPDATE comments SET admin_reply=?,admin_replied_at=?,admin_replied_by='telegram' WHERE id=? AND status='approved'").bind(replyText,Math.floor(Date.now()/1000),id).run();
  await telegramApi(env,"sendMessage",{chat_id:message.chat.id,text:saved.meta?.changes?"پاسخ با موفقیت در سایت نویز ثبت و منتشر شد.":"پاسخ ثبت نشد؛ ممکن است دیدگاه دیگر تأییدشده نباشد.",reply_to_message_id:message.message_id});
  await telegramAudit(env, update.update_id, "comment_reply", message.from?.id, message.chat.id, "comment", id, saved.meta?.changes ? "ok" : "conflict", {});
}
async function moderateTelegramGroupMessage(update, env) {
  const message = update.message;
  if (!message || !normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID) || normalizeTelegramDestinationId(message.chat?.id) !== normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID) || message.from?.is_bot) return false;
  const actorId = String(message.from?.id || "");
  const ownerId = String(env.TELEGRAM_ADMIN_USER_ID || "");
  const body = String(message.text || message.caption || "").trim();
  const entities = [...(message.entities || []), ...(message.caption_entities || [])];
  const hasEntityLink = entities.some(entity => entity.type === "url" || entity.type === "text_link");
  const hasUrl = /(?:https?:\/\/|www\.|t\.me\/|telegram\.me\/)/i.test(body);
  if ((hasEntityLink || hasUrl) && (!ownerId || actorId !== ownerId)) {
    const deletion = await telegramApiRequest(env, "deleteMessage", { chat_id: message.chat.id, message_id: message.message_id });
    await telegramAudit(env, update.update_id, "group_link_blocked", message.from?.id, message.chat.id, "message", message.message_id, deletion.ok ? "deleted" : "delete_failed", { error: deletion.ok ? null : String(deletion.error || "").slice(0, 180) });
    if (!deletion.ok) console.error("NOYS Telegram moderation could not delete unauthorized link", deletion.error);
    return true;
  }
  if (!body || body.startsWith("/")) return false;
  try {
    const now = Math.floor(Date.now() / 1000);
    const hash = await sha256(body.toLowerCase().replace(/\s+/g, " ").trim());
    const duplicate = await env.DB.prepare("SELECT id FROM telegram_group_moderation WHERE chat_id=? AND user_id=? AND content_hash=? AND created_at>? LIMIT 1").bind(String(message.chat.id), actorId, hash, now - 600).first();
    if (duplicate) {
      const deletion = await telegramApiRequest(env, "deleteMessage", { chat_id: message.chat.id, message_id: message.message_id });
      await telegramAudit(env, update.update_id, "group_duplicate_blocked", message.from?.id, message.chat.id, "message", message.message_id, deletion.ok ? "deleted" : "delete_failed", { error: deletion.ok ? null : String(deletion.error || "").slice(0, 180) });
      return true;
    }
    await env.DB.prepare("INSERT INTO telegram_group_moderation(chat_id,user_id,content_hash,created_at) VALUES(?,?,?,?)").bind(String(message.chat.id), actorId, hash, now).run();
    await env.DB.prepare("DELETE FROM telegram_group_moderation WHERE created_at<?").bind(now - 86400).run();
  } catch (error) {
    console.error("NOYS Telegram duplicate moderation check failed", String(error));
  }
  return false;
}
async function telegramWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "Method not allowed" },405,{allow:"POST"});
  const supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
  if (!env.TELEGRAM_WEBHOOK_SECRET || !safeEqual(supplied,env.TELEGRAM_WEBHOOK_SECRET)) return json({error:"Unauthorized"},401);
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID || !env.COMMENTS_ACTION_SECRET || !env.DB) return json({error:"Telegram integration is not configured."},503);
  let update;
  try { update = await request.json(); } catch { return json({error:"Invalid JSON"},400); }
  try {
    if (update.callback_query) await handleTelegramCallback(update,env);
    else if (update.message) {
      const removed = await moderateTelegramGroupMessage(update, env);
      if (!removed) {
        const handled = await handleTelegramCommand(update,env);
        if (!handled) { const chatHandled=await handleTelegramWebsiteChatReply(update,env); if(!chatHandled) await handleTelegramReply(update,env); }
      }
    }
    return json({ok:true});
  } catch (error) {
    console.error("NOYS Telegram webhook processing failed", String(error));
    await telegramAudit(env,update?.update_id,"webhook_error",update?.message?.from?.id||update?.callback_query?.from?.id,
      update?.message?.chat?.id||update?.callback_query?.message?.chat?.id,null,null,"error",{error:String(error).slice(0,300)});
    return json({ok:true});
  }
}

async function commentAction(request, env) {
  const url = new URL(request.url);
  const payload = url.searchParams.get("payload") || "";
  const signature = url.searchParams.get("sig") || "";
  if (!env.COMMENTS_ACTION_SECRET || !/^(\d+)\.(approve|reject|reply|hide|restore)\.(\d+)$/.test(payload) || !signature) {
    return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><title>پیوند نامعتبر</title><p>پیوند مدیریت دیدگاه معتبر نیست.</p></html>", 400);
  }
  const expected = await signAction(payload, env.COMMENTS_ACTION_SECRET);
  const [idText, action, expiresText] = payload.split(".");
  if (!safeEqual(signature, expected) || Number(expiresText) < Math.floor(Date.now() / 1000)) {
    return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><title>پیوند منقضی</title><p>این پیوند معتبر نیست یا مهلتش تمام شده است.</p></html>", 403);
  }
  if (action === "reply") {
    const comment = await env.DB.prepare("SELECT id,status FROM comments WHERE id=?").bind(Number(idText)).first();
    if (!comment || comment.status !== "approved") return html("<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><p>فقط برای دیدگاه‌های تأییدشده می‌توان پاسخ عمومی ثبت کرد.</p></html>", 409);
    if (request.method === "GET") {
      const form = "<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>پاسخ به دیدگاه | NOYS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{width:min(92vw,560px);padding:26px;border:1px solid #343946;border-radius:16px;background:#171a23}textarea{box-sizing:border-box;width:100%;min-height:180px;padding:12px;border:1px solid #454b59;border-radius:10px;background:#10131b;color:#fff;font:inherit}button{margin-top:14px;padding:11px 22px;border:0;border-radius:9px;background:#fff200;color:#171717;font:inherit;cursor:pointer}</style><main class=\"box\"><h2>پاسخ عمومی به دیدگاه</h2><p>این پاسخ پس از ثبت، زیر دیدگاه اصلی در سایت نمایش داده می‌شود.</p><form method=\"post\" action=\"/api/v1/comments/action?payload=" + encodeURIComponent(payload) + "&sig=" + encodeURIComponent(signature) + "\"><label for=\"reply\">متن پاسخ</label><textarea id=\"reply\" name=\"reply\" maxlength=\"2000\" required></textarea><button type=\"submit\">ثبت و انتشار پاسخ</button></form></main></html>";
      return html(form);
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "GET, POST" });
    const origin = request.headers.get("origin") || "";
    if (origin && origin !== WORKER_ORIGIN) return json({ error: "درخواست نامعتبر است." }, 403);
    let reply = "";
    try { reply = clean((await request.formData()).get("reply"), 2000); } catch { return json({ error: "متن پاسخ معتبر نیست." }, 400); }
    if (reply.length < 2) return html("<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><p>پاسخ باید حداقل دو نویسه داشته باشد.</p></html>", 400);
    const saved = await env.DB.prepare("UPDATE comments SET admin_reply=?,admin_replied_at=?,admin_replied_by='telegram-link' WHERE id=? AND status='approved'").bind(reply, Math.floor(Date.now()/1000), Number(idText)).run();
    if (!saved.meta?.changes) return html("<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><p>پاسخ ثبت نشد؛ ممکن است دیدگاه دیگر تأییدشده نباشد.</p></html>", 409);
    return html("<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>پاسخ منتشر شد</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{padding:28px;border:1px solid #343946;border-radius:16px;background:#171a23;text-align:center}</style><main class=\"box\"><h2>پاسخ با موفقیت ثبت شد.</h2><p>پاسخ عمومی زیر دیدگاه در سایت NOYS نمایش داده می‌شود.</p><a href=\"https://noysdc.ir\">بازگشت به نویز</a></main></html>");
  }
  if (request.method === "GET") {
    const labels = { approve: "تأیید دیدگاه", reject: "رد دیدگاه", hide: "مخفی‌کردن دیدگاه از سایت", restore: "بازگرداندن دیدگاه به سایت" };
    const label = labels[action] || "مدیریت دیدگاه";
    const color = action === "approve" || action === "restore" ? "#3d9b69" : "#b44c4c";
    return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label} | NOYS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{width:min(90vw,420px);padding:28px;border:1px solid #343946;border-radius:16px;background:#171a23;text-align:center}button{margin-top:16px;padding:12px 24px;border:0;border-radius:9px;background:${color};color:white;font:inherit;cursor:pointer}</style><main class="box"><h2>${label}</h2><p>برای نهایی شدن این عملیات، دکمه زیر را بزنید.</p><form method="post" action="/api/v1/comments/action?payload=${encodeURIComponent(payload)}&sig=${encodeURIComponent(signature)}"><button type="submit">تأیید نهایی</button></form></main></html>`);
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "GET, POST" });
  let result;
  let message;
  if (action === "hide" || action === "restore") {
    result = action === "hide"
      ? await env.DB.prepare("UPDATE comments SET hidden_at=?,hidden_by='telegram-link' WHERE id=? AND status='approved' AND hidden_at IS NULL").bind(Math.floor(Date.now() / 1000), Number(idText)).run()
      : await env.DB.prepare("UPDATE comments SET hidden_at=NULL,hidden_by=NULL WHERE id=? AND status='approved' AND hidden_at IS NOT NULL").bind(Number(idText)).run();
    message = result.meta?.changes
      ? (action === "hide" ? "دیدگاه از سایت مخفی شد." : "دیدگاه دوباره در سایت نمایش داده می‌شود.")
      : "این دیدگاه در وضعیت مناسبی برای این عملیات نیست یا قبلاً تغییر کرده است.";
  } else {
    const status = action === "approve" ? "approved" : "rejected";
    result = await env.DB.prepare(
      "UPDATE comments SET status=?,moderated_at=?,moderated_by='telegram-link' WHERE id=? AND status='pending'"
    ).bind(status, Math.floor(Date.now() / 1000), Number(idText)).run();
    message = result.meta?.changes
      ? (action === "approve" ? "دیدگاه با موفقیت تأیید شد و در سایت نمایش داده می‌شود." : "دیدگاه رد شد و در سایت نمایش داده نمی‌شود.")
      : "این دیدگاه قبلاً بررسی شده یا دیگر در صف انتظار نیست.";
  }
  return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نتیجه مدیریت دیدگاه | NOYS</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090b12;color:#f5f6fa;font:15px/2 Tahoma,Arial}.box{width:min(90vw,420px);padding:28px;border:1px solid #343946;border-radius:16px;background:#171a23;text-align:center}a{color:#fff200}</style><main class="box"><h2>مدیریت دیدگاه</h2><p>${message}</p><a href="/admin/comments/">بازگشت به مدیریت دیدگاه‌ها</a></main></html>`, result.meta?.changes ? 200 : 409);
}

const CONTACT_TYPES = {
  topic_suggestion: "پیشنهاد موضوع مستند",
  article_error: "گزارش اشکال مقاله",
  documentary_tip: "ارسال اطلاعات و سرنخ",
  collaboration: "درخواست همکاری",
  general_contact: "ارتباط با مدیریت"
};
const CONTACT_TOPICS = {
  topic_suggestion: ["کسب‌وکارهای سایه","کلاهبرداری و فریب","بازار سیاه و قاچاق","پرونده‌های واقعی","شخصیت‌ها و ماجراهای تاریخی","سایر"],
  article_error: ["اطلاعات نادرست","اشتباه تاریخی یا زمانی","نام یا آمار نادرست","لینک خراب یا منبع نامعتبر","نکته تکمیلی","سایر"],
  documentary_tip: ["معرفی منبع و گزارش","سند و مدرک","شاهد یا تجربه مستقیم","اطلاعات تکمیلی یک پرونده","معرفی پرونده تازه","سایر"],
  collaboration: ["پژوهش و راستی‌آزمایی","ترجمه و ویرایش","نویسندگی و روایت","صدا و تدوین","تصویر و تولید سه‌بعدی","همکاری رسانه‌ای","سایر"],
  general_contact: ["انتقاد و پیشنهاد","مشکل فنی سایت","تبلیغات و حمایت","رسانه و روابط عمومی","سایر"]
};
async function contactRateAllowed(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hash((env.RATE_LIMIT_SECRET || "") + ":contact:" + ip);
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    "INSERT INTO contact_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) " +
    "ON CONFLICT(ip_hash) DO UPDATE SET " +
    "request_count=CASE WHEN excluded.window_start-contact_rate_limits.window_start>=3600 THEN 1 ELSE contact_rate_limits.request_count+1 END, " +
    "window_start=CASE WHEN excluded.window_start-contact_rate_limits.window_start>=3600 THEN excluded.window_start ELSE contact_rate_limits.window_start END " +
    "RETURNING request_count"
  ).bind(ipHash, now).first();
  return { allowed: Number(row?.request_count || 0) <= 5, ipHash };
}
async function notifyContactTelegram(env, item) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  const extra = item.metadata || {};
  const message = [
    "📩 درخواست جدید در NOYS · #" + item.id,
    "نوع: " + (CONTACT_TYPES[item.request_type] || item.request_type),
    "موضوع دسته‌بندی: " + (item.topic || "—"),
    "نام: " + item.name,
    "ایمیل: " + (item.email || "ثبت نشده"),
    "تلگرام: " + (item.telegram || "ثبت نشده"),
    "عنوان: " + (item.subject || "—"),
    "صفحه مرتبط: " + (item.page_path || "—"),
    ...Object.entries(extra).filter(([k,v]) => v).map(([k,v]) => k + ": " + v),
    "",
    item.message,
    "",
    "مدیریت کامل: " + WORKER_ORIGIN + "/admin/requests/"
  ].join("\n");
  try {
    const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID, text: message, disable_web_page_preview: true,
        ...(env.COMMENTS_ACTION_SECRET && env.TELEGRAM_WEBHOOK_SECRET ? { reply_markup: { inline_keyboard: [[
          { text: "در حال بررسی", callback_data: await telegramContactButtonData(item.id, "i", env) },
          { text: "پاسخ داده شد", callback_data: await telegramContactButtonData(item.id, "a", env) },
          { text: "بایگانی", callback_data: await telegramContactButtonData(item.id, "r", env) }
        ]] } } : {})
      })
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.ok) {
      console.error("NOYS contact Telegram notification failed", response.status, result?.description || "Telegram API error");
      return false;
    }
    return true;
  } catch (error) {
    console.error("NOYS contact Telegram notification failed", String(error));
    return false;
  }
}

function chatCors(r,o){if(o!==ORIGIN)return r;const h=new Headers(r.headers);h.set("access-control-allow-origin",ORIGIN);h.set("access-control-allow-methods","GET, POST, DELETE, OPTIONS");h.set("access-control-allow-headers","content-type, x-noys-chat-token");h.set("access-control-max-age","86400");h.set("vary","Origin");return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});}
async function chatSession(req,env){const t=req.headers.get("x-noys-chat-token")||"";if(!/^[A-Za-z0-9_-]{40,100}$/.test(t))return null;const h=await hash("noys-website-chat:"+t),s=await env.DB.prepare("SELECT id,name,status FROM website_chat_sessions WHERE token_hash=? AND status='open'").bind(h).first();if(s)await env.DB.prepare("UPDATE website_chat_sessions SET last_seen_at=? WHERE id=?").bind(Math.floor(Date.now()/1000),s.id).run();return s;}
async function websiteChatRateAllowed(req,env){const ip=req.headers.get("cf-connecting-ip")||"unknown",key=await hash(env.RATE_LIMIT_SECRET+":website-chat:"+ip),now=Math.floor(Date.now()/1000);const r=await env.DB.prepare("INSERT INTO website_chat_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET request_count=CASE WHEN excluded.window_start-website_chat_rate_limits.window_start>=3600 THEN 1 ELSE website_chat_rate_limits.request_count+1 END,window_start=CASE WHEN excluded.window_start-website_chat_rate_limits.window_start>=3600 THEN excluded.window_start ELSE website_chat_rate_limits.window_start END RETURNING request_count").bind(key,now).first();return Number(r?.request_count||0)<=25;}
async function websiteChatTelegram(env,s,msg,page,title){const exp=(Math.floor(Date.now()/1000)+180*86400).toString(36),id=s.id.toString(36),payload="website-chat."+id+"."+exp,sig=(await signAction(payload,env.COMMENTS_ACTION_SECRET)).slice(0,22);const text=["💬 NOYS WEBSITE CHAT","🌐 پیام از وب‌سایت نویز","👤 نام مخاطب: "+s.name,"🆔 گفت‌وگو: #"+s.id,"📄 صفحه: "+(title||page||"صفحه اصلی"),"🔗 https://noysdc.ir"+(page||"/"),"","پیام مخاطب:",msg,"","↩️ برای پاسخ به همین پیام Reply بزنید؛ پاسخ در چت سایت نمایش داده می‌شود.","[noys-chat:"+id+":"+exp+":"+sig+"]"].join("\n");return !!(await telegramApi(env,"sendMessage",{chat_id:env.TELEGRAM_CHAT_ID,text,disable_web_page_preview:true}));}
async function websiteChatApi(req,env){const origin=req.headers.get("origin")||"",url=new URL(req.url);if(req.method==="OPTIONS"){if(origin!==ORIGIN)return new Response(null,{status:403});return chatCors(new Response(null,{status:204}),origin);}if(origin!==ORIGIN)return json({error:"درخواست از مبدأ مجاز ارسال نشده است."},403);if(!env.DB||!env.RATE_LIMIT_SECRET||!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID||!env.COMMENTS_ACTION_SECRET)return chatCors(json({error:"گفت‌وگوی آنلاین هنوز پیکربندی نشده است."},503),origin);
if(req.method==="POST"&&url.pathname==="/api/v1/chat/start"){let b;try{b=await req.json();}catch{return chatCors(json({error:"درخواست نامعتبر است."},400),origin);}if(clean(b?.website,200))return chatCors(json({ok:true},202),origin);const name=clean(b?.name,80),token=String(b?.token||"");if(name.length<2||!/^[A-Za-z0-9_-]{40,100}$/.test(token))return chatCors(json({error:"نام یا شناسه گفت‌وگو معتبر نیست."},400),origin);const key=await hash("noys-website-chat:"+token),now=Math.floor(Date.now()/1000);let s=await env.DB.prepare("SELECT id,name FROM website_chat_sessions WHERE token_hash=? AND status='open'").bind(key).first();if(s)await env.DB.prepare("UPDATE website_chat_sessions SET name=?,last_seen_at=? WHERE id=?").bind(name,now,s.id).run();else{if(!await websiteChatRateAllowed(req,env))return chatCors(json({error:"تعداد درخواست‌های گفت‌وگو زیاد است. کمی بعد دوباره تلاش کن."},429,{"retry-after":"3600"}),origin);const ip=await hash(env.RATE_LIMIT_SECRET+":website-chat-start:"+(req.headers.get("cf-connecting-ip")||"unknown")),r=await env.DB.prepare("INSERT INTO website_chat_sessions(token_hash,name,status,created_at,last_seen_at,ip_hash) VALUES(?,?,'open',?,?,?)").bind(key,name,now,now,ip).run();s={id:r.meta?.last_row_id,name};}return chatCors(json({ok:true,conversation_id:s.id,name}),origin);}
if(req.method==="DELETE"&&url.pathname==="/api/v1/chat/session"){const token=req.headers.get("x-noys-chat-token")||"";if(!/^[A-Za-z0-9_-]{40,100}$/.test(token))return chatCors(json({error:"شناسه گفت‌وگو معتبر نیست."},401),origin);const tokenHash=await hash("noys-website-chat:"+token),result=await env.DB.prepare("DELETE FROM website_chat_sessions WHERE token_hash=?").bind(tokenHash).run();return chatCors(json({ok:true,deleted:Number(result.meta?.changes||0)>0}),origin);}const s=await chatSession(req,env);if(!s)return chatCors(json({error:"نشست گفت‌وگو معتبر نیست؛ نام خود را دوباره وارد کنید.",code:"CHAT_SESSION_INVALID"},401),origin);
if(req.method==="POST"&&url.pathname==="/api/v1/chat/messages/delete"){let b;try{b=await req.json();}catch{return chatCors(json({error:"شناسه پیام معتبر نیست."},400),origin);}const messageId=Number(b?.message_id);if(!Number.isSafeInteger(messageId)||messageId<1)return chatCors(json({error:"شناسه پیام معتبر نیست."},400),origin);const removed=await env.DB.prepare("DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender='visitor'").bind(messageId,s.id).run();const changes=Number(removed?.meta?.changes??removed?.changes??0);if(!changes)return chatCors(json({error:"پیام پیدا نشد یا قابل حذف نیست."},404),origin);return chatCors(json({ok:true,deleted:true,message_id:messageId,telegram_copy_retained:true}),origin);}
if(req.method==="GET"&&url.pathname==="/api/v1/chat/messages"){if(url.searchParams.get("sync")==="1"){const r=await env.DB.prepare("SELECT id,sender,body,created_at FROM website_chat_messages WHERE session_id=? ORDER BY id DESC LIMIT 100").bind(s.id).all();return chatCors(json({messages:(r.results||[]).reverse(),conversation_id:s.id}),origin);}const after=Math.max(0,Math.min(Number(url.searchParams.get("after")||0),2147483647)),r=await env.DB.prepare("SELECT id,sender,body,created_at FROM website_chat_messages WHERE session_id=? AND id>? ORDER BY id LIMIT 100").bind(s.id,after).all();return chatCors(json({messages:r.results||[],conversation_id:s.id}),origin);}
if(req.method==="POST"&&url.pathname==="/api/v1/chat/messages"){let b;try{b=await req.json();}catch{return chatCors(json({error:"درخواست نامعتبر است."},400),origin);}if(clean(b?.website,200))return chatCors(json({ok:true},202),origin);const msg=clean(b?.message,2000),page=clean(b?.page_path,500),title=clean(b?.page_title,160);if(!msg)return chatCors(json({error:"متن پیام خالی است."},400),origin);if(page&&(!page.startsWith("/")||page.startsWith("//")||/[?#\u0000-\u001f]/.test(page)))return chatCors(json({error:"نشانی صفحه معتبر نیست."},400),origin);if(!await websiteChatRateAllowed(req,env))return chatCors(json({error:"تعداد پیام‌ها زیاد است. کمی بعد دوباره تلاش کن."},429,{"retry-after":"3600"}),origin);const now=Math.floor(Date.now()/1000),r=await env.DB.prepare("INSERT INTO website_chat_messages(session_id,sender,body,created_at) VALUES(?,'visitor',?,?)").bind(s.id,msg,now).run(),notified=await websiteChatTelegram(env,s,msg,page,title);await env.DB.prepare("UPDATE website_chat_messages SET telegram_notified=? WHERE id=?").bind(notified?1:0,r.meta?.last_row_id).run();return chatCors(json({ok:true,message_id:r.meta?.last_row_id,telegram_notified:notified}),origin);}
return chatCors(json({error:"Not found"},404),origin);}
async function handleTelegramWebsiteChatReply(update,env){const m=update.message;if(!m?.reply_to_message||String(m.chat?.id)!==String(env.TELEGRAM_CHAT_ID))return false;if(!env.TELEGRAM_ADMIN_USER_ID||String(m.from?.id)!==String(env.TELEGRAM_ADMIN_USER_ID))return false;
 const command=String(m.text||"").trim();
 if(/^\/(?:delete_chat_reply|حذف_پاسخ)(?:@[A-Za-z0-9_]+)?$/i.test(command)){
  const confirmationRef=String(m.reply_to_message.text||"").match(/\[noys-chat-reply:(\d+)\]/);const target=confirmationRef?await env.DB.prepare("SELECT id,session_id FROM website_chat_messages WHERE id=? AND sender='admin'").bind(Number(confirmationRef[1])).first():await env.DB.prepare("SELECT id,session_id FROM website_chat_messages WHERE sender='admin' AND telegram_message_id=?").bind(Number(m.reply_to_message.message_id)).first();
  if(!target){await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:"این پیام به‌عنوان پاسخ چت سایت ثبت نشده است؛ فقط پاسخ‌هایی که از این پس در تلگرام ثبت شوند از این روش قابل حذف‌اند.",reply_to_message_id:m.message_id});return true;}
  const removed=await env.DB.prepare("DELETE FROM website_chat_messages WHERE id=? AND session_id=? AND sender='admin'").bind(target.id,target.session_id).run();
  await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:removed.meta?.changes?"✅ پاسخ از تاریخچه سایت و پنل حذف شد. نسخه پیام در تلگرام را جداگانه می‌توانی پاک کنی.":"این پاسخ قبلاً حذف شده یا پیدا نشد.",reply_to_message_id:m.message_id});
  await telegramAudit(env,update.update_id,"website_chat_reply_delete",m.from?.id,m.chat.id,"website_chat",target.session_id,removed.meta?.changes?"ok":"not_found",{message_id:target.id});
  return true;
 }
 const hit=String(m.reply_to_message.text||"").match(/\[noys-chat:([0-9a-z]+):([0-9a-z]+):([A-Za-z0-9_-]{22})\]/);if(!hit)return false;const [,id36,exp,sig]=hit,id=parseInt(id36,36),expires=parseInt(exp,36),payload="website-chat."+id36+"."+exp,expected=(await signAction(payload,env.COMMENTS_ACTION_SECRET)).slice(0,22);if(!Number.isSafeInteger(id)||id<1||expires<Math.floor(Date.now()/1000)||!safeEqual(sig,expected)){await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:"پیوند پاسخ گفت‌وگو نامعتبر یا منقضی شده است."});return true;}const s=await env.DB.prepare("SELECT id,name,status FROM website_chat_sessions WHERE id=?").bind(id).first(),reply=clean(m.text,2000);if(reply==="/cancel"){await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:"پاسخ‌گویی به گفت‌وگوی سایت لغو شد.",reply_to_message_id:m.message_id});return true;}if(!s||s.status!=="open"||!reply){await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:"گفت‌وگو بسته است یا متن پاسخ خالی است.",reply_to_message_id:m.message_id});return true;}const r=await env.DB.prepare("INSERT OR IGNORE INTO website_chat_messages(session_id,sender,body,created_at,telegram_update_id,telegram_message_id) VALUES(?,'admin',?,?,?,?)").bind(id,reply,Math.floor(Date.now()/1000),Number(update.update_id),Number(m.message_id)).run();const saved=r.meta?.changes?await env.DB.prepare("SELECT id FROM website_chat_messages WHERE telegram_update_id=? AND sender='admin'").bind(Number(update.update_id)).first():null;const savedId=Number(saved?.id||r.meta?.last_row_id||0);await telegramApi(env,"sendMessage",{chat_id:m.chat.id,text:r.meta?.changes?"✅ پاسخ شما برای «"+s.name+"» در چت سایت ثبت شد. از دکمه زیر می‌توانی همین پاسخ را از تاریخچه سایت حذف کنی.\n[noys-chat-reply:"+savedId+"]":"این پاسخ قبلاً ثبت شده یا ذخیره نشد.",reply_to_message_id:m.message_id,reply_markup:r.meta?.changes&&savedId>0?{inline_keyboard:[[{text:"🗑 حذف این پاسخ از تاریخچه سایت",callback_data:"wc_del_id:"+savedId}]]}:undefined});await telegramAudit(env,update.update_id,"website_chat_reply",m.from?.id,m.chat.id,"website_chat",id,"ok",{});return true;}


async function adminWebsiteChatApi(request,env,path){
 const url=new URL(request.url);
 if(path==="/admin/api/chat/sessions"&&request.method==="GET"){
  const rows=await env.DB.prepare("SELECT s.id,s.name,s.status,s.created_at,s.last_seen_at,(SELECT COUNT(*) FROM website_chat_messages m WHERE m.session_id=s.id) AS message_count,(SELECT body FROM website_chat_messages m WHERE m.session_id=s.id ORDER BY m.id DESC LIMIT 1) AS last_message FROM website_chat_sessions s ORDER BY s.last_seen_at DESC LIMIT 100").all();
  return json({sessions:rows.results||[]});
 }
 if(path==="/admin/api/chat/messages"&&request.method==="GET"){
  const id=Number(url.searchParams.get("id"));
  if(!Number.isSafeInteger(id)||id<1)return json({error:"شناسه گفت‌وگو معتبر نیست."},400);
  const session=await env.DB.prepare("SELECT id,name,status FROM website_chat_sessions WHERE id=?").bind(id).first();
  if(!session)return json({error:"گفت‌وگو پیدا نشد."},404);
  const rows=await env.DB.prepare("SELECT id,sender,body,created_at FROM website_chat_messages WHERE session_id=? ORDER BY id ASC LIMIT 1000").bind(id).all();
  return json({session,messages:rows.results||[]});
 }
 if(path==="/admin/api/chat/reply"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await request.json();}catch{return json({error:"درخواست نامعتبر است."},400);}
  const id=Number(b?.id),message=clean(b?.message,2000);
  if(!Number.isSafeInteger(id)||id<1||!message)return json({error:"گفت‌وگو یا متن پاسخ معتبر نیست."},400);
  const session=await env.DB.prepare("SELECT id,name,status FROM website_chat_sessions WHERE id=?").bind(id).first();
  if(!session)return json({error:"گفت‌وگو پیدا نشد."},404);
  if(session.status!=="open")return json({error:"این گفت‌وگو بایگانی شده است؛ ابتدا آن را دوباره فعال کنید."},409);
  const now=Math.floor(Date.now()/1000);
  const result=await env.DB.prepare("INSERT INTO website_chat_messages(session_id,sender,body,created_at) VALUES(?,'admin',?,?)").bind(id,message,now).run();
  await env.DB.prepare("UPDATE website_chat_sessions SET last_seen_at=? WHERE id=?").bind(now,id).run();
  let telegramNotified=false;
  try{telegramNotified=!!(await telegramApi(env,"sendMessage",{chat_id:env.TELEGRAM_CHAT_ID,text:["↗️ پاسخ از پنل مدیریت NOYS","👤 مخاطب: "+session.name,"🆔 گفت‌وگو: #"+id,"","پاسخ ثبت‌شده:","",message].join("\n"),disable_web_page_preview:true}));}catch(error){console.error("NOYS website chat admin reply Telegram notice failed",String(error));}
  return json({ok:true,telegram_notified:telegramNotified,message:{id:result.meta?.last_row_id,sender:"admin",body:message,created_at:now}});
 }
 if(path==="/admin/api/chat/messages/delete"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await request.json();}catch{return json({error:"شناسه پیام معتبر نیست."},400);}
  const sessionId=Number(b?.session_id),messageId=Number(b?.message_id);
  if(!Number.isSafeInteger(sessionId)||sessionId<1||!Number.isSafeInteger(messageId)||messageId<1)return json({error:"شناسه پیام معتبر نیست."},400);
  const result=await env.DB.prepare("DELETE FROM website_chat_messages WHERE id=? AND session_id=?").bind(messageId,sessionId).run();
  if(!Number(result.meta?.changes||0))return json({error:"پیام پیدا نشد یا قبلاً حذف شده است."},404);
  return json({ok:true,deleted:true,message_id:messageId});
 }
 if(path==="/admin/api/chat/sessions/delete"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await request.json();}catch{return json({error:"شناسه گفت‌وگو معتبر نیست."},400);}
  const id=Number(b?.id);if(!Number.isSafeInteger(id)||id<1)return json({error:"شناسه گفت‌وگو معتبر نیست."},400);
  const r=await env.DB.prepare("DELETE FROM website_chat_sessions WHERE id=?").bind(id).run();
  return json({ok:true,deleted:Number(r.meta?.changes||0)>0});
 }
 if(path==="/admin/api/chat/sessions/close"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await request.json();}catch{return json({error:"شناسه گفت‌وگو معتبر نیست."},400);}
  const id=Number(b?.id);if(!Number.isSafeInteger(id)||id<1)return json({error:"شناسه گفت‌وگو معتبر نیست."},400);
  const r=await env.DB.prepare("UPDATE website_chat_sessions SET status='closed' WHERE id=? AND status='open'").bind(id).run();
  return json({ok:true,closed:Number(r.meta?.changes||0)>0});
 }
 return json({error:"Not found"},404);
}
function websiteChatAdminDashboard(){
 const content='<div class="notice">پیام‌های سایت و پاسخ‌های تلگرام در یک گفت‌وگوی مشترک ذخیره می‌شوند. پاسخ از پنل یا تلگرام در همان تاریخچه برای مخاطب نمایش داده می‌شود.</div><section class="card"><div class="section-head"><h2>گفت‌وگوهای سایت</h2><button class="btn" id="chat-refresh" type="button">به‌روزرسانی</button></div><div id="chat-admin-status" class="sub">در حال دریافت…</div><div class="table-wrap"><table><thead><tr><th>مخاطب</th><th>وضعیت</th><th>پیام‌ها</th><th>آخرین فعالیت</th><th>آخرین پیام</th><th>مدیریت</th></tr></thead><tbody id="chat-admin-rows"></tbody></table></div></section><section class="card" id="chat-thread-card" style="margin-top:16px"><div class="section-head"><h2 id="chat-thread-title">متن گفت‌وگو</h2><span class="sub" id="chat-thread-meta">برای مشاهده، یک گفتگو را انتخاب کن.</span></div><div id="chat-thread" dir="rtl" style="display:flex;flex-direction:column;gap:10px;max-height:430px;overflow:auto;padding:12px;background:rgba(127,127,127,.06);border:1px solid var(--noys-line);border-radius:12px;min-height:110px"></div><form id="chat-reply-form" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;margin-top:12px"><textarea id="chat-reply-text" rows="2" maxlength="2000" placeholder="پاسخ را بنویس…" required style="width:100%;min-width:0;padding:11px;border:1px solid var(--noys-line);border-radius:10px;background:transparent;color:inherit;font:inherit"></textarea><button class="btn primary" id="chat-reply-send" type="submit" disabled>ارسال پاسخ</button></form><div class="sub" id="chat-reply-status" role="status" style="margin-top:8px"></div></section>';
 const script='<script>(()=>{const rows=document.getElementById("chat-admin-rows"),status=document.getElementById("chat-admin-status"),thread=document.getElementById("chat-thread"),title=document.getElementById("chat-thread-title"),meta=document.getElementById("chat-thread-meta"),form=document.getElementById("chat-reply-form"),input=document.getElementById("chat-reply-text"),send=document.getElementById("chat-reply-send"),replyStatus=document.getElementById("chat-reply-status");let selected=0,lastMessage=0,sessions=[];async function call(path,body){const r=await fetch(path,{method:body?"POST":"GET",headers:body?{"content-type":"application/json"}:{},body:body?JSON.stringify(body):undefined,cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error([d.error,d.detail].filter(Boolean).join(" — ")||"درخواست انجام نشد");return d;}function drawMessages(messages,reset){const atBottom=thread.scrollHeight-thread.scrollTop-thread.clientHeight<48;thread.replaceChildren();lastMessage=0;for(const m of messages||[]){const item=document.createElement("article");item.style.cssText="max-width:88%;align-self:"+(m.sender==="admin"?"flex-start":"flex-end")+";padding:10px 12px;border-radius:12px;border:1px solid var(--noys-line);background:"+(m.sender==="admin"?"rgba(215,197,65,.12)":"rgba(127,127,127,.10)")+";white-space:pre-wrap;overflow-wrap:anywhere";const who=document.createElement("strong");who.textContent=m.sender==="admin"?"مدیر":"مخاطب";who.style.cssText="display:block;font-size:11px;margin-bottom:5px";const body=document.createElement("div");body.textContent=m.body||"";const time=document.createElement("time");time.textContent=new Date(Number(m.created_at)*1000).toLocaleString("fa-IR");time.style.cssText="display:block;margin-top:5px;font-size:10px;opacity:.65";item.append(who,body,time);const remove=document.createElement("button");remove.type="button";remove.className="btn";remove.textContent="حذف پیام";remove.style.cssText="margin-top:7px;min-height:30px;padding:4px 9px;font-size:11px";remove.onclick=async()=>{if(!confirm("فقط همین پیام از تاریخچه چت سایت و پنل حذف شود؟ نسخه‌ای که قبلاً در تلگرام ارسال شده، از تلگرام پاک نمی‌شود."))return;remove.disabled=true;try{await call("/admin/api/chat/messages/delete",{session_id:selected,message_id:Number(m.id)});await loadMessages(selected,true);replyStatus.textContent="پیام از تاریخچه سایت و پنل حذف شد؛ پیام تلگرام تغییری نکرد.";}catch(e){remove.disabled=false;replyStatus.textContent="خطا در حذف پیام: "+e.message;}};item.append(remove);thread.append(item);lastMessage=Math.max(lastMessage,Number(m.id)||0);}if(reset||atBottom)thread.scrollTop=thread.scrollHeight;}async function loadMessages(id,reset){if(!id)return;const d=await call("/admin/api/chat/messages?id="+encodeURIComponent(id));if(selected!==id)return;title.textContent="گفت‌وگوی "+d.session.name+" (#"+id+")";meta.textContent=d.session.status==="open"?"فعال":"بایگانی‌شده";drawMessages(d.messages,!!reset);send.disabled=d.session.status!=="open";input.disabled=d.session.status!=="open";}async function load(){status.textContent="در حال دریافت…";try{const d=await call("/admin/api/chat/sessions");sessions=d.sessions||[];rows.replaceChildren();for(const s of sessions){const tr=document.createElement("tr");const vals=[s.name+" (#"+s.id+")",s.status==="open"?"فعال":"بایگانی",s.message_count,new Date(s.last_seen_at*1000).toLocaleString("fa-IR"),s.last_message||"—"];for(const v of vals){const td=document.createElement("td");td.textContent=String(v??"");tr.append(td);}const td=document.createElement("td");const open=document.createElement("button");open.className="btn";open.textContent="مشاهده گفتگو";open.onclick=async()=>{selected=Number(s.id);replyStatus.textContent="";try{await loadMessages(selected,true);}catch(e){replyStatus.textContent="خطا: "+e.message;}};td.append(open);if(s.status==="open"){const close=document.createElement("button");close.className="btn";close.textContent="بایگانی";close.style.marginInlineStart="6px";close.onclick=()=>act(s.id,"close");td.append(close);}const del=document.createElement("button");del.className="btn";del.textContent="حذف";del.style.marginInlineStart="6px";del.onclick=()=>act(s.id,"delete");td.append(del);tr.append(td);rows.append(tr);}if(!rows.children.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=6;td.textContent="هنوز گفت‌وگویی ثبت نشده است.";tr.append(td);rows.append(tr);}status.textContent=sessions.length+" گفت‌وگو";if(selected&&sessions.some(x=>Number(x.id)===selected))await loadMessages(selected,false);}catch(e){status.textContent="خطا: "+e.message;}}async function act(id,action){const del=action==="delete";if(!confirm(del?"این گفت‌وگو و تمام پیام‌هایش برای همیشه حذف شود؟":"این گفت‌وگو بایگانی و بسته شود؟"))return;try{await call("/admin/api/chat/sessions/"+(del?"delete":"close"),{id});if(del&&selected===Number(id)){selected=0;thread.replaceChildren();title.textContent="متن گفت‌وگو";meta.textContent="برای مشاهده، یک گفتگو را انتخاب کن.";send.disabled=true;input.disabled=true;}await load();}catch(e){status.textContent="خطا: "+e.message;}}form.onsubmit=async e=>{e.preventDefault();const message=input.value.trim();if(!selected||!message||send.disabled)return;send.disabled=true;replyStatus.textContent="در حال ارسال پاسخ…";try{await call("/admin/api/chat/reply",{id:selected,message});input.value="";await loadMessages(selected,false);replyStatus.textContent="پاسخ در گفت‌وگوی مشترک ثبت شد و برای مخاطب در سایت نمایش داده می‌شود.";}catch(e){replyStatus.textContent="خطا: "+e.message;}finally{send.disabled=!selected;}};document.getElementById("chat-refresh").onclick=load;load();setInterval(()=>{load().catch(()=>{});},10000);})();</script>';
 return adminSectionPage("گفت‌وگوهای سایت","مدیریت تاریخچه چت زنده و پاسخ‌گویی از پنل یا تلگرام",content,script);
}

async function submitContactRequest(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin !== ORIGIN) return json({ error: "درخواست از مبدأ مجاز ارسال نشده است." }, 403);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "POST, OPTIONS" });
  if (!env.DB || !env.RATE_LIMIT_SECRET) return json({ error: "سامانه دریافت پیام هنوز پیکربندی نشده است." }, 503);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 9000) return json({ error: "حجم درخواست بیش از حد مجاز است." }, 413);
  let body;
  try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "درخواست نامعتبر است." }, 400);
  if (clean(body.website, 200)) return json({ ok: true, message: "درخواست شما دریافت شد." }, 202);
  const type = clean(body.request_type, 40);
  const name = clean(body.name, 80);
  const email = clean(body.email, 160).toLowerCase();
  const telegram = clean(body.telegram, 80);
  const subject = clean(body.subject, 180);
  const message = clean(body.message, 3000);
  const pagePath = clean(body.page_path, 500);
  const topic = clean(body.topic, 100);
  if (!Object.prototype.hasOwnProperty.call(CONTACT_TYPES, type)) return json({ error: "نوع درخواست معتبر نیست." }, 400);
  if (!CONTACT_TOPICS[type].includes(topic)) return json({ error: "موضوع انتخاب‌شده برای این نوع درخواست معتبر نیست." }, 400);
  if (name.length < 2 || message.length < 5 || (!email && !telegram)) return json({ error: "نام، راه ارتباطی و متن پیام را کامل کنید." }, 400);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "نشانی ایمیل معتبر نیست." }, 400);
  if (pagePath && (!pagePath.startsWith("/") || pagePath.startsWith("//") || /[?#\u0000-\u001f]/.test(pagePath))) return json({ error: "نشانی صفحه مرتبط معتبر نیست." }, 400);
  const metadata = {};
  const metadataFields = {
    evidence_url: ["نشانی منبع", 500],
    source_kind: ["نوع منبع", 80],
    collaboration_role: ["زمینه همکاری", 100],
    portfolio_url: ["نمونه‌کار", 500],
    preferred_contact: ["راه ارتباطی ترجیحی", 30]
  };
  for (const [key, [label, max]] of Object.entries(metadataFields)) {
    const value = clean(body[key], max);
    if (value) metadata[key] = value;
  }
  if (metadata.evidence_url) {
    try { const u = new URL(metadata.evidence_url); if (!["http:", "https:"].includes(u.protocol)) throw new Error(); }
    catch { return json({ error: "نشانی منبع یا نمونه‌کار معتبر نیست." }, 400); }
  }
  if (metadata.portfolio_url) {
    try { const u = new URL(metadata.portfolio_url); if (!["http:", "https:"].includes(u.protocol)) throw new Error(); }
    catch { return json({ error: "نشانی نمونه‌کار معتبر نیست." }, 400); }
  }
  const metadataJson = Object.keys(metadata).length ? JSON.stringify(metadata) : null;
  const { allowed, ipHash } = await contactRateAllowed(request, env);
  if (!allowed) return json({ error: "تعداد درخواست‌ها زیاد است. یک ساعت دیگر دوباره تلاش کنید." }, 429, { "retry-after": "3600" });
  const contentHash = await hash([type, topic, subject, message, metadataJson || ""].join("|").toLocaleLowerCase("fa").replace(/\s+/g, " "));
  const now = Math.floor(Date.now() / 1000);
  const duplicate = await env.DB.prepare(
    "SELECT id FROM contact_requests WHERE ip_hash=? AND content_hash=? AND created_at>? LIMIT 1"
  ).bind(ipHash, contentHash, now - 86400).first();
  if (duplicate) return json({ error: "این درخواست قبلاً ارسال شده است." }, 409);
  const result = await env.DB.prepare(
    "INSERT INTO contact_requests(request_type,topic,name,email,telegram,subject,message,page_path,metadata_json,status,ip_hash,content_hash,created_at,telegram_notified) VALUES(?,?,?,?,?,?,?,?,?,'pending',?,?,?,0)"
  ).bind(type, topic, name, email || null, telegram || null, subject || null, message, pagePath || null, metadataJson, ipHash, contentHash, now).run();
  const item = { id: result.meta?.last_row_id, request_type: type, topic, name, email, telegram, subject, message, page_path: pagePath, metadata };
  const notified = await notifyContactTelegram(env, item);
  await env.DB.prepare("UPDATE contact_requests SET telegram_notified=? WHERE id=?").bind(notified ? 1 : 0, item.id).run();
  return json({ ok: true, message: "درخواستت با موفقیت ثبت شد. ممنون که به NOYS کمک می‌کنی." }, 202);
}

async function contactRequestsPage(request, env) {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") || "pending";
  const selected = ["all", "pending", "in_progress", "answered", "archived"].includes(status) ? status : "pending";
  const type = url.searchParams.get("type") || "all";
  const validType = type === "all" || Object.prototype.hasOwnProperty.call(CONTACT_TYPES, type);
  const where = [selected === "all" ? "1=1" : "status=?"];
  const binds = selected === "all" ? [] : [selected];
  if (validType && type !== "all") { where.push("request_type=?"); binds.push(type); }
  const rows = await env.DB.prepare(
    "SELECT id,request_type,topic,name,email,telegram,subject,message,page_path,metadata_json,admin_note,status,created_at,telegram_notified FROM contact_requests WHERE " + where.join(" AND ") + " ORDER BY created_at DESC LIMIT 100"
  ).bind(...binds).all();
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const statusLabels = {pending:"جدید",in_progress:"در حال بررسی",answered:"پاسخ داده‌شده",archived:"بایگانی‌شده"};
  const tabs = [["pending","جدید"],["in_progress","در حال بررسی"],["answered","پاسخ داده‌شده"],["archived","بایگانی‌شده"],["all","همه"]];
  const typeOptions = [["all","همه انواع"],...Object.entries(CONTACT_TYPES)];
  const items = (rows.results || []).map(item => {
    let metadata = {};
    try { metadata = item.metadata_json ? JSON.parse(item.metadata_json) : {}; } catch {}
    const extra = Object.entries(metadata).map(([k,v]) => "<p class='extra'><b>" + esc(k) + ":</b> " + esc(v) + "</p>").join("");
    const actions = [["pending","جدید"],["in_progress","در حال بررسی"],["answered","پاسخ داده‌شده"],["archived","بایگانی"]]
      .filter(([value]) => value !== item.status)
      .map(([value,label]) => "<button name='status' value='" + value + "'>" + label + "</button>").join("");
    return "<article class='item'><div class='meta'><b>#" + item.id + " · " + esc(CONTACT_TYPES[item.request_type] || item.request_type) + "</b><span>" + esc(item.topic || "بدون موضوع") + "</span><span>" + esc(item.name) + "</span><span>" + esc(item.email || "") + "</span><span>" + esc(item.telegram || "") + "</span><span>" + new Date(Number(item.created_at) * 1000).toLocaleString("fa-IR") + "</span><span class='state'>" + (statusLabels[item.status] || esc(item.status)) + "</span></div><h3>" + esc(item.subject || "بدون عنوان") + "</h3>" + (item.page_path ? "<p><a href='" + esc(item.page_path) + "' target='_blank' rel='noopener'>صفحه مرتبط</a></p>" : "") + "<p class='body'>" + esc(item.message) + "</p>" + extra + "<p class='meta'>اعلان تلگرام: " + (item.telegram_notified ? "ارسال شد" : "ارسال نشده") + "</p><form method='post' action='/admin/api/requests/" + item.id + "' class='actions'><label>یادداشت داخلی <textarea name='admin_note' rows='2'>" + esc(item.admin_note || "") + "</textarea></label><div class='buttons'>" + actions + "<button name='status' value='" + esc(item.status) + "'>ذخیره یادداشت</button></div></form></article>";
  }).join("");
  const tabHtml = tabs.map(([value,label]) => "<a class='" + (selected === value ? "active" : "") + "' href='/admin/requests/?status=" + value + (type !== "all" ? "&type=" + encodeURIComponent(type) : "") + "'>" + label + "</a>").join("");
  const typeHtml = typeOptions.map(([value,label]) => "<option value='" + esc(value) + "'" + (type === value ? " selected" : "") + ">" + esc(label) + "</option>").join("");
  return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><meta name='robots' content='noindex,nofollow'><title>صندوق دریافت | NOYS</title><style>@font-face{font-family:Vazirmatn;src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2')}*{box-sizing:border-box}body{margin:0;padding:24px;background:radial-gradient(ellipse at 12% 8%,rgba(90,105,190,.20),transparent 38%),radial-gradient(ellipse at 88% 85%,rgba(255,242,0,.08),transparent 32%),#090b12;color:#f5f6fa;font:14px/1.9 Vazirmatn,Tahoma,Arial}.wrap{max-width:1120px;margin:auto}header,.tabs,.actions,.filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}h1{font-size:23px}.muted,.meta{color:#a8adbb;font-size:12px}.tabs{justify-content:flex-start;margin:18px 0}.tabs a,button,select{padding:9px 14px;border:1px solid rgba(255,255,255,.15);border-radius:12px;background:rgba(255,255,255,.055);color:#f5f6fa;text-decoration:none;font:inherit;cursor:pointer;transition:transform .18s ease,border-color .18s ease,background .18s ease}.header-links{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.header-links a.btn{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 13px;border:1px solid #3b424b;border-radius:9px;background:#22272e;color:#edf0f2;text-decoration:none;font-weight:600}.header-links a.btn:hover{border-color:#a89939;background:rgba(215,197,65,.10)}.tabs a.active{border-color:rgba(255,242,0,.7);background:rgba(255,242,0,.10);color:#fff200}.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:8px 13px;border-radius:12px;font-weight:600}.btn.primary{background:#fff200;color:#171717;border-color:#fff200;box-shadow:0 6px 18px rgba(255,242,0,.12)}button:hover,.tabs a:hover{transform:translateY(-1px);border-color:rgba(255,242,0,.5)}button:focus-visible,.tabs a:focus-visible{outline:2px solid #fff200;outline-offset:2px}.filters{justify-content:flex-start;margin:12px 0 20px}.item{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.13);border-radius:20px;padding:18px;margin:12px 0;backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:0 12px 30px rgba(0,0,0,.12)}.meta{display:flex;gap:12px;flex-wrap:wrap}.state{color:#fff200}.body{white-space:pre-wrap;overflow-wrap:anywhere}.extra{font-size:12px;color:#c3c7d0}.actions{display:block;margin-top:14px}.actions label{display:grid;gap:6px;color:#a8adbb;font-size:12px}.actions textarea{width:100%;padding:9px;border:1px solid #343946;border-radius:9px;background:#10131b;color:#f5f6fa;font:inherit}.buttons{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}a{color:#fff200}@media(max-width:600px){body{padding:14px}.meta{gap:7px}}</style><main class='wrap'><header><div><h1>صندوق دریافت NOYS</h1><p class='muted'>همه پیام‌ها، پیشنهادها، گزارش‌ها و سرنخ‌ها در یک محل</p></div><nav class='header-links'><a class='btn' href='/admin/'>بازگشت به پنل</a></nav></header><nav class='tabs'>" + tabHtml + "</nav><form class='filters' method='get'><input type='hidden' name='status' value='" + selected + "'><label>نوع درخواست <select name='type' onchange='this.form.submit()'>" + typeHtml + "</select></label></form>" + (items || "<p class='muted'>درخواستی در این بخش وجود ندارد.</p>") + "</main></html>");
}

async function contactRequestsApi(request, env) {
  if (!await isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/admin/api/requests") {
    const status = url.searchParams.get("status") || "pending";
    const type = url.searchParams.get("type") || "all";
    if (!["all", "pending", "in_progress", "answered", "archived"].includes(status)) return json({ error: "وضعیت نامعتبر است." }, 400);
    if (type !== "all" && !Object.prototype.hasOwnProperty.call(CONTACT_TYPES, type)) return json({ error: "نوع درخواست نامعتبر است." }, 400);
    const where = [status === "all" ? "1=1" : "status=?"];
    const binds = status === "all" ? [] : [status];
    if (type !== "all") { where.push("request_type=?"); binds.push(type); }
    const rows = await env.DB.prepare(
      "SELECT id,request_type,topic,name,email,telegram,subject,message,page_path,metadata_json,admin_note,status,created_at,telegram_notified FROM contact_requests WHERE " + where.join(" AND ") + " ORDER BY created_at DESC LIMIT 100"
    ).bind(...binds).all();
    return json({ requests: rows.results || [] }, 200, { "cache-control": "no-store" });
  }
  const match = url.pathname.match(/^\/admin\/api\/requests\/(\d+)$/);
  if (request.method === "POST" && match) {
    if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "درخواست نامعتبر است." }, 403);
    let body = {};
    try {
      if ((request.headers.get("content-type") || "").includes("application/json")) body = await request.json();
      else { const form = await request.formData(); body = { status: form.get("status"), admin_note: form.get("admin_note") }; }
    } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
    const status = String(body.status || "");
    const note = body.admin_note === undefined ? null : clean(body.admin_note, 2000);
    if (!["pending", "in_progress", "answered", "archived"].includes(status)) return json({ error: "وضعیت نامعتبر است." }, 400);
    const result = await env.DB.prepare("UPDATE contact_requests SET status=?,admin_note=COALESCE(?,admin_note) WHERE id=?").bind(status, note, Number(match[1])).run();
    if (!result.meta?.changes) return json({ error: "درخواست پیدا نشد." }, 404);
    if (!(request.headers.get("content-type") || "").includes("application/json")) return new Response(null, { status: 303, headers: { location: "/admin/requests/?status=" + status, "cache-control": "no-store" } });
    return json({ ok: true, status });
  }
  return json({ error: "Not found" }, 404);
}

async function submitComment(request, env) {
  const origin = request.headers.get("origin") || "";
  if (origin !== ORIGIN) return json({ error: "درخواست از مبدأ مجاز ارسال نشده است." }, 403);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { allow: "POST, OPTIONS" });
  if (!env.DB || !env.RATE_LIMIT_SECRET) return json({ error: "سامانه دیدگاه هنوز پیکربندی نشده است." }, 503);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 6000) return json({ error: "متن ارسالی بیش از حد مجاز است." }, 413);
  let body;
  try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "درخواست نامعتبر است." }, 400);
  // Honeypot: silently accept bot submissions without storing or notifying.
  if (clean(body.website, 200)) return json({ ok: true, message: "دیدگاه پس از بررسی نمایش داده می‌شود." }, 202);
  const pagePath = clean(body.page_path, 300);
  const author = clean(body.author_name, 60);
  const message = clean(body.body, 2000);
  if (!validPagePath(pagePath) || author.length < 2 || message.length < 3) {
    return json({ error: "نام یا متن دیدگاه معتبر نیست." }, 400);
  }
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hash((env.RATE_LIMIT_SECRET || "") + ":comments:" + ip);
  const normalized = message.toLocaleLowerCase("fa").replace(/\s+/g, " ");
  const contentHash = await hash(normalized);
  const now = Math.floor(Date.now() / 1000);
  const duplicate = await env.DB.prepare(
    "SELECT id FROM comments WHERE ip_hash=? AND content_hash=? AND page_path=? AND created_at>? LIMIT 1"
  ).bind(ipHash, contentHash, pagePath, now - 86400).first();
  if (duplicate) return json({ error: "این دیدگاه در همین مقاله قبلاً ارسال شده است." }, 409);
  const { allowed } = await rateAllowed(request, env, ipHash);
  if (!allowed) return json({ error: "تعداد ارسال‌ها زیاد است. یک ساعت دیگر دوباره تلاش کنید." }, 429, { "retry-after": "3600" });
  const result = await env.DB.prepare(
    "INSERT INTO comments(page_path,author_name,body,status,content_hash,ip_hash,created_at) VALUES(?,?,?,'pending',?,?,?)"
  ).bind(pagePath, author, message, contentHash, ipHash, now).run();
  const comment = { id: result.meta?.last_row_id, page_path: pagePath, author_name: author, body: message };
  await notifyTelegram(env, comment);
  return json({ ok: true, message: "دیدگاه شما ثبت شد و پس از بررسی نمایش داده می‌شود." }, 202);
}
async function listApproved(request, env) {
  const url = new URL(request.url);
  const pagePath = clean(url.searchParams.get("page"), 300);
  if (!validPagePath(pagePath)) return json({ error: "مسیر مقاله معتبر نیست." }, 400);
  const rows = await env.DB.prepare(
    "SELECT id, author_name, body, created_at, admin_reply, admin_replied_at FROM comments WHERE page_path=? AND status='approved' AND hidden_at IS NULL ORDER BY created_at ASC LIMIT 100"
  ).bind(pagePath).all();
  return json({ comments: rows.results || [] }, 200, { "access-control-allow-origin": ORIGIN, "vary": "Origin" });
}
function adminPage() {
  return html(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>مدیریت دیدگاه‌ها | NOYS</title>
<style>
:root{color-scheme:dark;--bg:#090b12;--panel:#171a23;--line:#343946;--muted:#a8adbb;--text:#f5f6fa;--yellow:#fff200}*{box-sizing:border-box}body{margin:0;padding:24px;background:var(--bg);color:var(--text);font:14px/1.9 Tahoma,Arial}.wrap{max-width:1000px;margin:auto}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:22px}h1{font-size:22px;margin:0}.muted{color:var(--muted);font-size:12px}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}button{font:inherit;cursor:pointer;border:1px solid var(--line);border-radius:9px;padding:8px 13px;background:#202431;color:var(--text)}button.active{border-color:var(--yellow);color:var(--yellow)}.item{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px;margin:12px 0}.meta{display:flex;gap:12px;flex-wrap:wrap;color:var(--muted);font-size:11px}.body{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0}.actions{display:flex;gap:8px;flex-wrap:wrap}.reply-box{display:flex;gap:8px;flex:1 1 100%;margin-top:10px}.reply-box textarea{flex:1;min-width:0;min-height:76px;resize:vertical;border:1px solid var(--line);border-radius:9px;padding:10px;background:#10131c;color:var(--text);font:inherit}.approve{border-color:#377e57;color:#8ee0ae}.reject{border-color:#8b4141;color:#ff9a9a}
@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Regular.woff2') format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:'Vazirmatn RD';src:url('https://noysdc.ir/assets/fonts/Vazirmatn-RD-Bold.woff2') format('woff2');font-weight:700;font-display:swap}
body{background:#101216!important;color:#edf0f2!important;font-family:'Vazirmatn RD',Tahoma,sans-serif!important}
.item{background:#191d22!important;border:1px solid #30363d!important;border-radius:14px!important;box-shadow:none!important}
button{min-height:39px;padding:8px 14px!important;border:1px solid #3b424b!important;border-radius:9px!important;background:#22272e!important;color:#edf0f2!important;font-family:inherit!important}
button.active,button.approve{background:rgba(215,197,65,.12)!important;border-color:#a89939!important;color:#eee2a1!important}
button.reject{background:rgba(190,90,90,.09)!important;border-color:#885252!important;color:#efb1b1!important}
a{color:#d7c541!important}.reply-box textarea{background:#12161b!important;border:1px solid #363d45!important;border-radius:9px!important;color:#edf0f2!important;font:inherit!important}
@media(max-width:600px){body{padding:12px!important}.wrap header{align-items:flex-start!important}.wrap>nav{overflow-x:auto!important;flex-wrap:nowrap!important;white-space:nowrap;padding-bottom:6px}.tabs{flex-wrap:nowrap!important;overflow-x:auto!important;padding-bottom:6px}.tabs button{flex:0 0 auto}.item{padding:13px!important}.reply-box{display:grid!important;grid-template-columns:minmax(0,1fr)!important}.reply-box button{width:100%}.actions{display:flex;flex-wrap:wrap}.actions button{flex:1 1 130px}}
.notice{padding:12px;border:1px solid var(--line);border-radius:10px;margin-bottom:14px;color:var(--muted)}a{color:var(--yellow)}@media(max-width:600px){body{padding:15px}}
.admin-comments-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:0 0 20px;padding:12px;border:1px solid rgba(255,255,255,.10);border-radius:20px;background:rgba(255,255,255,.035);backdrop-filter:blur(20px) saturate(145%);-webkit-backdrop-filter:blur(20px) saturate(145%)}.admin-comments-nav a{display:flex;align-items:center;justify-content:flex-start;gap:10px;min-height:48px;padding:10px 13px;border:1px solid rgba(255,255,255,.12);border-radius:13px;background:linear-gradient(145deg,rgba(255,255,255,.075),rgba(255,255,255,.025));color:#e9edf2!important;text-decoration:none!important;font-size:13px;font-weight:600;transition:transform .18s ease,border-color .18s ease,background .18s ease,box-shadow .18s ease}.admin-comments-nav a:hover{transform:translateY(-2px);border-color:rgba(255,242,0,.48);background:rgba(255,242,0,.09);box-shadow:0 8px 22px rgba(0,0,0,.18)}.admin-comments-nav a.active{border-color:rgba(255,242,0,.62);background:linear-gradient(135deg,rgba(255,242,0,.18),rgba(255,242,0,.06));color:#fff8a6!important;box-shadow:inset 0 0 0 1px rgba(255,242,0,.08),0 7px 20px rgba(255,242,0,.07)}.admin-comments-nav .nav-ico{display:grid;place-items:center;flex:0 0 29px;width:29px;height:29px;border-radius:9px;background:rgba(255,242,0,.11);color:#fff200;font-size:15px;line-height:1}.wrap>header>a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:8px 15px;border:1px solid rgba(255,242,0,.35);border-radius:12px;background:rgba(255,242,0,.08);color:#fff2a0!important;text-decoration:none!important;font-weight:600;transition:background .18s ease,border-color .18s ease}.wrap>header>a:hover{background:rgba(255,242,0,.16);border-color:rgba(255,242,0,.65)}@media(max-width:600px){.admin-comments-nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:9px;border-radius:16px}.admin-comments-nav a{min-width:0;min-height:44px;padding:8px 9px;gap:7px;font-size:12px;border-radius:11px}.admin-comments-nav .nav-ico{flex-basis:26px;width:26px;height:26px;font-size:14px}.wrap>header>a{width:100%}}</style><main class="wrap"><header><div><h1>مدیریت دیدگاه‌های NOYS</h1><div class="muted">دیدگاه‌ها پیش از تأیید در سایت نمایش داده نمی‌شوند.</div></div><a href="/admin/">بازگشت به پنل</a></header><div class="notice" id="notice">در حال دریافت دیدگاه‌ها…</div><nav class="tabs"><button data-status="pending" class="active">در انتظار بررسی</button><button data-status="approved">تأییدشده‌ها</button><button data-status="hidden">مخفی‌شده‌ها</button><button data-status="rejected">ردشده‌ها</button></nav><section id="items"></section></main>
<script>
(()=>{let status='pending';const items=document.getElementById('items'),notice=document.getElementById('notice');const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const fmt=n=>new Date(Number(n)*1000).toLocaleString('fa-IR');async function load(){notice.textContent='در حال دریافت…';try{const r=await fetch('/admin/api/comments?status='+status,{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'خطا در دریافت');items.innerHTML=(d.comments||[]).map(c=>{let actions='';if(status==='pending')actions='<button class="approve" data-id="'+esc(c.id)+'" data-action="approve">تأیید</button><button class="reject" data-id="'+esc(c.id)+'" data-action="reject">رد دیدگاه</button>';else if(status==='approved')actions='<button data-id="'+esc(c.id)+'" data-action="hide">مخفی‌کردن دیدگاه</button><div class="reply-box"><textarea data-reply-for="'+esc(c.id)+'" maxlength="2000" placeholder="پاسخ نویز را بنویسید…">'+esc(c.admin_reply||'')+'</textarea><button class="approve" data-id="'+esc(c.id)+'" data-action="reply">ثبت پاسخ در سایت</button></div>';else if(status==='hidden')actions='<button class="approve" data-id="'+esc(c.id)+'" data-action="restore">بازگرداندن به سایت</button>';return '<article class="item"><div class="meta"><b>'+esc(c.author_name)+'</b><span>'+fmt(c.created_at)+'</span><a href="'+esc(c.page_path)+'" target="_blank" rel="noopener">مشاهده مقاله</a><span>شناسه: '+esc(c.id)+'</span>'+(c.hidden_at?'<strong>مخفی از سایت</strong>':'')+'</div><div class="body">'+esc(c.body)+'</div>'+(c.admin_reply?'<div class="body"><b>پاسخ نویز:</b><br>'+esc(c.admin_reply)+'</div>':'')+(actions?'<div class="actions">'+actions+'</div>':'')+'</article>'}).join('')||'<p class="muted">موردی در این بخش وجود ندارد.</p>';notice.textContent='تعداد: '+(d.comments||[]).length}catch(e){notice.textContent=e.message}}document.querySelectorAll('[data-status]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-status]').forEach(x=>x.classList.toggle('active',x===b));status=b.dataset.status;load()}));items.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;b.disabled=true;try{const r=await fetch('/admin/api/comments/'+b.dataset.id,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action:b.dataset.action,...(b.dataset.action==='reply'?{reply:items.querySelector('[data-reply-for="'+b.dataset.id+'"]').value}:{})})});const d=await r.json();if(!r.ok)throw Error(d.error||'عملیات انجام نشد');await load()}catch(x){notice.textContent=x.message;b.disabled=false}});load()})();
</script></html>`);
}
async function adminCommentsApi(request, env) {
  if (request.method === "POST" && request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "درخواست نامعتبر است." }, 403);
  if (!await isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  if (request.method === "GET" && new URL(request.url).pathname === "/admin/api/comments") {
    const status = new URL(request.url).searchParams.get("status") || "pending";
    if (!["pending", "approved", "hidden", "rejected"].includes(status)) return json({ error: "وضعیت نامعتبر است." }, 400);
    const query = status === "hidden"
      ? "SELECT id,page_path,author_name,body,status,created_at,admin_reply,admin_replied_at,hidden_at FROM comments WHERE status='approved' AND hidden_at IS NOT NULL ORDER BY created_at DESC LIMIT 100"
      : status === "approved"
        ? "SELECT id,page_path,author_name,body,status,created_at,admin_reply,admin_replied_at,hidden_at FROM comments WHERE status='approved' AND hidden_at IS NULL ORDER BY created_at DESC LIMIT 100"
        : "SELECT id,page_path,author_name,body,status,created_at,admin_reply,admin_replied_at,hidden_at FROM comments WHERE status=? ORDER BY created_at DESC LIMIT 100";
    const rows = status === "hidden" || status === "approved"
      ? await env.DB.prepare(query).all()
      : await env.DB.prepare(query).bind(status).all();
    return json({ comments: rows.results || [] });
  }
  const match = new URL(request.url).pathname.match(/^\/admin\/api\/comments\/(\d+)$/);
  if (request.method === "POST" && match) {
    const id = Number(match[1]);
    let body;
    try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
    const action = body?.action;
    if (action === "reply") {
      const reply = clean(body?.reply, 2000);
      if (reply.length < 2) return json({ error: "پاسخ باید حداقل دو نویسه داشته باشد." }, 400);
      const result = await env.DB.prepare("UPDATE comments SET admin_reply=?,admin_replied_at=?,admin_replied_by='admin' WHERE id=? AND status='approved'").bind(reply, Math.floor(Date.now()/1000), id).run();
      if (!result.meta?.changes) return json({ error: "دیدگاه تأییدشده‌ای با این شناسه پیدا نشد." }, 404);
      return json({ ok: true, replied: true });
    }
    if (action === "hide") {
      const result = await env.DB.prepare("UPDATE comments SET hidden_at=?,hidden_by='admin' WHERE id=? AND status='approved' AND hidden_at IS NULL").bind(Math.floor(Date.now()/1000), id).run();
      if (!result.meta?.changes) return json({ error: "این دیدگاه تأییدشده و قابل مخفی‌کردن نیست." }, 409);
      return json({ ok: true, hidden: true });
    }
    if (action === "restore") {
      const result = await env.DB.prepare("UPDATE comments SET hidden_at=NULL,hidden_by=NULL WHERE id=? AND status='approved' AND hidden_at IS NOT NULL").bind(id).run();
      if (!result.meta?.changes) return json({ error: "این دیدگاه مخفی‌شده‌ای برای بازگرداندن ندارد." }, 409);
      return json({ ok: true, hidden: false });
    }
    if (!["approve", "reject"].includes(action)) return json({ error: "عملیات نامعتبر است." }, 400);
    const status = action === "approve" ? "approved" : "rejected";
    const now = Math.floor(Date.now() / 1000);
    const result = await env.DB.prepare(
      "UPDATE comments SET status=?,moderated_at=?,moderated_by='admin' WHERE id=? AND status='pending'"
    ).bind(status, now, id).run();
    if (!result.meta?.changes) return json({ error: "این دیدگاه وجود ندارد یا قبلاً بررسی شده است." }, 409);
    return json({ ok: true, status });
  }
  return json({ error: "Not found" }, 404);
}
async function handleCommentsRequest(request, env) {
  const path = new URL(request.url).pathname;
  if (path === "/admin/api/telegram-webhook/setup") {
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, { allow: "GET" });
    if (!env.DB || !env.ADMIN_PIN || !env.RATE_LIMIT_SECRET) return json({ error: "Admin service is not configured." }, 503);
    if (!await isAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID || !env.TELEGRAM_WEBHOOK_SECRET) {
      return json({ error: "برای اتصال تلگرام، TELEGRAM_BOT_TOKEN، TELEGRAM_CHAT_ID و TELEGRAM_WEBHOOK_SECRET باید تنظیم شده باشند." }, 503);
    }
    if (!env.COMMENTS_ACTION_SECRET) return json({ error: "برای امضای امن دکمه‌های مدیریتی، COMMENTS_ACTION_SECRET نیز باید تنظیم شود." }, 503);

    // Configure the webhook and command menu independently so one failure does not skip the other.
    const configured = await telegramApi(env, "setWebhook", {
      url: WORKER_ORIGIN + "/api/v1/telegram/webhook",
      secret_token: env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: false,
    });
    const commandsConfigured = await telegramApi(env, "setMyCommands", {
      scope: { type: "chat", chat_id: env.TELEGRAM_CHAT_ID },
      commands: [
        { command: "start", description: "شروع و اتصال به مدیریت NOYS" },
        { command: "stats", description: "آمار کلی ۳۰ روز اخیر" },
        { command: "top", description: "مطالب پربازدید" },
        { command: "articles", description: "مقاله‌های پربازدید" },
        { command: "podcast", description: "آمار اپیزودهای پادکست" },
        { command: "traffic", description: "منابع ورودی سایت" },
        { command: "ads", description: "عملکرد تبلیغات" },
        { command: "publish", description: "ارسال فوری یک مقاله به کانال و گروه" },
        { command: "queue", description: "وضعیت صف و خطاهای انتشار تلگرام" },
        { command: "comments", description: "صف دیدگاه‌های منتظر بررسی" },
        { command: "inbox", description: "صندوق درخواست‌ها و تغییر وضعیت" },
        { command: "note", description: "ثبت یادداشت داخلی درخواست" },
        { command: "feedback", description: "درخواست‌های جدید" },
        { command: "health", description: "سلامت سرویس‌ها و webhook" },
        { command: "help", description: "راهنمای فرمان‌های ربات" }
      ]
    });

    if (!configured || !commandsConfigured) {
      return json({
        ok: false,
        webhook_configured: !!configured,
        commands_configured: !!commandsConfigured,
        message: "ثبت Webhook یا فهرست فرمان‌ها کامل نشد؛ وضعیت هرکدام در پاسخ مشخص است."
      }, 502);
    }
    return json({
      ok: true,
      message: "اتصال امن ربات تلگرام و فهرست فرمان‌ها با موفقیت ثبت شد.",
      webhook: WORKER_ORIGIN + "/api/v1/telegram/webhook",
      webhook_configured: true,
      commands_configured: true
    });
  }
  if (path === "/api/v1/chat/start" || path === "/api/v1/chat/messages" || path === "/api/v1/chat/session" || path === "/api/v1/chat/messages/delete") { try { return await websiteChatApi(request,env); } catch(error) { const origin=request.headers.get("origin")||""; return commentsFailure(error,origin,"website chat"); } }
  if (path === "/api/v1/contact") {
    const origin = request.headers.get("origin") || "";
    if (request.method === "OPTIONS") {
      if (origin !== ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ORIGIN, "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type", "access-control-max-age": "86400", "vary": "Origin",
      }});
    }
    try {
      return commentsCors(await submitContactRequest(request, env), origin);
    } catch (error) {
      return commentsFailure(error, origin, "contact submission");
    }
  }
  if (path === "/api/v1/telegram/webhook") return telegramWebhook(request, env);
  if (path === "/api/v1/comments/action") return env.DB ? commentAction(request, env) : json({ error: "Database unavailable" }, 503);
  if (path === "/api/v1/comments") {
    const origin = request.headers.get("origin") || "";
    if (request.method === "OPTIONS") {
      if (origin !== ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ORIGIN, "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type", "access-control-max-age": "86400", "vary": "Origin",
      }});
    }
    if (!env.DB) return commentsCors(json({ error: "Database unavailable" }, 503), origin);
    try {
      if (request.method === "GET") return commentsCors(await listApproved(request, env), origin);
      return commentsCors(await submitComment(request, env), origin);
    } catch (error) {
      return commentsFailure(error, origin, request.method === "GET" ? "comment listing" : "comment submission");
    }
  }
  if (path === "/admin/comments" || path === "/admin/comments/") {
    if (!await isAdmin(request, env)) return new Response(null, { status: 302, headers: { location: "/admin/login/", "cache-control": "no-store" } });
    return adminPage();
  }
  if (path === "/admin/requests" || path === "/admin/requests/") {
    if (!await isAdmin(request, env)) return new Response(null, { status: 302, headers: { location: "/admin/login/", "cache-control": "no-store" } });
    await env.DB.prepare("UPDATE admin_notification_state SET request_last_seen_id=COALESCE((SELECT MAX(id) FROM contact_requests),request_last_seen_id),updated_at=? WHERE id=1").bind(Math.floor(Date.now()/1000)).run();
    return contactRequestsPage(request, env);
  }
  if (path === "/admin/api/requests" || /^\/admin\/api\/requests\/\d+$/.test(path)) {
    if (!env.DB) return json({ error: "Database unavailable" }, 503);
    return contactRequestsApi(request, env);
  }
  if (path === "/admin/api/comments" || /^\/admin\/api\/comments\/\d+$/.test(path)) {
    if (!env.DB) return json({ error: "Database unavailable" }, 503);
    return adminCommentsApi(request, env);
  }
  return null;
}

handleCommentsRequest.websiteChatAdminDashboard = websiteChatAdminDashboard;
handleCommentsRequest.adminWebsiteChatApi = adminWebsiteChatApi;
handleCommentsRequest.telegramAudit = telegramAudit;
return handleCommentsRequest;
})();

// Telegram Bot API helper for routes outside the comments module scope (webhook setup).
// The copy inside handleCommentsRequest is module-private, so the setup route needs its own.
async function telegramApiRequest(env, method, payload) {
  let response;
  try {
    response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/" + method, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000)
    });
  } catch (error) {
    return { ok: false, error: String(error?.message || error).slice(0, 300), status: null, uncertain: true };
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.ok) return {
    ok: false,
    error: String(result?.description || "Telegram API error").slice(0, 300),
    error_code: result?.error_code || null,
    retry_after: Number(result?.parameters?.retry_after || 0),
    status: response.status,
    uncertain: response.status >= 500
  };
  return { ok: true, result: result.result || true, status: response.status };
}
async function telegramApi(env, method, payload) {
  const outcome = await telegramApiRequest(env, method, payload);
  if (!outcome.ok) { console.error("NOYS Telegram API request failed", method, outcome.status, outcome.error); return null; }
  return outcome.result;
}


function telegramFeedDecode(v){return String(v||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&#x([0-9a-f]+);/gi,(_,n)=>{try{return String.fromCodePoint(parseInt(n,16))}catch(_){return""}}).replace(/&#(\d+);/g,(_,n)=>{try{return String.fromCodePoint(parseInt(n,10))}catch(_){return""}}).replace(/&nbsp;/gi," ").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&")}
function telegramFeedTag(e,n){const m=String(e||"").match(new RegExp("<"+n+"\\b[^>]*>([\\s\\S]*?)</"+n+">","i"));return m?m[1]:""}
function telegramFeedPlainText(v){
 return telegramFeedDecode(v)
  .replace(/<script\b[\s\S]*?<\/script>/gi," ")
  .replace(/<style\b[\s\S]*?<\/style>/gi," ")
  .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/blockquote|\/tr)\b[^>]*>/gi,"\n")
  .replace(/<li\b[^>]*>/gi,"• ")
  .replace(/<[^>]*>/g," ")
  .replace(/[\u200b\ufeff]/g,"")
  .replace(/[ \t]+\n/g,"\n")
  .replace(/\n[ \t]+/g,"\n")
  .replace(/\n{3,}/g,"\n\n")
  .replace(/[ \t]{2,}/g," ")
  .trim();
}
function telegramFeedClip(value,max=680){
 const text=String(value||"").trim();
 if(text.length<=max)return text;
 const part=text.slice(0,max);
 const sentence=Math.max(part.lastIndexOf("。"),part.lastIndexOf("؟"),part.lastIndexOf("!"),part.lastIndexOf("."),part.lastIndexOf("؛"));
 if(sentence>=Math.floor(max*.68))return part.slice(0,sentence+1).trim();
 const space=part.lastIndexOf(" ");
 return part.slice(0,space>0?space:max).trim()+"…";
}
function parseTelegramFeed(xml,options={}){
 const parsed=[],seen=new Set(),entries=String(xml||"").match(/<entry\b[\s\S]*?<\/entry>/gi)||[];
 for(const e of entries.slice(0,500)){
  const title=telegramFeedPlainText(telegramFeedTag(e,"title")),id=telegramFeedPlainText(telegramFeedTag(e,"id"));
  const lm=e.match(/<link\b(?=[^>]*\brel=["']alternate["'])[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i)||e.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i);
  let url="";try{const u=new URL(telegramFeedDecode(lm?lm[1]:id),ORIGIN);if(u.protocol==="https:"&&(u.hostname==="noysdc.ir"||u.hostname.endsWith(".noysdc.ir")))url=u.href}catch(_){}
  if(!title||!url)continue;
  const cats=[...e.matchAll(/<category\b[^>]*\bterm=["']([^"']+)["'][^>]*\/?>/gi)].map(m=>telegramFeedDecode(m[1]).toLowerCase());
  // Cron only needs the short Atom summary. Parsing every full article body
  // on each five-minute tick can exceed the Workers Free CPU budget.
  const content=options.metadataOnly?"":telegramFeedDecode(telegramFeedTag(e,"content"));
  const summary=telegramFeedDecode(telegramFeedTag(e,"summary"));
  const fullText=telegramFeedPlainText(content);
  const summaryText=telegramFeedPlainText(summary);
  const sourceText=fullText.length>=100?fullText:summaryText;
  const excerpt=telegramFeedClip(sourceText,680);
  let im=(content||summary).match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
  if(!im && options.metadataOnly) im=telegramFeedTag(e,"content").match(/(?:<img|&lt;img)\b[^>]*\bsrc=["']([^"']+)["']/i);
  let image="";
  if(im)try{const u=new URL(im[1],ORIGIN);if(u.protocol==="https:"&&(u.hostname==="noysdc.ir"||u.hostname.endsWith(".noysdc.ir")))image=u.href}catch(_){}
  const key=id||url;if(seen.has(url))continue;seen.add(url);
  parsed.push({key,url,title:title.slice(0,240),excerpt,image,kind:cats.includes("podcast")?"podcast":"article"});
 }
 return parsed;
}
function telegramHtmlEscape(value){
 return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function telegramPublicationText(item,type){
 const podcast=item.kind==="podcast",title=String(item.title||"مطلب تازه در نویز").trim(),rawExcerpt=String(item.excerpt||"").trim();
 // Article content can begin with its own H1, which duplicates the feed title.
 const excerpt=rawExcerpt.startsWith(title)
  ? rawExcerpt.slice(title.length).replace(/^\s*(?:[|–—:：-]\s*)?/,"").trim()
  : rawExcerpt;
 const heading="<b>"+telegramHtmlEscape(title)+"</b>";
 const safeExcerpt=telegramHtmlEscape(excerpt);
 const url=telegramHtmlEscape(item.url||"");
 const lines=type==="group"
  ? [podcast?"🎧 اپیزود تازه در جمع نویز":"🧭 پرونده تازه برای گفت‌وگو","",heading,"",safeExcerpt,"",podcast?"شما کدام بخش این روایت را شنیدنی‌تر می‌دانید؟":"به نظرتان مهم‌ترین نکته یا پرسش این پرونده چیست؟","", "ادامه مطلب: "+url]
  : [podcast?"🎙 اپیزود تازه پادکست نویز":"📰 پرونده تازه در نویز","",heading,"",safeExcerpt,"",podcast?"برای شنیدن روایت کامل: "+url:"برای خواندن متن کامل و جزئیات پرونده: "+url];
 return lines.filter((line,index)=>line!==""||lines[index-1]!=="").join("\n").replace(/\n{3,}/g,"\n\n").slice(0,3900);
}
async function sendTelegramPoll(env, chatId, item) {
 const result = await telegramApiRequest(env, "sendPoll", {
  chat_id: chatId,
  question: "کدام بخش این اپیزود بیشتر در ذهنتان ماند؟",
  options: ["روایت و ماجرا", "آدم‌ها و تصمیم‌ها", "پشت‌پرده و جزئیات", "تحلیل و نتیجه"],
  is_anonymous: true,
  allows_multiple_answers: false
 });
 if (!result.ok) throw new Error("sendPoll: " + result.error);
 return result.result;
}
function telegramDeliveryError(method, outcome) {
 const error = new Error(method + ": " + outcome.error);
 error.deliveryUncertain = outcome.uncertain === true;
 error.retryAfter = Number(outcome.retry_after || 0);
 return error;
}
async function sendTelegramPublication(env,dest,item){
 const text=telegramPublicationText(item,dest.type);
 if(item.image&&text.length<=1024){
  const photo=await telegramApiRequest(env,"sendPhoto",{chat_id:dest.id,photo:item.image,caption:text,parse_mode:"HTML"});
  if(photo.ok)return {method:"sendPhoto"};
  // A timeout, server error or rate limit must not trigger a second send.
  if(photo.uncertain || photo.error_code===429)throw telegramDeliveryError("sendPhoto",photo);
  const fallback=await telegramApiRequest(env,"sendMessage",{chat_id:dest.id,text,parse_mode:"HTML",disable_web_page_preview:false});
  if(fallback.ok)return {method:"sendMessage",photo_fallback:true};
  throw telegramDeliveryError("sendMessage",fallback);
 }
 if(text.length>4096)throw new Error("متن معرفی از محدودیت یک پیام تلگرام بیشتر است.");
 const message=await telegramApiRequest(env,"sendMessage",{chat_id:dest.id,text,parse_mode:"HTML",disable_web_page_preview:false});
 if(!message.ok)throw telegramDeliveryError("sendMessage",message);
 return {method:"sendMessage"};
}
function isTelegramArticleScheduleDay(date = new Date()) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran", weekday: "short"
  }).format(date);
  return new Set(["Sat", "Mon", "Wed"]).has(weekday);
}
function isTelegramArticleScheduleWindow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const hour = Number(values.hour);
  const minute = Number(values.minute);
  // Include the 18:30 Cron tick so a missed 18:00 slot can still be recovered.
  return isTelegramArticleScheduleDay(date) && hour === 18 && minute <= 30;
}

const TELEGRAM_MAX_ATTEMPTS = 5;
function telegramInitialQueueStatus(item, hadLedgerBeforeRun, hadPodcastLedgerBeforeRun, selected = false) {
  if (selected) return "pending";
  if (!hadLedgerBeforeRun) return "baseline";
  // If article rows predate the podcast ledger, baseline the currently visible
  // podcast archive once. New episodes after that seed remain auto-publishable.
  if (item?.kind === "podcast" && !hadPodcastLedgerBeforeRun) return "baseline";
  return "pending";
}
function isTelegramRetryExhaustedForAllDestinations(rows) {
  return Array.isArray(rows) && rows.length > 0 && rows.every(row =>
    row && (
      row.status === "baseline" ||
      row.status === "sent" ||
      ((row.status === "failed" || row.status === "sending") && Number(row.attempts || 0) >= TELEGRAM_MAX_ATTEMPTS) ||
      (row.status === "failed" && String(row.last_error || "").includes("[delivery-uncertain]"))
    )
  );
}
function telegramRetryDelaySeconds(attempts) {
  const count = Math.max(1, Number(attempts) || 1);
  return Math.min(15 * 60 * (2 ** (count - 1)), 6 * 60 * 60);
}
async function claimTelegramPublication(db, destinationId, entryKey, now, allowSentResend = false) {
  const result = await db.prepare(`
    UPDATE telegram_publications
    SET status='sending',attempts=attempts+1,last_error=NULL,updated_at=?
    WHERE destination_id=? AND entry_key=? AND (
      status IN ('pending','failed')
      OR (status='sending' AND updated_at<=?)
      OR (?=1 AND status='sent')
    )
  `).bind(now, destinationId, entryKey, now - 900, allowSentResend ? 1 : 0).run();
  return Number(result?.meta?.changes ?? result?.changes ?? 0) === 1;
}

async function runTelegramPublisher(env, options = {}) {
  const manual = options.manual === true;
  const forceResendDestinations = manual && Array.isArray(options.forceResendDestinations) ? options.forceResendDestinations : [];
  if (!manual && env.TELEGRAM_AUTO_PUBLISH !== "true") return { skipped: "publishing_disabled" };
  if (!env.DB || !env.TELEGRAM_BOT_TOKEN) throw new Error("Telegram publishing requires D1 and TELEGRAM_BOT_TOKEN.");
  const requestedDestinations = manual && Array.isArray(options.targetDestinations)
    ? new Set(options.targetDestinations.filter(type => type === "channel" || type === "group"))
    : null;
  const destinations = [
    normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID) ? { id: normalizeTelegramDestinationId(env.TELEGRAM_CHANNEL_ID), type: "channel" } : null,
    normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID) ? { id: normalizeTelegramDestinationId(env.TELEGRAM_GROUP_ID), type: "group" } : null
  ].filter(destination => destination && (!requestedDestinations || requestedDestinations.has(destination.type)));
  if (!destinations.length) {
    if (manual) throw new Error("هیچ مقصد تلگرامی برای انتشار تنظیم نشده است.");
    return { skipped: "no_destinations" };
  }
  const response = await fetch(ORIGIN + "/feed.xml", {
    headers: { "accept": "application/atom+xml, application/xml, text/xml", "user-agent": "NOYS-Telegram-Publisher/1.0" }
  });
  if (!response.ok) throw new Error("NOYS RSS feed returned HTTP " + response.status);
  const feed = parseTelegramFeed(await response.text(), { metadataOnly: !manual });
  if (!feed.length) throw new Error("NOYS RSS feed contains no publishable entries.");

  let requestedUrl = "";
  const rawUrl = manual ? options.entryUrl : env.TELEGRAM_TEST_URL;
  if (rawUrl) {
    try {
      const url = new URL(String(rawUrl).trim());
      if (url.protocol !== "https:" || (url.hostname !== "noysdc.ir" && !url.hostname.endsWith(".noysdc.ir"))) throw new Error("invalid host");
      requestedUrl = url.href;
    } catch (_) {
      throw new Error("The content URL must be a valid HTTPS URL on noysdc.ir.");
    }
  }
  if (manual && !requestedUrl) throw new Error("برای ارسال فوری، لینک کامل مقاله یا اپیزود را وارد کنید.");
  const selectedItem = requestedUrl ? feed.find(item => item.url === requestedUrl) : null;
  if (requestedUrl && !selectedItem) throw new Error(manual ? "این لینک در فید فعلی نویز پیدا نشد." : "TELEGRAM_TEST_URL was not found in the current NOYS feed.");

  const now = Math.floor(Date.now() / 1000);
  const summary = { manual, destinations: destinations.length, entries: feed.length, sent: 0, baseline: 0, failed: 0, uncertain: 0, already_sent: 0, deferred: 0, retry_exhausted: 0, test_url: requestedUrl || null, destination_results: [] };
  const entries = (selectedItem ? [selectedItem] : feed).slice().reverse()
    .sort((a, b) => (a.kind === "podcast" ? 0 : 1) - (b.kind === "podcast" ? 0 : 1));
  const resultByDestination = new Map();
  const byDestination = new Map(destinations.map(destination => [destination.id, new Map()]));
  const destinationIds = destinations.map(destination => destination.id);
  const entryKeys = [...new Set(feed.map(item => item.key))];
  const destinationPlaceholders = destinationIds.map(() => "?").join(",");
  const entryPlaceholders = entryKeys.map(() => "?").join(",");
  const ledgerResult = await env.DB.prepare(
    "SELECT destination_id,entry_key,status,updated_at,attempts,entry_kind,last_error,poll_sent_at,sent_at,created_at FROM telegram_publications WHERE destination_id IN (" + destinationPlaceholders + ") AND entry_key IN (" + entryPlaceholders + ")"
  ).bind(...destinationIds, ...entryKeys).all();
  for (const row of ledgerResult.results || []) byDestination.get(row.destination_id)?.set(row.entry_key, row);

  const inserts = [];
  for (const destination of destinations) {
    const result = { type: destination.type, status: "pending", sent: 0, failed: 0, uncertain: 0, already_sent: 0, baseline: 0, in_progress: 0, deferred: 0, retry_exhausted: 0, error: null };
    summary.destination_results.push(result);
    resultByDestination.set(destination.id, result);
    const ledger = byDestination.get(destination.id);
    const hadLedgerBeforeRun = ledger.size > 0;
    const hadPodcastLedgerBeforeRun = [...ledger.values()].some(row => row.entry_kind === "podcast");
    const seedItems = selectedItem && !hadLedgerBeforeRun ? feed : (manual && hadLedgerBeforeRun && hadPodcastLedgerBeforeRun ? entries : feed);
    for (const item of seedItems) {
      if (ledger.has(item.key)) continue;
      const selected = !!(selectedItem && item.key === selectedItem.key);
      const status = telegramInitialQueueStatus(item, hadLedgerBeforeRun, hadPodcastLedgerBeforeRun, selected);
      inserts.push(env.DB.prepare(
        "INSERT OR IGNORE INTO telegram_publications(destination_id,destination_type,entry_key,entry_url,entry_title,status,attempts,created_at,updated_at,entry_kind) VALUES(?,?,?,?,?,?,0,?,?,?)"
      ).bind(destination.id, destination.type, item.key, item.url, item.title, status, now, now, item.kind));
      ledger.set(item.key, { destination_id: destination.id, entry_key: item.key, status, attempts: 0, updated_at: now, entry_kind: item.kind, last_error: null, poll_sent_at: null, sent_at: null, created_at: now });
      if (status === "baseline") { summary.baseline++; result.baseline++; }
    }
  }
  if (typeof env.DB.batch === "function") {
    for (let offset = 0; offset < inserts.length; offset += 80) await env.DB.batch(inserts.slice(offset, offset + 80));
  } else {
    for (const statement of inserts) await statement.run();
  }

  const sentToday = new Set();
  const todayTehran = telegramTehranDate(now);
  for (const ledger of byDestination.values()) {
    for (const row of ledger.values()) {
      if (row.entry_kind === "article" && row.status === "sent" && telegramTehranDate(Number(row.sent_at || 0)) === todayTehran) sentToday.add(row.entry_key);
    }
  }
  const sharedArticleKeys = new Set();
  if (!manual) {
    for (const item of entries) {
      if (item.kind !== "article" || isTelegramAutoExcludedArticle(item)) continue;
      const rows = destinations.map(destination => byDestination.get(destination.id).get(item.key));
      const statuses = rows.map(row => row?.status || "pending");
      if (statuses.every(status => status === "sent" || status === "baseline")) continue;
      if (isTelegramRetryExhaustedForAllDestinations(rows)) continue;
      const alreadySelected = [...sharedArticleKeys].filter(key => !sentToday.has(key)).length;
      if (sentToday.has(item.key) || sentToday.size + alreadySelected < 2) sharedArticleKeys.add(item.key);
    }
  }

  for (const destination of destinations) {
    const forceResend = forceResendDestinations.includes(destination.type);
    const result = resultByDestination.get(destination.id);
    const ledger = byDestination.get(destination.id);
    for (const item of entries) {
      const row = ledger.get(item.key);
      if (!row) continue;
      if (row.status === "sent" && item.kind === "podcast" && destination.type === "group" && !row.poll_sent_at) {
        try {
          await sendTelegramPoll(env, destination.id, item);
          await env.DB.prepare("UPDATE telegram_publications SET poll_sent_at=? WHERE destination_id=? AND entry_key=?")
            .bind(now, destination.id, item.key).run();
          row.poll_sent_at = now;
        } catch (pollError) {
          console.error("NOYS Telegram episode poll failed", destination.type, item.url, String(pollError));
        }
      }
      if (row.status === "sent" && !forceResend) {
        summary.already_sent++; result.already_sent++;
        continue;
      }
      if (row.status === "baseline") {
        if (manual && selectedItem && item.key === selectedItem.key) {
          await env.DB.prepare("UPDATE telegram_publications SET status='pending',updated_at=? WHERE destination_id=? AND entry_key=? AND status='baseline'")
            .bind(now, destination.id, item.key).run();
          row.status = "pending";
        } else {
          result.baseline++;
          continue;
        }
      }
      if (!manual && item.kind === "article" && !isTelegramArticleScheduleWindow()) {
        summary.deferred++; result.deferred++;
        continue;
      }
      if (!manual && item.kind === "article" && !sharedArticleKeys.has(item.key)) {
        summary.deferred++; result.deferred++;
        continue;
      }
      if (!manual && (row.status === "failed" || row.status === "sending")) {
        const attempts = Number(row.attempts || 0);
        if (attempts >= TELEGRAM_MAX_ATTEMPTS || (row.status === "failed" && String(row.last_error || "").includes("[delivery-uncertain]"))) {
          summary.retry_exhausted++; result.retry_exhausted++;
          continue;
        }
        const retryAfterMatch = String(row.last_error || "").match(/\[retry_after=(\d+)\]/);
        const retryDelay = Math.max(telegramRetryDelaySeconds(attempts), Number(retryAfterMatch?.[1] || 0));
        if (now - Number(row.updated_at || 0) < retryDelay) {
          if (row.status === "sending") result.in_progress++;
          else { summary.deferred++; result.deferred++; }
          continue;
        }
      }
      if (manual && row.status === "sending" && Number(row.updated_at || 0) > now - 900) {
        result.in_progress++;
        continue;
      }
      const claimed = await claimTelegramPublication(env.DB, destination.id, item.key, now, manual && forceResend);
      if (!claimed) {
        result.in_progress++;
        continue;
      }
      row.status = "sending";
      row.attempts = Number(row.attempts || 0) + 1;
      row.updated_at = now;
      try {
        await sendTelegramPublication(env, destination, item);
        await env.DB.prepare("UPDATE telegram_publications SET status='sent',last_error=NULL,sent_at=?,updated_at=?,entry_kind=? WHERE destination_id=? AND entry_key=? AND status='sending' AND updated_at=?")
          .bind(now, now, item.kind, destination.id, item.key, now).run();
        row.status = "sent";
        row.sent_at = now;
        row.entry_kind = item.kind;
        if (item.kind === "podcast" && destination.type === "group" && !row.poll_sent_at) {
          try {
            await sendTelegramPoll(env, destination.id, item);
            await env.DB.prepare("UPDATE telegram_publications SET poll_sent_at=? WHERE destination_id=? AND entry_key=?")
              .bind(now, destination.id, item.key).run();
            row.poll_sent_at = now;
          } catch (pollError) {
            console.error("NOYS Telegram episode poll failed", destination.type, item.url, String(pollError));
          }
        }
        summary.sent++; result.sent++;
      } catch (error) {
        const message = String(error?.message || error).slice(0, 500);
        const uncertain = error?.deliveryUncertain === true;
        const retryAfter = Math.max(0, Number(error?.retryAfter || 0));
        const storedError = (uncertain ? "[delivery-uncertain] " : "") + message + (retryAfter ? " [retry_after=" + retryAfter + "]" : "");
        await env.DB.prepare("UPDATE telegram_publications SET status='failed',last_error=?,updated_at=? WHERE destination_id=? AND entry_key=? AND status='sending' AND updated_at=?")
          .bind(storedError, now, destination.id, item.key, now).run();
        row.status = "failed";
        row.last_error = storedError;
        summary.failed++; result.failed++;
        if (uncertain) { summary.uncertain++; result.uncertain++; }
        result.error = message;
        console.error("NOYS Telegram publication failed", destination.type, item.url, message);
      }
    }
    result.status = result.failed ? (result.sent ? "partial" : "failed")
      : result.sent ? "sent"
      : result.already_sent ? "already_sent"
      : result.in_progress ? "in_progress"
      : result.deferred ? "deferred"
      : "baseline";
  }
  return summary;
}

const MANAGED_AD_PLACEMENTS=[{id:"homepage-feed",label:"صفحه اصلی"},{id:"article-middle",label:"میانه مقاله"},{id:"article-after",label:"انتهای مقاله"},{id:"podcast-directory",label:"فهرست پادکست"},{id:"podcast-page",label:"صفحه پادکست"},{id:"case-page",label:"صفحه پرونده‌ها"},{id:"footer-banner",label:"پیش از فوتر"}];
const AD_IMAGE_TYPES=new Set(["image/jpeg","image/png","image/webp","image/gif"]);
function adTehranDate(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+"-"+v.month+"-"+v.day;}
function validAdDate(v){if(!v)return true;if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const date=new Date(v+"T00:00:00Z");return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===v;}
async function readAdCampaign(env,id){const row=await env.DB.prepare("SELECT * FROM ad_campaigns WHERE campaign_id=?").bind(id).first();if(!row)return null;const ps=await env.DB.prepare("SELECT * FROM ad_campaign_placements WHERE campaign_id=? ORDER BY placement_id").bind(id).all();return {...row,active:!!row.active,placements:(ps.results||[]).map(p=>({...p,enabled:!!p.enabled,image_url:p.asset_id?"/api/v1/ads/assets/"+encodeURIComponent(p.asset_id):(p.image_url||"")}))};}
async function adminAdsApi(request,env,path){
 if(path==="/admin/api/ads/campaigns"&&request.method==="GET"){const r=await env.DB.prepare("SELECT campaign_id FROM ad_campaigns ORDER BY updated_at DESC,priority DESC").all();return json({campaigns:await Promise.all((r.results||[]).map(x=>readAdCampaign(env,x.campaign_id))),placements:MANAGED_AD_PLACEMENTS});}
 if(path==="/admin/api/ads/campaigns"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await readLimitedJson(request,6500000);}catch{return json({error:"اطلاعات نامعتبر یا حجم فایل‌ها بیش از حد مجاز است."},400);}
  const id=String(b.campaign_id||"").trim().toLowerCase(),advertiser=String(b.advertiser||"").trim(),title=String(b.title||"").trim(),target=String(b.target_url||"").trim(),start=String(b.start_date||"").trim()||null,end=String(b.end_date||"").trim()||null;
  if(!/^[a-z0-9][a-z0-9_-]{1,79}$/.test(id)||!advertiser||!title||!target.toLowerCase().startsWith("https://")||!validAdDate(start)||!validAdDate(end)||(start&&end&&end<start))return json({error:"شناسه، نام، عنوان، لینک HTTPS یا تاریخ‌ها معتبر نیستند."},400);
  const ps=Array.isArray(b.placements)?b.placements:[];if(ps.some(p=>!MANAGED_AD_PLACEMENTS.some(s=>s.id===p.placement_id)||!validAdDate(String(p.start_date||""))||!validAdDate(String(p.end_date||""))||(p.start_date&&p.end_date&&p.end_date<p.start_date)))return json({error:"جایگاه یا تاریخ شروع و پایان آن معتبر نیست."},400);for(const p of ps){if(p.image_base64){const mime=String(p.image_mime||""),encoded=String(p.image_base64);if(!AD_IMAGE_TYPES.has(mime)||encoded.length>1050000||Math.floor(encoded.length*3/4)>650000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return json({error:"تصویر باید JPG، PNG، WebP یا GIF و کمتر از ۶۵۰ کیلوبایت باشد."},400);}if(p.image_url&&!String(p.image_url).trim().toLowerCase().startsWith("https://"))return json({error:"لینک تصویر باید HTTPS باشد."},400);}
  const now=Math.floor(Date.now()/1000),active=b.active===true?1:0,priority=Math.max(0,Math.min(1000,parseInt(b.priority,10)||0)),total=b.total_impression_cap?Math.max(1,parseInt(b.total_impression_cap,10)||1):null,daily=b.daily_impression_cap?Math.max(1,parseInt(b.daily_impression_cap,10)||1):null;
  try{
   await env.DB.prepare("INSERT INTO ad_campaigns(campaign_id,advertiser,label,eyebrow,title,description,cta,target_url,active,priority,start_date,end_date,total_impression_cap,daily_impression_cap,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET advertiser=excluded.advertiser,label=excluded.label,eyebrow=excluded.eyebrow,title=excluded.title,description=excluded.description,cta=excluded.cta,target_url=excluded.target_url,active=excluded.active,priority=excluded.priority,start_date=excluded.start_date,end_date=excluded.end_date,total_impression_cap=excluded.total_impression_cap,daily_impression_cap=excluded.daily_impression_cap,notes=excluded.notes,updated_at=excluded.updated_at").bind(id,advertiser,String(b.label||"تبلیغ").slice(0,40),String(b.eyebrow||"").slice(0,120),title,String(b.description||"").slice(0,600),String(b.cta||"").slice(0,80),target,active,priority,start,end,total,daily,String(b.notes||"").slice(0,1500),now,now).run();
   const old=await env.DB.prepare("SELECT placement_id,asset_id,image_url FROM ad_campaign_placements WHERE campaign_id=?").bind(id).all(),oldMap=new Map((old.results||[]).map(x=>[x.placement_id,x]));
   for(const slot of MANAGED_AD_PLACEMENTS){const p=ps.find(x=>x.placement_id===slot.id)||{},prior=oldMap.get(slot.id);let asset=prior?.asset_id||null,image=prior?.image_url||null;
    if(p.image_base64){const mime=String(p.image_mime||""),encoded=String(p.image_base64);if(!AD_IMAGE_TYPES.has(mime)||encoded.length>1050000||Math.floor(encoded.length*3/4)>650000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return json({error:"تصویر باید JPG، PNG، WebP یا GIF و کمتر از ۶۵۰ کیلوبایت باشد."},400);asset=crypto.randomUUID();await env.DB.prepare("INSERT INTO ad_assets(asset_id,campaign_id,mime_type,data_base64,byte_size,created_at) VALUES(?,?,?,?,?,?)").bind(asset,id,mime,encoded,Math.floor(encoded.length*3/4),now).run();image=null;}
    else if(p.image_url!==undefined){image=String(p.image_url||"").trim()||null;if(image&&!image.toLowerCase().startsWith("https://"))return json({error:"لینک تصویر باید HTTPS باشد."},400);if(image)asset=null;}
    await env.DB.prepare("INSERT INTO ad_campaign_placements(campaign_id,placement_id,enabled,start_date,end_date,image_url,asset_id,image_alt,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(campaign_id,placement_id) DO UPDATE SET enabled=excluded.enabled,start_date=excluded.start_date,end_date=excluded.end_date,image_url=excluded.image_url,asset_id=excluded.asset_id,image_alt=excluded.image_alt,updated_at=excluded.updated_at").bind(id,slot.id,p.enabled===true?1:0,String(p.start_date||"").trim()||null,String(p.end_date||"").trim()||null,image,asset,String(p.image_alt||"").slice(0,180),now).run();
   }
   await env.DB.prepare("INSERT INTO ad_campaign_audit(campaign_id,action,occurred_at,details_json) VALUES(?,?,?,?)").bind(id,oldMap.size?"updated":"created",now,JSON.stringify({active:!!active})).run();return json({ok:true,campaign:await readAdCampaign(env,id)});
  }catch(e){console.error("NOYS ad campaign save failed",String(e));return json({error:"ذخیره کمپین انجام نشد. پایگاه داده را بررسی کنید."},503);}
 }
 const statusPrefix="/admin/api/ads/campaigns/";const statusId=path.startsWith(statusPrefix)&&path.endsWith("/status")?path.slice(statusPrefix.length,-7):"";
 if(statusId&&request.method==="POST"){if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);let b;try{b=await request.json();}catch{return json({error:"وضعیت نامعتبر است."},400);}const active=b.active===true?1:0,now=Math.floor(Date.now()/1000),r=await env.DB.prepare("UPDATE ad_campaigns SET active=?,updated_at=? WHERE campaign_id=?").bind(active,now,statusId).run();if(!r.meta?.changes)return json({error:"کمپین پیدا نشد."},404);await env.DB.prepare("INSERT INTO ad_campaign_audit(campaign_id,action,occurred_at,details_json) VALUES(?,?,?,?)").bind(statusId,active?"activated":"paused",now,"{}").run();return json({ok:true,active:!!active});}
 if(path==="/admin/api/ads/placements"&&request.method==="POST"){
  if(!originIsValid(request))return json({error:"درخواست نامعتبر است."},403);
  let b;try{b=await request.json();}catch{return json({error:"اطلاعات جایگاه معتبر نیست."},400);}
  const campaignId=String(b.campaign_id||"").trim(),placementId=String(b.placement_id||"");
  const start=String(b.start_date||"").trim()||null,end=String(b.end_date||"").trim()||null;
  if(!campaignId||!MANAGED_AD_PLACEMENTS.some(x=>x.id===placementId)||!validAdDate(start)||!validAdDate(end)||(start&&end&&end<start))return json({error:"شناسه جایگاه یا تاریخ‌های آن معتبر نیست."},400);
  const campaign=await env.DB.prepare("SELECT campaign_id FROM ad_campaigns WHERE campaign_id=?").bind(campaignId).first();
  if(!campaign)return json({error:"کمپین پیدا نشد."},404);
  const now=Math.floor(Date.now()/1000),enabled=b.enabled===true?1:0;
  try{
   const result=await env.DB.prepare("UPDATE ad_campaign_placements SET enabled=?,start_date=?,end_date=?,updated_at=? WHERE campaign_id=? AND placement_id=?").bind(enabled,start,end,now,campaignId,placementId).run();
   if(!result.meta?.changes)return json({error:"این جایگاه هنوز برای کمپین ساخته نشده است؛ کمپین را یک بار ویرایش و ذخیره کنید."},404);
   await env.DB.prepare("INSERT INTO ad_campaign_audit(campaign_id,action,occurred_at,details_json) VALUES(?,?,?,?)").bind(campaignId,"placement_updated",now,JSON.stringify({placement_id:placementId,enabled:!!enabled,start_date:start,end_date:end})).run();
   return json({ok:true,campaign_id:campaignId,placement_id:placementId,enabled:!!enabled,start_date:start,end_date:end});
  }catch(error){console.error("NOYS ad placement update failed",String(error));return json({error:"ذخیره تنظیم جایگاه انجام نشد."},503);}
 }
 return json({error:"Not found"},404);
}
async function publicAdPlacement(url,env){const slot=url.searchParams.get("slot")||"";if(!MANAGED_AD_PLACEMENTS.some(x=>x.id===slot))return json({error:"جایگاه معتبر نیست."},400);const headers={"access-control-allow-origin":"https://noysdc.ir","vary":"Origin","cache-control":"public, max-age=30"};try{const r=await env.DB.prepare("SELECT c.*,p.image_url,p.asset_id,p.image_alt FROM ad_campaigns c JOIN ad_campaign_placements p ON p.campaign_id=c.campaign_id WHERE c.active=1 AND p.placement_id=? AND p.enabled=1 AND (c.start_date IS NULL OR c.start_date<=?) AND (c.end_date IS NULL OR c.end_date>=?) AND (p.start_date IS NULL OR p.start_date<=?) AND (p.end_date IS NULL OR p.end_date>=?) ORDER BY c.priority DESC,c.updated_at DESC").bind(slot,adTehranDate(),adTehranDate(),adTehranDate(),adTehranDate()).all();for(const c of r.results||[]){const n=await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE event_type=? AND campaign_id=?").bind("ad_impression",c.campaign_id).first();if(c.total_impression_cap&&Number(n?.n||0)>=c.total_impression_cap)continue;if(c.daily_impression_cap){const dayStart=Math.floor(new Date(adTehranDate()+"T00:00:00+03:30").getTime()/1000);const daily=await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE event_type=? AND campaign_id=? AND occurred_at>=?").bind("ad_impression",c.campaign_id,dayStart).first();if(Number(daily?.n||0)>=c.daily_impression_cap)continue;}return json({managed:true,campaign:{campaign_id:c.campaign_id,advertiser:c.advertiser,label:c.label,eyebrow:c.eyebrow,title:c.title,description:c.description,cta:c.cta,target_url:c.target_url,image_url:c.asset_id?"https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/ads/assets/"+encodeURIComponent(c.asset_id):(c.image_url||""),image_alt:c.image_alt||c.title}},200,headers);}return json({managed:true,campaign:null},200,headers);}catch(e){console.error("NOYS public ad lookup failed",String(e));return json({managed:false},503,headers);}}
async function publicAdAsset(env,id){if(!/^[0-9a-f-]{36}$/i.test(id))return new Response("Not found",{status:404});const r=await env.DB.prepare("SELECT mime_type,data_base64 FROM ad_assets WHERE asset_id=?").bind(id).first();if(!r)return new Response("Not found",{status:404});const bytes=Uint8Array.from(atob(r.data_base64),c=>c.charCodeAt(0));return new Response(bytes,{headers:{"content-type":r.mime_type,"cache-control":"public,max-age=31536000,immutable","x-content-type-options":"nosniff"}});}

export default {
  async scheduled(controller, env, ctx) {
    const cron = String(controller?.cron || "*/5 * * * *");
    let task;
    if (cron === "0 0 * * *") {
      task = createSubstackAutoDraft(env).then(result => {
        if (result && result.created) console.info("NOYS Substack automatic draft created", result.id, result.source_url);
        else if (result && result.skipped && result.skipped !== "cadence_not_due") console.info("NOYS Substack draft check", result.skipped);
      }).catch(error => console.error("NOYS scheduled Substack draft creation failed", String(error)));
    } else if (cron === "0 */6 * * *") {
      task = discoverNewDistributionContent(env).then(result => {
        if (result && (result.discovered_items || result.baseline_items)) console.info("NOYS distribution discovery", JSON.stringify(result));
      }).catch(error => console.error("NOYS scheduled distribution discovery failed", String(error)));
    } else {
      // Telegram runs every 15 minutes. Its article window is 30 minutes, so
      // ticks at :00, :15 and :30 preserve the scheduled publishing window.
      task = runTelegramPublisher(env).catch(error => console.error("NOYS scheduled Telegram publishing failed", String(error)));
    }
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
    else await task;
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Public PWA shell metadata and icons. These routes contain no admin data.
    if (path === "/admin/manifest.webmanifest" && request.method === "GET") {
      const manifest = {
        id: "/admin/",
        name: "NOYS Admin",
        short_name: "NOYS",
        description: "پنل مدیریت NOYS",
        lang: "fa",
        dir: "rtl",
        start_url: "/admin/",
        scope: "/admin/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        prefer_related_applications: false,
        categories: ["productivity"],
        orientation: "any",
        background_color: "#101112",
        theme_color: "#101112",
        icons: [
          { src: "/admin/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/admin/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/admin/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      };
      return new Response(JSON.stringify(manifest), { headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" } });
    }
    if (path === "/admin/pwa-sw.js" && request.method === "GET") {
      const workerScript = 'self.addEventListener("install",event=>{self.skipWaiting();});self.addEventListener("activate",event=>{event.waitUntil(self.clients.claim());});self.addEventListener("fetch",event=>{if(event.request.method==="GET"){event.respondWith(fetch(event.request));}});';
      return new Response(workerScript, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-cache", "service-worker-allowed": "/admin/", "x-content-type-options": "nosniff" } });
    }
    if (path.startsWith("/admin/pwa/") && request.method === "GET") {
      const iconFiles = {
        "apple-touch-icon.png": "apple-touch-icon.png",
        "icon-192.png": "icon-192.png",
        "icon-512.png": "icon-512.png",
        "icon-maskable-512.png": "icon-maskable-512.png"
      };
      const iconName = path.slice("/admin/pwa/".length);
      const assetName = iconFiles[iconName];
      if (!assetName) return new Response("Not found", { status: 404 });
      const asset = await fetch("https://noysdc.ir/assets/img/pwa/" + assetName);
      if (!asset.ok) return new Response("Icon unavailable", { status: 502 });
      return new Response(asset.body, { headers: { "content-type": "image/png", "cache-control": "public, max-age=2592000", "x-content-type-options": "nosniff" } });
    }

    const commentsResponse = await handleCommentsRequest(request, env);
    if (commentsResponse) return commentsResponse;
    if (path === "/api/v1/analytics/page-view") return analyticsPageView(request, env);
    if (path === "/api/v1/analytics/event") return analyticsEvent(request, env);
    if(path==="/api/v1/ads/placement"&&request.method==="GET")return publicAdPlacement(url,env);
    if (path === "/api/v1/editorial-boxes" && request.method === "GET") return publicEditorialBoxes(request, env);
    if(path.startsWith("/api/v1/ads/assets/")&&request.method==="GET")return publicAdAsset(env,decodeURIComponent(path.slice("/api/v1/ads/assets/".length)));
    if (path === "/api/v1/internal/ads/monthly" && request.method === "GET") {
      if (!env.ADS_REPORT_SECRET) return json({ error: "Advertising report integration is not configured." }, 503);
      const authorization = request.headers.get("authorization") || "";
      const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      if (!supplied || !safeEqual(supplied, env.ADS_REPORT_SECRET)) return json({ error: "Unauthorized" }, 401);
      return analyticsAdsMonthlyReport(request, env);
    }
    if (!path.startsWith("/admin")) return new Response("Not found", { status: 404 });
    if (!env.DB || !env.ADMIN_PIN || !env.RATE_LIMIT_SECRET) return new Response("Admin service is not configured.", { status: 503 });

    if (path === "/admin/login" || path === "/admin/login/") return request.method === "GET" ? loginPage() : new Response("Method not allowed", { status: 405 });

    if (path === "/admin/api/login" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
      const pin = typeof body.pin === "string" ? body.pin : "";
      if (!/^\d{8}$/.test(pin)) return json({ error: "کد باید هشت رقم باشد." }, 400);

      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const ipHash = await hmac(ip, env.RATE_LIMIT_SECRET);
      const now = Math.floor(Date.now() / 1000);
      const ipState = await rateState(env.DB, "ip", ipHash, now);
      const globalState = await rateState(env.DB, "global", "all", now);
      if (ipState.blocked || ipState.attempts >= IP_LIMIT || globalState.blocked || globalState.attempts >= GLOBAL_LIMIT) {
        return json({ error: "تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره امتحان کنید." }, 429, { "retry-after": String(LOGIN_WINDOW) });
      }
      if (!safeEqual(pin, env.ADMIN_PIN)) {
        await recordFailure(env.DB, "ip", ipHash, now, IP_LIMIT);
        await recordFailure(env.DB, "global", "all", now, GLOBAL_LIMIT);
        return json({ error: "کد واردشده صحیح نیست." }, 401);
      }
      await env.DB.prepare("DELETE FROM auth_attempts WHERE scope='ip' AND key_hash=?").bind(ipHash).run();
      const random = new Uint8Array(32); crypto.getRandomValues(random);
      const token = b64url(random);
      const tokenHash = await sha256(token);
      const expires = now + SESSION_TTL;
      await env.DB.prepare("INSERT INTO admin_sessions(token_hash,created_at,expires_at,last_seen_at) VALUES(?,?,?,?)").bind(tokenHash, now, expires, now).run();
      return json({ ok: true }, 200, { "set-cookie": `${COOKIE_NAME}=${token}; Path=/; Max-Age=${SESSION_TTL}; HttpOnly; Secure; SameSite=Lax` });
    }

    if (path === "/admin/api/logout" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      const session = await currentSession(request, env);
      if (session) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(session.tokenHash).run();
      return json({ ok: true }, 200, { "set-cookie": `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
    }

    // D1 export temporarily blocks database queries, so polling uses a short-lived signed token instead of a D1-backed admin-session lookup.
    if (path === "/admin/api/backup/poll") return handleBackupPoll(request, env);

    const session = await currentSession(request, env);
    if (!session) {
      if (path.startsWith("/admin/api/")) return json({ error: "نشست ورود معتبر نیست یا منقضی شده است.", authenticated: false }, 401);
      return redirect("/admin/login/");
    }

    if (path === "/admin/api/notifications" && request.method === "GET") {
      if (!env.DB) return json({ error: "Database unavailable" }, 503);
      const state = await env.DB.prepare("SELECT chat_last_seen_message_id, request_last_seen_id FROM admin_notification_state WHERE id=1").first();
      const chat = await env.DB.prepare("SELECT COUNT(*) AS total FROM website_chat_messages WHERE sender='visitor' AND id>?").bind(Number(state?.chat_last_seen_message_id || 0)).first();
      const requests = await env.DB.prepare("SELECT COUNT(*) AS total FROM contact_requests WHERE status='pending' AND id>?").bind(Number(state?.request_last_seen_id || 0)).first();
      return json({ chat_unread: Number(chat?.total || 0), requests_unread: Number(requests?.total || 0) });
    }
    if (path === "/admin/api/notifications/read" && request.method === "POST") {
      if (!env.DB) return json({ error: "Database unavailable" }, 503);
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      let body; try { body = await request.json(); } catch { return json({ error: "درخواست نامعتبر است." }, 400); }
      const section = body?.section;
      if (!["chat", "requests"].includes(section)) return json({ error: "بخش اعلان معتبر نیست." }, 400);
      const now = Math.floor(Date.now()/1000);
      if (section === "chat") {
        await env.DB.prepare("UPDATE admin_notification_state SET chat_last_seen_message_id=COALESCE((SELECT MAX(id) FROM website_chat_messages WHERE sender='visitor'),chat_last_seen_message_id),updated_at=? WHERE id=1").bind(now).run();
      } else {
        await env.DB.prepare("UPDATE admin_notification_state SET request_last_seen_id=COALESCE((SELECT MAX(id) FROM contact_requests),request_last_seen_id),updated_at=? WHERE id=1").bind(now).run();
      }
      return json({ ok: true, section });
    }
    
    if (path === "/admin/api/me") return json({ authenticated: true, expires_at: session.expiresAt });
    if (path === "/admin/api/backup/start") return handleBackupStart(request, env);
    if(path.startsWith("/admin/api/chat/")){try{return await handleCommentsRequest.adminWebsiteChatApi(request,env,path);}catch(error){console.error("NOYS admin chat API failed",path,error&&error.stack?error.stack:String(error));return json({error:"خطای داخلی در دریافت اطلاعات چت",detail:String(error?.message||error||"unknown").slice(0,240),path},500);}}
    if (path.startsWith("/admin/api/substack/")) return handleSubstackApi(request, env, path);
    if (path.startsWith("/admin/api/social/")) {
      if (path === "/admin/api/social/draft" && request.method === "POST" && !originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      return handleSocialApi(request, path, env);
    }
    if (path.startsWith("/admin/api/distribution/")) {
      if (request.method === "POST" && !originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      return handleDistributionApi(request, env, path);
    }
    if (path === "/admin/api/telegram/publish" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "لینک مقاله معتبر نیست." }, 400); }
      try {
        const result = await runTelegramPublisher(env, {
          manual: true,
          entryUrl: body.url,
          targetDestinations: Array.isArray(body.destinations) ? body.destinations.filter(x => x === 'channel' || x === 'group') : undefined,
          forceResendDestinations: Array.isArray(body.force_resend_destinations) ? body.force_resend_destinations.filter(x => x === 'channel' || x === 'group') : []
        });
        await handleCommentsRequest.telegramAudit(env, Date.now(), "manual_telegram_publish", null, null, "article", result.test_url, result.failed ? (result.sent ? "partial" : "failed") : (result.already_sent ? "already_sent" : "ok"), { sent: result.sent, failed: result.failed, already_sent: result.already_sent, destinations: (result.destination_results || []).map(x => ({ type: x.type, status: x.status, error: x.error ? x.error.slice(0, 180) : null })) });
        return json({ ok: true, ...result });
      } catch (error) {
        console.error("NOYS manual Telegram publishing failed", String(error));
        return json({ error: String(error?.message || "ارسال انجام نشد.").slice(0, 300) }, 400);
      }
    }
    if (path === "/admin/api/telegram/articles" && request.method === "GET") {
      try {
        const response = await fetch(ORIGIN + "/feed.xml", {
          headers: { "accept": "application/atom+xml, application/xml, text/xml", "user-agent": "NOYS-Admin-Article-Picker/1.0" },
          redirect: "follow",
          cache: "no-store"
        });
        if (!response.ok) throw new Error("فید سایت در دسترس نیست (HTTP " + response.status + ").");
        const items = parseTelegramFeed(await response.text(), { metadataOnly: true })
          .filter(item => item.kind === "article")
          .map(item => ({ title: item.title, url: item.url, image: item.image || "", kind: item.kind }));
        return json({ items, count: items.length }, 200, { "cache-control": "no-store" });
      } catch (error) {
        return json({ error: "دریافت آرشیو مقاله‌ها ناموفق بود: " + String(error?.message || error).slice(0, 180) }, 503, { "cache-control": "no-store" });
      }
    }
    if (path === "/admin/api/telegram/manual-history" && request.method === "GET") {
      try {
        const result = await env.DB.prepare("SELECT id,target_id,outcome,details_json,created_at FROM telegram_admin_audit WHERE action='manual_telegram_publish' ORDER BY created_at DESC LIMIT 50").all();
        const items = (result.results || []).map(row => {
          let details = {};
          try { details = JSON.parse(row.details_json || "{}"); } catch (_) {}
          return { ...row, details };
        });
        return json({ items }, 200, { "cache-control": "no-store" });
      } catch (error) {
        return json({ error: "خواندن تاریخچه ارسال دستی ناموفق بود: " + String(error?.message || error).slice(0, 180) }, 503, { "cache-control": "no-store" });
      }
    }
    if (path === "/admin/api/telegram/manual-history" && request.method === "GET") {
      try {
        const result = await env.DB.prepare("SELECT id,target_id,outcome,details_json,created_at FROM telegram_admin_audit WHERE action='manual_telegram_publish' ORDER BY created_at DESC LIMIT 50").all();
        const items = (result.results || []).map(row => {
          let details = {};
          try { details = JSON.parse(row.details_json || "{}"); } catch (_) {}
          return { ...row, details };
        });
        return json({ items }, 200, { "cache-control": "no-store" });
      } catch (error) {
        return json({ error: "خواندن تاریخچه ارسال دستی ناموفق بود: " + String(error?.message || error).slice(0, 180) }, 503, { "cache-control": "no-store" });
      }
    }
    if (path.startsWith("/admin/api/editorial-boxes")) return handleEditorialBoxesApi(request, env, path);
    if(path.startsWith("/admin/api/ads/"))return adminAdsApi(request,env,path);
    if (path === "/admin/api/analytics/export" && request.method === "GET") return analyticsCsvExport(request, env, "overview");
    if (path === "/admin/api/analytics/ads-export" && request.method === "GET") return analyticsCsvExport(request, env, "ads");
    if (path === "/admin/api/analytics/overview" && request.method === "GET") return analyticsOverview(request, env);
    if (path === "/admin/api/analytics/podcast" && request.method === "GET") return analyticsPodcastOverview(request, env);
    if (path === "/admin/api/analytics/ads" && request.method === "GET") return analyticsAdsOverview(request, env);
    if (path === "/admin/api/analytics/ads-monthly" && request.method === "GET") return analyticsAdsMonthlyReport(request, env);
    if (path === "/admin/api/analytics/ads-monthly-export" && request.method === "GET") return analyticsAdsMonthlyCsvExport(request, env);
    if (path === "/admin/api/telegram/queue/remove" && request.method === "POST") {
      if (!originIsValid(request)) return json({ error: "درخواست نامعتبر است." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "شناسه مورد معتبر نیست." }, 400); }
      const id = Number(body?.id);
      if (!Number.isSafeInteger(id) || id <= 0) return json({ error: "شناسه مورد معتبر نیست." }, 400);
      const result = await env.DB.prepare("UPDATE telegram_publications SET status='baseline',last_error=NULL,updated_at=? WHERE id=? AND status IN ('pending','failed')").bind(Math.floor(Date.now()/1000), id).run();
      if (!Number(result?.meta?.changes ?? result?.changes ?? 0)) return json({ error: "این مورد دیگر در صف قابل حذف نیست؛ ممکن است ارسال شده یا در حال ارسال باشد." }, 409);
      return json({ ok: true, removed: true, id });
    }
    if (path === "/admin/api/telegram/queue" && request.method === "GET") return adminTelegramQueue(request, env);
    if (path === "/admin/api/health" && request.method === "GET") {
      try { return await adminSystemHealth(request, env); }
      catch (error) {
        console.error("NOYS health check failed", error && error.stack ? error.stack : String(error));
        return json({ error: "بررسی سلامت با خطای داخلی روبه‌رو شد: " + String(error?.message || "خطای نامشخص").slice(0, 220), code: "HEALTH_CHECK_FAILED" }, 503);
      }
    }
    if (path.startsWith("/admin/api/series/")) return handleSeriesApi(request, env, path);
    if (path.startsWith("/admin/api/")) return json({ error: "Not found" }, 404);

    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
    if (path === "/admin" || path === "/admin/") return html(dashboardWithAnalytics());
    if (path === "/admin/ads" || path === "/admin/ads/") return html(adsDashboardWithAnalytics());
    if (path === "/admin/content" || path === "/admin/content/") return contentDashboard();
    if (path === "/admin/editorial-boxes" || path === "/admin/editorial-boxes/") return editorialBoxesDashboard(adminSectionPage);
    if (path === "/admin/series" || path === "/admin/series/") return seriesDashboard(adminSectionPage);
    if (path === "/admin/podcast" || path === "/admin/podcast/") return podcastDashboard();
    if (path === "/admin/sources" || path === "/admin/sources/") return sourcesDashboard();
    if (path === "/admin/publishing" || path === "/admin/publishing/") return publishingDashboard();
    if (path === "/admin/calendar" || path === "/admin/calendar/") return buildPublicationCalendarDashboard(adminSectionPage);
    if (path === "/admin/queue" || path === "/admin/queue/") {
      const page = distributionDashboard();
      return adminSectionPage("صف انتشار", "آماده‌سازی، تأیید و پیگیری دستی انتشار در کانال‌های نویز", page.content, page.script);
    }
    if (path === "/admin/telegram-queue" || path === "/admin/telegram-queue/") return telegramQueueDashboard();
    if (path === "/admin/health" || path === "/admin/health/") return systemHealthDashboard();
    if (path === "/admin/backup" || path === "/admin/backup/") return backupDashboard(adminSectionPage);
    if(path==="/admin/chat"||path==="/admin/chat/"){try{return handleCommentsRequest.websiteChatAdminDashboard();}catch(error){console.error("NOYS admin chat page failed",error&&error.stack?error.stack:String(error));const detail=String(error?.message||"خطای داخلی").slice(0,220);const escaped=detail.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));return html("<!doctype html><html lang='fa' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>خطای چت فوری | NOYS</title><body style='margin:0;padding:32px;background:#101112;color:#f3f4f4;font:14px/2 Tahoma,sans-serif'><main style='max-width:760px;margin:auto'><h1>چت فوری موقتاً بارگذاری نشد</h1><p>خطای اجرای صفحه ثبت شد. سایر بخش‌های پنل دست‌نخورده هستند.</p><pre style='white-space:pre-wrap;direction:ltr;text-align:left;background:#191b1d;padding:14px;border-radius:10px'>"+escaped+"</pre><a href='/admin/'>بازگشت به پنل</a></main></body></html>",500);}}
    if (path === "/admin/substack" || path === "/admin/substack/") return substackDashboard();
    if (path === "/admin/social" || path === "/admin/social/") {
      const page = socialDashboard();
      return adminSectionPage("شبکه‌های اجتماعی", "انتخاب محتوا و آماده‌سازی متن برای Threads، X و Instagram", page.content, page.script);
    }
    return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  },
};