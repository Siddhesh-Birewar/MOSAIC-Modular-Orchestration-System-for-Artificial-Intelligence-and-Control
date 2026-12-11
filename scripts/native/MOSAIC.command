#!/bin/zsh
# Owner double-click launch; fixed reviewed app only, no user/model command input.
set -eu
cd "${0:A:h:h:h}"
exec backend/.venv/bin/python scripts/acceptance/i11_native_owner_launch.py --desktop --voice --personal-data
