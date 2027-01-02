#!/usr/bin/env bash
# Row 35 (#655): two step updates that change nothing, as audit admin, in an own tab.
A(){ agent-browser --session r0041-admin "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
echo "$(date -u +%FT%TZ) version before: $(v)"
A tab new https://awesome.video/about >/dev/null; A wait 2500 >/dev/null
A eval '(async()=>{const get=async u=>{const r=await fetch(u,{credentials:"include"});return [r.status,await r.json()]};const [s,js]=await get("/api/admin/journeys");const list=Array.isArray(js)?js:js.journeys;if(s!==200)return "journeys "+s;const j=list[0];const read=async()=>(await get("/api/admin/journeys/"+j.id+"/steps"))[1];const before=await read(),steps=Array.isArray(before)?before:before.steps;const id=steps[0].id,url="/api/admin/journeys/"+j.id+"/steps/"+id;const send=async b=>{const r=await fetch(url,{method:"PATCH",credentials:"include",headers:{"content-type":"application/json"},body:b});return b+" -> "+r.status+" "+await r.text()};const out=["PATCH "+url,await send("{}"),await send("{\"zzz\":1}")];const after=await read(),a=Array.isArray(after)?after:after.steps;out.push("step before: "+JSON.stringify(steps[0]),"step after: "+JSON.stringify(a[0]),"all steps unchanged: "+(JSON.stringify(steps)===JSON.stringify(a)));return out.join("\n")})()'
A tab close >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
A tab
