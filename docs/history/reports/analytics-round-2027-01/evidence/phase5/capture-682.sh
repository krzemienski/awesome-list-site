#!/usr/bin/env bash
# usage: capture-682.sh <session name>
# Signed out. The proxy blocks every outside host (GA, Replit Analytics, PostHog, Amplitude, Mixpanel),
# so no figure reaches a real report. webdriver is hidden and consent granted in this browser only.
S="$1"; A(){ agent-browser --session "$S" "$@"; }
v(){ curl -s --max-time 10 https://awesome.video/api/version; }
I="$(mktemp -d)/init.js"
echo 'Object.defineProperty(Navigator.prototype,"webdriver",{get:()=>false});localStorage.setItem("analytics-consent","granted");' > "$I"
echo "$(date -u +%FT%TZ) version before: $(v)"
agent-browser --session "$S" --executable-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --proxy http://127.0.0.1:9 --proxy-bypass 'awesome.video,.awesome.video' --user-agent 'Mozilla/5.0 (Macintosh) Chrome awesome-audit' --init-script "$I" open about:blank >/dev/null
A network route '**/api/telemetry/**' --abort >/dev/null; A network route '**/api/interactions*' --abort >/dev/null
for p in / /category/encoding-codecs /resource/190152; do
  A open "https://awesome.video$p" >/dev/null; A wait 4000 >/dev/null; A click 'h1' >/dev/null; A wait 1000 >/dev/null
  A eval 'Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"hidden"});document.dispatchEvent(new Event("visibilitychange"));1' >/dev/null; A wait 1500 >/dev/null
  echo "== $p webdriver=$(A eval 'navigator.webdriver')"
  echo "performance events: $(A eval 'JSON.stringify((window.dataLayer||[]).map(a=>Array.from(a)).filter(a=>a[0]==="event"&&a[1]==="performance").map(a=>[a[2].metric_name,a[2].page_type]))')"
  echo "web-vitals file requests: $(A eval 'JSON.stringify(performance.getEntriesByType("resource").map(e=>e.name.split("/").pop()).filter(n=>n.includes("web-vitals")))')"
done
A close >/dev/null
echo "$(date -u +%FT%TZ) version after: $(v)"
