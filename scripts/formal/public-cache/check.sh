#!/usr/bin/env bash
# Model-check the public catalog cache (server/cache/publicCache.ts).
#   bash scripts/formal/public-cache/check.sh            # the code as it is: must PASS
#   bash scripts/formal/public-cache/check.sh --mutants  # each broken variant: must FAIL
# Needs Java 11+. Downloads TLA+ tools v1.7.4 once, checksum-pinned.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
JAR_VERSION="1.7.4"
JAR_SHA256="936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88"
JAR_DIR="${TLA2TOOLS_DIR:-$HOME/.cache/awesome-formal/tla-$JAR_VERSION}"
JAR="$JAR_DIR/tla2tools.jar"

if [ ! -f "$JAR" ]; then
  mkdir -p "$JAR_DIR"
  curl -sSL -o "$JAR" "https://github.com/tlaplus/tlaplus/releases/download/v$JAR_VERSION/tla2tools.jar"
fi
actual="$(shasum -a 256 "$JAR" | cut -d' ' -f1)"
if [ "$actual" != "$JAR_SHA256" ]; then
  echo "tla2tools.jar checksum mismatch ($actual); delete $JAR and rerun" >&2
  exit 2
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cp "$HERE/PublicCache.tla" "$WORK/"

# run_tlc <variant> <invariants...>; prints TLC's tail, returns TLC's status
run_tlc() {
  local variant="$1"; shift
  {
    echo 'CONSTANTS'
    echo '  Readers = {r1, r2, r3}'
    echo '  Writers = {w1, w2}'
    echo "  Variant = \"$variant\""
    echo 'SPECIFICATION Spec'
    echo 'SYMMETRY ReaderSymmetry'
    for inv in "$@"; do echo "INVARIANT $inv"; done
  } > "$WORK/$variant.cfg"
  (cd "$WORK" && java -XX:+UseParallelGC -cp "$JAR" tlc2.TLC -workers auto \
     -metadir "$WORK/states-$variant" -config "$variant.cfg" PublicCache.tla) \
     > "$WORK/$variant.log" 2>&1
}

ALL="ReaderFresh CacheFresh NoInFlightLeak NoDirtyRead"

if [ "${1:-}" != "--mutants" ]; then
  if run_tlc none $ALL; then
    grep -E "states generated|distinct states found" "$WORK/none.log" | tail -2
    echo "PASS: $ALL hold for every interleaving of 3 readers and 2 writers"
    exit 0
  fi
  sed -n '/Error:/,$p' "$WORK/none.log" | head -120
  echo "FAIL: see the counterexample above (read it top-down as code steps; .claude/skills/public-cache-freshness/SKILL.md explains)"
  exit 1
fi

# Each mutant must be caught by the invariant named next to it.
status=0
for pair in crossgen:ReaderFresh clearBeforeCommit:CacheFresh \
            noGenCheckStoreCurrent:CacheFresh noFinallyDelete:NoInFlightLeak \
            cacheReadInTx:NoDirtyRead; do
  variant="${pair%%:*}"; inv="${pair##*:}"
  if run_tlc "$variant" "$inv"; then
    echo "MUTANT SURVIVED: $variant (expected $inv to fail)"; status=1
  elif grep -q "Invariant $inv is violated" "$WORK/$variant.log"; then
    echo "caught: $variant -> $inv violated"
  else
    echo "ERROR: $variant failed for another reason:"; tail -20 "$WORK/$variant.log"; status=1
  fi
done
exit $status
