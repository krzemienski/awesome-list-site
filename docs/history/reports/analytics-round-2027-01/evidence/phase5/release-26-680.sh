#!/usr/bin/env bash
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
S='JSON.stringify({at:location.pathname,find:new URLSearchParams(location.search).has("find"),field:document.querySelector("[data-testid=input-contributions-search]")?.value??null,stored:sessionStorage.getItem("private-searches")!==null,owner:sessionStorage.getItem("private-searches-owner")!==null,ownerIsFake:sessionStorage.getItem("private-searches-owner")==="r27-not-me"})'
SESSION=r0041-member
A(){ agent-browser --session "$SESSION" "$@"; }
st(){ echo "$1: $(A eval "$S")"; }
rl(){ A network requests --clear >/dev/null; A reload >/dev/null; A wait 3000 >/dev/null; }
carry(){ echo "  requests carrying $1: $(A network requests --filter "$1" | grep -c "$1")"; }
type_(){ A fill '[data-testid=input-contributions-search]' "$1" >/dev/null; A wait 1500 >/dev/null; }
echo "$(date -u +%FT%TZ) version before: $(v) ready=$(curl -s -o /dev/null -w '%{http_code}' https://awesome.video/api/health/ready)"
echo "== 680-2"; st "before reload (old code still in tab)"; rl; st "after reload"; carry zz-r27-pre
echo "== 680-3"; type_ zz-r27-post; st typed; rl; st "reload 1"; rl; st "reload 2"
echo "== 680-4"; A network route '**/api/auth/user' --abort >/dev/null; rl; st "auth aborted"; A network unroute '**/api/auth/user' >/dev/null; rl; st "auth back"
echo "== 680-5"; A eval 'sessionStorage.setItem("private-searches-owner","r27-not-me")' >/dev/null; st "owner replaced"; rl; st "after reload"; carry zz-r27-post
echo "== restore"; type_ ""; A open https://awesome.video/ >/dev/null; A wait 1500 >/dev/null; st restored
SESSION=r27-lead-member
echo "== 680-7"; A network route '**/api/interactions*' --abort >/dev/null; A network route '**/api/telemetry/**' --abort >/dev/null; A open https://awesome.video/contributions >/dev/null; A wait 3000 >/dev/null; st opened; type_ zz-r27-lead; st typed; rl; st "reload 1"; rl; st "reload 2"; type_ ""; A open https://awesome.video/ >/dev/null; A wait 1500 >/dev/null; st restored
SESSION=r27-a-680-visitor
echo "== 680-6"
agent-browser --session "$SESSION" --executable-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --proxy http://127.0.0.1:9 --proxy-bypass 'awesome.video,.awesome.video' --user-agent 'Mozilla/5.0 (Macintosh) Chrome awesome-audit' open https://awesome.video/ >/dev/null
A wait 2500 >/dev/null; A eval 'sessionStorage.setItem("private-searches",JSON.stringify({k:"zz-r27"}))' >/dev/null; st planted; rl; st "after reload"
echo "  auth/user requests: $(A network requests --filter /api/auth/user | grep -c 'api/auth/user')"
A close >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
