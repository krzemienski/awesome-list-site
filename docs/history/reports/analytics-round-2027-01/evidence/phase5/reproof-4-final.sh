#!/usr/bin/env bash
# Row 4 (#624) again. Every write to the preferences is answered 500 inside the page and never sent.
# The subscribed / paused state shown is faked in this browser only. No real retry.
M(){ agent-browser --session r0041-member "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
real='(async()=>{const j=await (await fetch("/api/notification-preferences",{credentials:"include"})).json();return JSON.stringify(j,(k,x)=>/userId|^id$|^email$/.test(k)?undefined:x)})()'
look='JSON.stringify((c=>({switches:[...c.querySelectorAll("[role=switch],[role=checkbox],input[type=checkbox]")].map(s=>s.getAttribute("aria-checked")??s.checked),buttons:[...c.querySelectorAll("button")].map(b=>b.textContent.trim()).filter(t=>/Pause|Resume|Unsubscribe/.test(t)),pausedLine:(c.textContent.match(/Paused until [0-9\/]+/)||[null])[0],messages:[...document.querySelectorAll("[role=alert],[role=status],li[data-state]")].map(e=>e.textContent.trim()).filter(Boolean),claimsSuccess:/Notifications (paused|resumed)\.|unsubscribed from|preferences saved/i.test(document.body.innerText)}))(document.querySelector("[data-testid=card-notification-preferences]")))'
plain(){ M open https://awesome.video/settings >/dev/null; M wait 4000 >/dev/null; M eval "$real"; }
one(){ # button, JSON fields laid over the real preferences for the read
  echo "== $1 (read shows: $2)"
  M open https://awesome.video/ >/dev/null; M wait 3000 >/dev/null
  M eval "window.__w=[];const f=window.fetch,over=$2;window.fetch=async(i,o)=>{const u=String(i.url||i),m=(o&&o.method)||i.method||'GET';if(u.includes('/api/notification-preferences')){if(m!=='GET'){window.__w.push(m+' '+((o&&o.body)||''));return new Response('{\"message\":\"Service problem\"}',{status:500,headers:{'content-type':'application/json'}})}const r=await f(i,o);return new Response(JSON.stringify({...(await r.json()),...over}),{status:200,headers:{'content-type':'application/json'}})}return f(i,o)};history.pushState({},'','/settings');1" >/dev/null
  M wait 4000 >/dev/null; echo "shown: $(M eval "$look")"
  M eval "[...document.querySelectorAll('[data-testid=card-notification-preferences] button')].find(b=>b.textContent.trim()==='$1').setAttribute('data-r27','x');1" >/dev/null
  M click '[data-r27=x]'; M wait 2500 >/dev/null
  echo "after: $(M eval "$look")"
  echo "writes answered inside the page, never sent: $(M eval 'JSON.stringify(window.__w)')"
  M screenshot "$PWD/reproof-4-final-${1%% *}.png" >/dev/null
}
echo "$(date -u +%FT%TZ) version before: $(v)"
M set viewport 1280 4000 >/dev/null
echo "real preferences before: $(plain)"
one 'Pause for 7 days' '{"emailDigestEnabled":true,"inAppEnabled":true,"pausedUntil":null}'
one 'Resume now' '{"emailDigestEnabled":true,"inAppEnabled":true,"pausedUntil":"2027-02-01T00:00:00.000Z"}'
one 'Unsubscribe all' '{"emailDigestEnabled":true,"inAppEnabled":true,"pausedUntil":null}'
echo "real preferences after: $(plain)"
M set viewport 1280 800 >/dev/null; M open https://awesome.video/ >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
