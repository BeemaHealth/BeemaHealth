#!/usr/bin/env python3
"""Build a clickable creator dashboard (dashboard.html) from the sheet.

Notes Matt types on the page are posted to Slack (the unattended run can read Slack,
not the artifact database) and kept in the database for the page's own display.
The page marks a note done when it sees "NOTE DONE:" or "NOTE BLOCKED:" in the thread.
"""
import datetime
import json
from pathlib import Path

import sheet

TEMPLATE = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Creator pipeline</title>
<meta name="claude:search" content="Dashboard of affiliate and UGC creator conversations with color-coded statuses, filters, search, message history, and a note box per creator that hands the next step to Claude.">
<style>
:root{--bg:#f5f6f8;--card:#fff;--ink:#151a22;--mute:#5d6674;--line:#dde1e8;--acc:#2457c5;--in:#eef0f4;--out:#dfe9ff;
 --claude:#6d35c9;--claude-bg:#efe6ff;--matt:#b3261e;--matt-bg:#fde3e1;--reply:#8a5200;--reply-bg:#ffedc7;
 --fu:#1b55c0;--fu-bg:#e0ebff;--wait:#0b6b62;--wait-bg:#d8f3ee;--closed:#565f6d;--closed-bg:#e7e9ee;--no:#7a3b46;--no-bg:#f1e1e4}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0f1318;--card:#171c24;--ink:#e8ecf2;--mute:#9aa4b2;--line:#2a313c;--acc:#8db4ff;--in:#232a35;--out:#1d2f52;
 --claude:#c9a8ff;--claude-bg:#2d1f4a;--matt:#ff9a92;--matt-bg:#431c1a;--reply:#ffd06b;--reply-bg:#3b2b08;
 --fu:#94bbff;--fu-bg:#172a4d;--wait:#6fdccd;--wait-bg:#0f322e;--closed:#b4bcc8;--closed-bg:#2a303a;--no:#e2a9b3;--no-bg:#3a2329;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0f1318;--card:#171c24;--ink:#e8ecf2;--mute:#9aa4b2;--line:#2a313c;--acc:#8db4ff;--in:#232a35;--out:#1d2f52;
 --claude:#c9a8ff;--claude-bg:#2d1f4a;--matt:#ff9a92;--matt-bg:#431c1a;--reply:#ffd06b;--reply-bg:#3b2b08;
 --fu:#94bbff;--fu-bg:#172a4d;--wait:#6fdccd;--wait-bg:#0f322e;--closed:#b4bcc8;--closed-bg:#2a303a;--no:#e2a9b3;--no-bg:#3a2329;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:20px 16px 40px}h1{margin:0 0 4px;font-size:24px}.sub{color:var(--mute);margin:0 0 14px}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
button{font:inherit;cursor:pointer}
.f{border:2px solid transparent;border-radius:999px;padding:5px 12px;font-weight:600}
.f[aria-pressed="true"]{border-color:currentColor}
input,textarea{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:8px;padding:8px 10px}
input{min-width:240px}textarea{width:100%;min-height:70px;resize:vertical}
.s-claude{background:var(--claude-bg);color:var(--claude)}.s-matt{background:var(--matt-bg);color:var(--matt)}
.s-reply{background:var(--reply-bg);color:var(--reply)}.s-fu{background:var(--fu-bg);color:var(--fu)}
.s-wait{background:var(--wait-bg);color:var(--wait)}.s-closed{background:var(--closed-bg);color:var(--closed)}
.s-no{background:var(--no-bg);color:var(--no)}.s-all{background:var(--card);color:var(--ink);border-color:var(--line)}
details{background:var(--card);border:1px solid var(--line);border-left-width:6px;border-radius:10px;margin-bottom:8px}
summary{cursor:pointer;padding:12px 14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.n{font-weight:600}.m{color:var(--mute);font-size:13px}.tag{font-size:12px;font-weight:600;border-radius:999px;padding:2px 9px}
.plat{border:1px solid var(--line);color:var(--mute)}
.body{padding:0 14px 14px}.msg{border-radius:10px;padding:8px 11px;margin:6px 0;max-width:85%;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--in)}
.msg.OUT{background:var(--out);margin-left:auto}
.note{border:1px solid var(--line);border-radius:10px;padding:10px;margin:8px 0 12px}
.note .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center}
.save{background:var(--acc);color:var(--card);border:0;border-radius:8px;padding:8px 14px;font-weight:600}
.cancel{background:none;border:1px solid var(--line);color:var(--ink);border-radius:8px;padding:8px 12px}
.reply{white-space:pre-wrap;margin-top:8px}
dialog{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:12px;max-width:420px;padding:18px}dialog::backdrop{background:rgba(0,0,0,.5)}.arch{margin-top:12px;margin-left:auto}
.golink{display:inline-block;border:1px solid var(--line);border-radius:8px;padding:6px 12px;text-decoration:none;color:inherit;font-weight:600}
.ctext{white-space:pre-wrap;margin-top:8px;max-height:420px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:10px;background:var(--bg)}.contract{border-color:var(--matt)}
.todo{border:1px solid var(--matt);border-radius:12px;padding:12px 16px;margin:12px 0;background:var(--card)}.todo h2{margin:0 0 8px;font-size:1.05rem}.todo ol{margin:0;padding-left:20px}.todo li{margin:6px 0}.todo b{font-weight:700}.todo .m{margin:8px 0 0}
</style></head><body><div class="wrap"><h1>Creator pipeline</h1>
<p class="sub">Snapshot from the sheet, __WHEN__. Open a creator, type what you want done, and save. The note posts to #matt-charlie-marketing under your name, and Claude acts on it at its next run (daily at noon).</p>
<div id="todo" class="todo" hidden></div>
<div class="bar" id="st"></div><div class="bar"><input id="q" placeholder="Search name, handle or note" aria-label="Search"><span class="m" id="dbmsg">Connecting notes...</span></div><div id="list"></div></div>
<script>
const DATA=__DATA__;let filter="All",db=null,checked=false;
const TODO=__TODO__;
(function(){const box=document.getElementById("todo");if(!TODO.items||!TODO.items.length)return;box.hidden=false;
 const h=document.createElement("h2");h.textContent="What you need to do ("+TODO.items.length+")";box.append(h);
 const ol=document.createElement("ol");for(const it of TODO.items){const li=document.createElement("li");
  if(it.who){const b=document.createElement("b");b.textContent=it.who+": ";li.append(b)}li.append(document.createTextNode(it.what));ol.append(li)}
 box.append(ol);const m=document.createElement("p");m.className="m";m.textContent="Updated "+TODO.updated+". Claude refreshes this list each run.";box.append(m)})();
const CLS={"Waiting on Claude":"s-claude","Waiting on Matt":"s-matt","Needs our reply":"s-reply","Follow-up scheduled":"s-fu","Waiting on their reply":"s-wait","Closed, no reply":"s-closed","Not qualified":"s-no","Future partner":"s-fu","Trash":"s-closed"};
const ORDER=["Waiting on Matt","Waiting on Claude","Needs our reply","Follow-up scheduled","Waiting on their reply","Closed, no reply","Not qualified","Future partner","Trash"];
const notes={},cards={},cards_contract={};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const archived=r=>{const d=notes["archive-"+r.id];const v=d?d.archived:r.archived;return v==="trash"?"trash":v?"future":""};
const BOX={future:"Future partner",trash:"Trash"};
const shown=r=>archived(r)?BOX[archived(r)]:notes[r.id]&&notes[r.id].status==="pending"?"Waiting on Claude":r.status;
function paint(r){const k=cards_contract[r.id];if(k){const n=notes[r.id],ok=n&&n.note&&n.note.startsWith("CONTRACT APPROVED "+r.id+" "+r.contract.version);k.btn.disabled=!db||ok||!!archived(r);k.st.textContent=ok?(n.status==="done"?"Approved. "+(n.reply||""):"Approved. Claude sends it on its next run."):"To change something, write it in the note box below."}
 const c=cards[r.id],s=shown(r),n=notes[r.id];c.chip.textContent=s;c.chip.className="tag "+CLS[s];
 c.card.style.borderLeftColor="var(--"+CLS[s].slice(2)+")";
 const pending=n&&n.status==="pending";
 if(document.activeElement!==c.box){if(pending)c.box.value=n.note;else if(c.box.dataset.dirty!=="1")c.box.value=""}
 c.arch.textContent=archived(r)?"Move or restore":"Archive";c.arch.disabled=!db;
 c.cancel.hidden=!pending;c.save.textContent=pending?"Update note":"Save note for Claude";
 c.info.textContent=pending?"Saved. Waiting on Claude.":n&&n.status==="done"?"Last note: "+n.note:"";
 c.reply.textContent=n&&n.status==="done"&&n.reply?"Claude ("+(n.handled_at||"")+"): "+n.reply:""}
function apply(){const q=document.getElementById("q").value.toLowerCase(),bar=document.getElementById("st");let any=0;
 for(const r of DATA){const ok=(filter==="All"?!archived(r):shown(r)===filter)&&(!q||(JSON.stringify(r)+JSON.stringify(notes[r.id]||"")).toLowerCase().includes(q));cards[r.id].card.hidden=!ok;if(ok)any++}
 document.getElementById("none").hidden=any>0;
 bar.textContent="";for(const n of ["All",...ORDER]){const c=n==="All"?DATA.filter(r=>!archived(r)).length:DATA.filter(r=>shown(r)===n).length;if(!c&&n!==filter)continue;
  const b=el("button","f "+(CLS[n]||"s-all"),n+" ("+c+")");b.setAttribute("aria-pressed",n===filter);b.onclick=()=>{filter=n;apply()};bar.append(b)}}
const CHANNEL="C0BUDF3CNAD";
async function slack(tool,input){const mcp=await window.claude.use("mcp");if(!mcp)throw {code:"unavailable"};return mcp.callTool("Slack",tool,input,{cache:false})}
function why(e){return e&&(e.code==="needs_reauth"||e.code==="server_not_connected")?"Connect Slack in claude.ai Settings, then try again.":e&&(e.code==="not_in_manifest"||e.code==="approval_required")?"Slack access was not allowed for this page.":"Slack did not confirm. Check #matt-charlie-marketing before sending again."}
async function checkDone(r){const n=notes[r.id];if(!n||n.status!=="pending"||!n.ts)return;
 try{const res=await slack("slack_read_thread",{channel_id:CHANNEL,message_ts:n.ts}),p=res.payload,t=p&&p.messages?String(p.messages):String(typeof p==="string"?p:JSON.stringify(p));
  const m=[...t.matchAll(/NOTE (DONE|BLOCKED):\\s*([^\\n]*)/g)].pop();if(!m)return;
  await db.doc("notes/"+r.id).set({...n,status:"done",reply:(m[1]==="BLOCKED"?"Could not do it: ":"")+m[2],handled_at:new Date().toLocaleString()})}catch(e){}}
async function save(r){const c=cards[r.id],text=c.box.value.trim();if(!db||!text)return;c.save.disabled=true;c.info.textContent="Sending...";
 const base={status:"pending",note:text,name:r.name,handle:r.handle,platform:r.platform,updated_at:new Date().toISOString()};
 try{const res=await slack("slack_send_message",{channel_id:CHANNEL,message:"[Dashboard note] creator_id="+r.id+" "+r.handle+" ("+r.name+")\\nNOTE: "+text});
  const p=res.payload,ts=p&&p.message_context?p.message_context.message_ts:(JSON.stringify(p).match(/\\d{10}\\.\\d{6}/)||[""])[0];
  await db.doc("notes/"+r.id).set({...base,ts});c.box.dataset.dirty=""}
 catch(e){c.info.textContent="Not sent. "+why(e);c.save.disabled=false;return}c.save.disabled=false}
async function cancel(r){const c=cards[r.id];if(!db)return;try{await db.doc("notes/"+r.id).delete();c.box.value="";c.box.dataset.dirty=""}catch(e){c.info.textContent="Could not remove the note. Try again."}}
function confirmArchive(r){const cur=archived(r),d=el("dialog"),row=el("div","bar"),msg=el("p","m"),no=el("button","cancel","Cancel");
 no.type="button";no.onclick=()=>d.close();d.onclose=()=>d.remove();
 const put=async(to,btn)=>{btn.disabled=true;msg.textContent="Saving...";
  try{await slack("slack_send_message",{channel_id:CHANNEL,message:"[Dashboard archive] creator_id="+r.id+" ("+r.name+")\\n"+(to?"ARCHIVE "+to.toUpperCase():"UNARCHIVE")});
   await db.doc("notes/archive-"+r.id).set({archived:to,name:r.name,updated_at:new Date().toISOString()});d.close()}
  catch(e){msg.textContent="Not saved. "+why(e);btn.disabled=false}};
 d.append(el("p","n",(cur?"Move ":"Archive ")+r.name+"?"),el("p","","Future partners and Trash both stay visible to you under their own filters, and Claude will not read, message or follow up with anyone in either."),msg,row);
 for(const [to,label] of [["future","Future partner"],["trash","Trash"],["","Restore to active"]]){if(to===cur)continue;const b=el("button",to==="trash"?"cancel":"save",label);b.type="button";b.onclick=()=>put(to,b);row.append(b)}
 row.append(no);document.body.append(d);d.showModal()}
function build(){const list=document.getElementById("list");
 for(const r of DATA){const card=el("details"),s=el("summary"),chip=el("span","tag");
  s.append(el("span","n",r.name),chip,el("span","tag plat",r.platform),el("span","m",r.follow_up_scheduled?"follow-up "+r.follow_up_scheduled:""),el("span","m",r.handle));card.append(s);
  const b=el("div","body");b.append(el("p","",r.conversation_summary));
  for(const[k,v]of[["Waiting on Matt for",r.waiting_on_matt_for],["Not qualified because",r.not_qualified_reason],["Slack sent",r.slack_sent_at]])if(v)b.append(el("p","m",k+": "+v));
  if(r.contract){const k=el("div","note contract"),h=el("div","n","Contract "+r.contract.version+" for your review"),tx=el("div","ctext",r.contract.text),ab=el("button","save","Approve this contract"),st=el("span","m"),rw=el("div","row");
   let armed=false;ab.type="button";ab.disabled=true;
   ab.onclick=async()=>{if(!armed){armed=true;ab.textContent="Click again to approve and send "+r.contract.version;return}
    ab.disabled=true;cards[r.id].box.value="CONTRACT APPROVED "+r.id+" "+r.contract.version;await save(r);armed=false;ab.textContent="Approve this contract";paint(r);apply()};
   rw.append(ab,st);k.append(h,tx,rw);b.append(k);cards_contract[r.id]={btn:ab,st}}
  if((r.links||[]).length){const lk=el("div","bar");for(const [t,u] of r.links){const x=el("a","golink",t+" \u2197");x.href=u;x.target="_blank";x.rel="noopener noreferrer";lk.append(x)}b.append(lk)}
  const note=el("div","note"),lab=el("label","n","Your note for Claude"),box=el("textarea"),row=el("div","row"),sv=el("button","save"),cx=el("button","cancel","Remove note"),info=el("span","m"),reply=el("div","reply m");
  box.id="note-"+r.id;lab.htmlFor=box.id;box.placeholder="e.g. Yes, voiceover is fine. Keep the offer.";sv.disabled=true;cx.hidden=true;
  box.oninput=()=>box.dataset.dirty="1";sv.onclick=()=>save(r);cx.onclick=()=>cancel(r);row.append(sv,cx,info);note.append(lab,box,row,reply);b.append(note);
  const thread=el("div"),tg=el("button","cancel");thread.hidden=true;thread.id="thread-"+r.id;tg.type="button";tg.setAttribute("aria-controls",thread.id);
  const chans=[...new Set(r.messages.map(m=>m.channel))].sort((a,c)=>a==="Instagram"?-1:c==="Instagram"?1:0),two=chans.length>1;
  const tabs=el("div","bar"),body=el("div");thread.append(tabs,body);
  const show=ch=>{body.textContent="";tabs.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.ch===ch));
   if(two)body.append(el("p","m",ch==="GRIN"?"GRIN: closed. This creator moved to Instagram, so Claude does not message them here. History only.":"Instagram: live channel."));
   for(const m of r.messages.filter(m=>m.channel===ch)){const who=m.direction==="IN"?"Them":m.direction==="SYSTEM"?"GRIN automated notice":"Us";body.append(el("div","m",who+" - "+m.at+" - "+m.channel),el("div","msg "+m.direction,m.text))}};
  if(two)for(const ch of chans){const x=el("button","f "+(ch==="GRIN"?"s-closed":"s-wait"),ch+(ch==="GRIN"?" (closed)":" (live)"));x.type="button";x.dataset.ch=ch;x.onclick=()=>show(ch);tabs.append(x)}
  const label=()=>{tg.textContent=(thread.hidden?"See":"Hide")+" conversation thread ("+r.messages.length+")";tg.setAttribute("aria-expanded",!thread.hidden)};
  tg.onclick=()=>{if(!body.childElementCount)show(chans[0]);thread.hidden=!thread.hidden;label()};
  if(r.messages.length){label();b.append(tg,thread)}else b.append(el("p","m","No messages recorded for this creator."));
  const ar=el("button","cancel arch","Archive");ar.type="button";ar.disabled=true;ar.onclick=()=>confirmArchive(r);const ab2=el("div","bar");ab2.append(ar);b.append(ab2);
  card.append(b);list.append(card);cards[r.id]={card,chip,box,save:sv,cancel:cx,info,reply,arch:ar};paint(r)}
 const none=el("p","m","No creators match.");none.id="none";none.hidden=true;list.append(none)}
build();apply();document.getElementById("q").oninput=apply;
(async()=>{const msg=document.getElementById("dbmsg");db=window.claude?await window.claude.use("db"):null;
 if(!db){msg.textContent="Notes are not available here. Open this page on claude.ai while signed in.";return}
 db.collection("notes").onSnapshot(snap=>{for(const k in notes)delete notes[k];for(const d of snap.docs)notes[d.id]=d.data();
  for(const r of DATA){cards[r.id].save.disabled=false;paint(r)}msg.textContent="Notes connected.";apply();
  if(!checked){checked=true;for(const r of DATA)checkDone(r)}},
  ()=>{msg.textContent="Notes could not load. Reload the page."})})();
</script></body></html>"""


def norm(name):
    return "".join(ch for ch in (name or "").lower() if ch.isalnum())


def links(row):
    """Direct links into the live conversation(s) for one creator."""
    path = Path(__file__).with_name("grin-ids.json")
    ids = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    channels = {m["channel"] for m in row["messages"]}
    out = []
    handle = row.get("handle", "").lstrip("@")
    if handle:
        out.append(["Open Instagram chat", "https://ig.me/m/" + handle])
    if "GRIN" in channels or row.get("platform") == "GRIN":
        key = norm(row["name"])
        cid = next((v for k, v in ids.items() if norm(k) == key), None)
        if cid is None and len(key) > 4:
            near = [v for k, v in ids.items() if norm(k).startswith(key)]
            cid = near[0] if len(near) == 1 else None
        if cid:
            out.append(["Open GRIN chat", "https://app.grin.ai/v2/conversations?creatorId=" + cid])
        else:
            out.append(["Open GRIN (search by name)", "https://app.grin.ai/v2/conversations"])
    return out


def main():
    msgs = sorted(sheet.read(sheet.MESSAGES, sheet.MESSAGE_COLS), key=lambda m: sheet.pad_time(m["sent_at"]))
    rows = []
    for creator in sheet.read(sheet.CREATORS, sheet.CREATOR_COLS):
        mine = [m for m in msgs if m["ig_username"] == creator["ig_username"]]
        row = sheet.status_row(dict(creator, archived=""), mine)
        row["archived"] = creator.get("archived", "")
        row["id"] = creator["creator_id"]
        row["messages"] = [{"at": m["sent_at"], "direction": m["direction"], "text": m["exact_text"],
                            "channel": "GRIN" if m["variant"] == "GRIN" or "grin.ai" in m["thread_url"] or m["ig_username"].startswith("grin-") else "Instagram"} for m in mine]
        row["links"] = links(row)
        versions = sorted(Path(__file__).with_name("contracts").glob(row["id"] + "-v*.md"))
        if versions:
            latest = versions[-1]
            row["contract"] = {"version": latest.stem.split("-")[-1], "text": latest.read_text(encoding="utf-8")}
        rows.append(row)
    order = ["Waiting on Matt", "Needs our reply", "Follow-up scheduled",
             "Waiting on their reply", "Closed, no reply", "Not qualified"]
    rows.sort(key=lambda r: r["last_activity"], reverse=True)
    rows.sort(key=lambda r: order.index(r["status"]))
    data = json.dumps(rows, ensure_ascii=False).replace("<", "\\u003c")
    todo_file = Path(__file__).with_name("todo.json")
    todo = json.loads(todo_file.read_text(encoding="utf-8")) if todo_file.exists() else {"items": []}
    todo_js = json.dumps(todo, ensure_ascii=False).replace("<", "\\u003c")
    when = datetime.datetime.now().strftime("%b %d, %H:%M")
    Path(__file__).with_name("dashboard.html").write_text(
        TEMPLATE.replace("__WHEN__", when).replace("__TODO__", todo_js).replace("__DATA__", data), encoding="utf-8")
    ids = [r["id"] for r in rows]
    print(f"dashboard.html: {len(rows)} creators, {len(set(ids))} unique ids")


if __name__ == "__main__":
    main()
