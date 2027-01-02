#!/usr/bin/env bash
# usage: capture-653.sh <signed-out session, already open> <screenshot dir>   (opens and reads only; nothing is sent)
S="$1"; D="$2"; mkdir -p "$D"
A(){ agent-browser --session "$S" "$@"; }
M(){ agent-browser --session r0041-member "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
F='JSON.stringify((()=>{const e=document.activeElement;return e?e.tagName+" "+(e.getAttribute("data-testid")||e.getAttribute("aria-label")||e.textContent.trim().slice(0,40)):null})())'
H='JSON.stringify([...document.querySelectorAll("header button, header a, [data-sidebar=sidebar] a, [data-sidebar=sidebar] button")].filter(e=>e.getClientRects().length).map(e=>(e.getAttribute("data-testid")||e.getAttribute("aria-label")||e.textContent.trim().slice(0,30))))'
echo "$(date -u +%FT%TZ) version before: $(v)"
A network route '**/api/interactions*' --abort >/dev/null; A network route '**/api/telemetry/**' --abort >/dev/null; A errors --clear >/dev/null; A console --clear >/dev/null
for size in "1440 900" "1024 768" "768 1024" "390 844"; do
  set -- $size; w=$1; A set viewport "$1" "$2" >/dev/null; A open https://awesome.video/ >/dev/null; A wait 3000 >/dev/null
  echo "== 653-3 width $(A eval innerWidth)"; echo "controls: $(A eval "$H")"; A screenshot "$D/home-$w.png" >/dev/null
  for i in $(seq 1 18); do A press Tab >/dev/null; echo "tab $i: $(A eval "$F")"; done
  if [ "$w" -lt 1440 ]; then
    A open https://awesome.video/ >/dev/null; A wait 2500 >/dev/null
    A click '[data-testid=mobile-drawer-trigger]' >/dev/null; A wait 900 >/dev/null
    echo "drawer open dialogs: $(A eval 'JSON.stringify([...document.querySelectorAll("[role=dialog]")].map(d=>[d.querySelector("h2")?.textContent.trim(),d.querySelectorAll("a,button").length]))')"; A screenshot "$D/drawer-$w.png" >/dev/null
    A press Escape >/dev/null; A wait 900 >/dev/null; echo "after Escape: dialogs $(A eval 'document.querySelectorAll("[role=dialog]").length') focus $(A eval "$F")"
  fi
done
echo "== 653-4"
A set viewport 1440 900 >/dev/null; A open https://awesome.video/ >/dev/null; A wait 3000 >/dev/null
A click '[data-testid=contact-open-form]' >/dev/null; A wait 1200 >/dev/null
echo "footer contact dialog: $(A eval 'JSON.stringify([...document.querySelectorAll("[role=dialog]")].map(d=>[d.querySelector("h2")?.textContent.trim(),d.querySelectorAll("input,textarea,select").length]))')"; A screenshot "$D/contact-dialog.png" >/dev/null; A press Escape >/dev/null; A wait 900 >/dev/null
A eval '[...document.querySelectorAll("header button")].find(b=>b.textContent.includes("Search")).setAttribute("data-r27","search")' >/dev/null
A click '[data-r27=search]' >/dev/null; A wait 1500 >/dev/null
echo "palette contact item: $(A eval 'JSON.stringify(document.querySelector("[data-testid=contact-palette-item]")?.textContent??null)')"; A screenshot "$D/palette.png" >/dev/null; A press Escape >/dev/null
A set viewport 1024 768 >/dev/null; A open https://awesome.video/resource/190152 >/dev/null; A wait 3500 >/dev/null
echo "breadcrumb controls: $(A eval 'JSON.stringify([...document.querySelectorAll("[data-testid=page-breadcrumb] a, [data-testid=page-breadcrumb] button, [data-testid=page-breadcrumb] select")].map(e=>e.tagName+" "+(e.getAttribute("data-testid")||e.getAttribute("aria-label")||e.textContent.trim().slice(0,30))))')"; A screenshot "$D/resource-1024.png" >/dev/null
echo "page errors: $(A errors)"; echo "console errors: $(A console | grep -ci '^\[error\]')"
echo "== 653-5"
for size in "1440 900" "390 844"; do
  set -- $size; w=$1; M set viewport "$1" "$2" >/dev/null; M open https://awesome.video/ >/dev/null; M wait 3000 >/dev/null
  M click 'header button[aria-haspopup=menu]' >/dev/null; M wait 1000 >/dev/null
  echo "account menu $(M eval innerWidth): $(M eval 'JSON.stringify([...document.querySelectorAll("[role=menu] [role^=menuitem]")].map(e=>e.textContent.trim().replace(/[^ ]+@[^ ]+/g,"[address]")))')"; M press Escape >/dev/null
done
M set viewport 1280 800 >/dev/null; M open https://awesome.video/ >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
