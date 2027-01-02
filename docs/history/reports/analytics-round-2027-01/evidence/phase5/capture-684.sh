#!/usr/bin/env bash
# usage: capture-684.sh <screenshot dir>   Member Profile page; the dialog is opened and cancelled, never confirmed.
mkdir -p "$1"; D="$(cd "$1" && pwd)"; M(){ agent-browser --session r0041-member "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
mask='const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.textContent.includes("@"))n.textContent=n.textContent.replace(/\S+@\S+/g,"[address]")}document.querySelectorAll("input").forEach(i=>{if(i.value.includes("@"))i.value="[address]"});1'
echo "$(date -u +%FT%TZ) version before: $(v) ready=$(curl -s -o /dev/null -w '%{http_code}' https://awesome.video/api/health/ready)"
M network route '**/api/auth/logout*' --abort >/dev/null
for size in "1440 900" "390 844"; do
  set -- $size; w=$1; M set viewport "$1" "$2" >/dev/null; M open 'https://awesome.video/profile?tab=security' >/dev/null; M wait 3500 >/dev/null
  echo "== width $(M eval innerWidth)"
  echo "layout: $(M eval 'JSON.stringify({at:location.pathname,scrollW:document.documentElement.scrollWidth,boxes:["h1","[data-testid=button-logout-all]","[role=tablist]"].map(s=>{const e=document.querySelector(s);if(!e)return [s,null];const r=e.getBoundingClientRect();return [s,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})})')"
  M eval "$mask" >/dev/null; M screenshot "$D/profile-$w.png" >/dev/null
  M click '[data-testid=button-logout-all]' >/dev/null; M wait 900 >/dev/null
  echo "dialog: $(M eval 'JSON.stringify((d=>d&&[d.querySelector("h2")?.textContent,[...d.querySelectorAll("button")].map(b=>b.textContent.trim())])(document.querySelector("[data-testid=dialog-logout-all-confirm]")))')"
  M screenshot "$D/dialog-$w.png" >/dev/null
  M click '[data-testid=button-logout-all-cancel]' >/dev/null; M wait 900 >/dev/null
  echo "after Cancel: $(M eval 'JSON.stringify({dialog:!!document.querySelector("[data-testid=dialog-logout-all-confirm]"),at:location.pathname,error:!!document.querySelector("[data-testid=profile-logout-error]"),stillSignedIn:!!document.querySelector("[data-testid=button-logout-all]")})')"
done
echo "logout requests seen: $(M network requests --filter /api/auth/logout | grep -c 'api/auth/logout')"
M set viewport 1280 800 >/dev/null; M open https://awesome.video/ >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
