#!/usr/bin/env bash
# Checks the runner's apt sources before a Playwright system install (G12, G20).
#
#   bash scripts/apt-sources.sh [apt-dir]     (default /etc/apt)
#
# 1. Drops sources that list only packages.microsoft.com, whose release file is no longer signed
#    on ubuntu-26.04 images (G12). A file that also lists Ubuntu is kept.
# 2. Prints the sources apt will use, so a failed install log shows them.
# 3. If no active Ubuntu source is left, adds the runner's Azure mirror for this release. Trains
#    #769 and #772 got runners whose apt-get update fetched nothing at all, so every package
#    Playwright asked for was "Unable to locate" in all three attempts (G20).
#
# SUDO and OS_RELEASE can be overridden (the tests run it on a temporary directory).
set -u
SUDO=${SUDO-sudo}
dir=${1:-/etc/apt}
os_release=${OS_RELEASE:-/etc/os-release}

active() { grep -vE '^[[:space:]]*(#|$)' "$1" 2>/dev/null; }

for f in "$dir"/sources.list.d/*; do
  [[ -f $f ]] || continue
  if grep -q 'packages\.microsoft\.com' "$f" && ! active "$f" | grep -qE 'ubuntu\.com|mirror\+file:'; then
    $SUDO rm -fv "$f"
  fi
done

lists=("$dir/sources.list" "$dir"/sources.list.d/*.list "$dir"/sources.list.d/*.sources)

has_ubuntu() {
  local f mirror
  for f in "${lists[@]}"; do
    [[ -f $f ]] || continue
    active "$f" | grep -qE '(archive|security|ports)\.ubuntu\.com' && return 0
    mirror=$(active "$f" | grep -oE 'mirror\+file:[^[:space:]]+' | head -1)
    if [[ -n $mirror ]]; then
      mirror=${mirror#mirror+file:}
      mirror=${mirror/#\/etc\/apt/$dir}
      active "$mirror" | grep -qE '^https?://' && return 0
    fi
  done
  return 1
}

echo "apt sources in $dir:"
found=0
for f in "${lists[@]}"; do
  [[ -f $f ]] || continue
  found=1
  active "$f" | grep -E '^(deb|URIs:|Suites:)' | sed "s#^#  ${f##*/}: #"
done
((found)) || echo "  (no source files)"

has_ubuntu && exit 0

codename=$( . "$os_release" 2>/dev/null; echo "${VERSION_CODENAME:-}")
if [[ -z $codename ]]; then
  echo "::error::No Ubuntu apt source, and no VERSION_CODENAME in $os_release to add one"
  exit 1
fi
echo "::warning::No Ubuntu apt source on this runner; adding the Azure mirror for $codename (G20)"
printf '%s\n' \
  'Types: deb' \
  'URIs: http://azure.archive.ubuntu.com/ubuntu/' \
  "Suites: $codename $codename-updates $codename-backports $codename-security" \
  'Components: main restricted universe multiverse' \
  'Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg' |
  $SUDO tee "$dir/sources.list.d/ci-ubuntu.sources" > /dev/null
