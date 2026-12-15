#!/usr/bin/env bash
# Clears a Playwright system install that retry.sh stopped, before the next attempt (G18).
#
#   bash scripts/apt-unstick.sh [apt-sources-dir]
#
# A stopped attempt can leave root's apt-get running (the stop signal does not reach it through
# sudo), stuck on a stalled mirror download and holding the dpkg lock, so every retry fails on
# the lock (merge batch #690). This kills the leftover apt processes, lets dpkg finish any
# half-done configuration, and points apt (sources and /etc/apt/apt-mirrors.txt) at another
# Ubuntu mirror so the retry does not hit the same slow host. SUDO can be overridden for tests.
set -u
SUDO=${SUDO:-sudo}
dir=${1:-/etc/apt}
$SUDO pkill -9 -x apt-get || true
# [s] keeps the pattern from matching this pkill's own command line.
$SUDO pkill -9 -f '/usr/lib/apt/method[s]/' || true
$SUDO dpkg --configure -a || true
files=$(find "$dir" \( -name '*.sources' -o -name 'sources.list' -o -name 'apt-mirrors.txt' \) 2>/dev/null | tr '\n' ' ')
[[ -n $files ]] || exit 0
# shellcheck disable=SC2086
if grep -qE '//[a-z0-9-]+\.ec2\.archive\.ubuntu\.com' $files; then
  # The AWS runner's regional mirror (slow on #691): use the Azure mirror.
  $SUDO sed -i -E 's#https?://[a-z0-9-]+\.ec2\.archive\.ubuntu\.com#http://azure.archive.ubuntu.com#g' $files
elif grep -qE '//azure\.archive\.ubuntu\.com' $files; then
  # The Azure mirror stalled: use the main Ubuntu archive.
  $SUDO sed -i -E 's#https?://azure\.archive\.ubuntu\.com#http://archive.ubuntu.com#g' $files
else
  # Already on the main archive: try the Azure mirror instead.
  $SUDO sed -i -E 's#https?://archive\.ubuntu\.com#http://azure.archive.ubuntu.com#g' $files
fi
exit 0
