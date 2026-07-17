#!/bin/sh
# Askpass helper for sudo — shows a native macOS password dialog.
# Used when Devstack runs scripts without a TTY (GUI app context).
/usr/bin/osascript \
  -e 'display dialog "Devstack needs administrator access to continue." & return & return & "Enter your Mac password:" default answer "" with hidden answer with title "Devstack Setup" buttons {"Cancel", "OK"} default button "OK" with icon caution' \
  -e 'text returned of result' 2>/dev/null
