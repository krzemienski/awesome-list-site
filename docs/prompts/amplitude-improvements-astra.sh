#!/bin/sh
# Existing Astra entry point; the shared launcher also accepts opus.
set -eu
exec "$(dirname "$0")/../../scripts/run-amplitude-improvements.py" "$@"
