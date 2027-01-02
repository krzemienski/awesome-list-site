#!/usr/bin/env bash
# usage: capture-653-4.sh <signed-out session> <screenshot dir>   (opens only; nothing is sent)
S="$1"; D="$2"; mkdir -p "$D"; A(){ agent-browser --session "$S" "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
Q='JSON.stringify([...document.querySelectorAll("[role=dialog]")].map(d=>[d.querySelector("h2")?.textContent.trim(),d.querySelectorAll("input,textarea,select").length]))'
echo "$(date -u +%FT%TZ) version before: $(v)"
A set viewport 1440 900 >/dev/null; A open https://awesome.video/ >/dev/null; A wait 3000 >/dev/null
echo "footer button: $(A eval 'const b=document.querySelector("[data-testid=contact-open-form]"); b.scrollIntoView(); b.click(); "DOM click (below the fold in headless)"')"; A wait 2500 >/dev/null
echo "footer contact dialog: $(A eval "$Q")"; A screenshot "$D/contact-dialog.png" >/dev/null
A open https://awesome.video/ >/dev/null; A wait 3000 >/dev/null; A press Meta+k >/dev/null; A wait 2000 >/dev/null
echo "palette dialog: $(A eval "$Q")"
echo "palette contact item: $(A eval 'JSON.stringify(document.querySelector("[data-testid=contact-palette-item]")?.textContent??null)')"; A screenshot "$D/palette.png" >/dev/null; A press Escape >/dev/null
A set viewport 1024 768 >/dev/null; A open https://awesome.video/resource/190152 >/dev/null; A wait 3500 >/dev/null
A click '[data-testid=button-breadcrumb-ellipsis]' >/dev/null; A wait 900 >/dev/null
echo "breadcrumb disclosure: $(A eval 'JSON.stringify([...document.querySelectorAll("[role=menu] [role^=menuitem], [data-radix-popper-content-wrapper] a")].map(e=>e.textContent.trim()))')"; A screenshot "$D/breadcrumb-open.png" >/dev/null; A press Escape >/dev/null
echo "page errors: $(A errors)"
echo "$(date -u +%FT%TZ) version after: $(v)"
