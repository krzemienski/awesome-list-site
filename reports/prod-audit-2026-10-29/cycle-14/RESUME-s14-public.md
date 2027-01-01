# RESUME s14-public - IN PROGRESS
Rev 0692f2eb (checked after AX-013 and PC-017). Rows file: cycle-14/s14-public.md. Probe lib /tmp/s14pub (lib.sh: `export S=s14p-x; source /tmp/s14pub/lib.sh; go URL W H; ev JS; ab ...`; ab set offline on|off; ab network route EXACT_URL --abort (globs do NOT match, exact URLs do); failnav.js init-script for JS-level fetch fail). Spec per row = cycle-12/s12-public.md rows. zsh: pass widths as separate args.
Done: AX-001..019 (AX-013 FAIL: contact chunks never recover; reported to team-lead), PC-001..019 except PC-020 (UNVERIFIED rule analytics, to write).
Gotchas learned: /about has no sidebar by design (data-browse-sidebar=false); resource page >=1280 has no breadcrumb disclosure (Back + chips); back-to-top needs real scroll >600.
Next: PC-020 (UNVERIFIED), PC-021.. in order, then PS-001..022, PS-052..063.
Sessions in use: s14p-* (close all at end with agent-browser --session NAME close, listing via agent-browser session list).
