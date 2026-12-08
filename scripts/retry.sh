#!/usr/bin/env bash
# Runs a command up to N times, waiting a little longer after each failure (G15).
# Used for CI steps that depend on flaky outside servers, such as apt mirrors.
#
#   bash scripts/retry.sh <attempts> <seconds> <command> [args...]
#
# Waits <seconds> after the first failure, twice that after the second, and so on.
# Exits with the command's own status once the last attempt fails.
set -u
attempts=$1
wait=$2
shift 2
for ((try = 1; ; try++)); do
  "$@" && exit 0
  status=$?
  if ((try >= attempts)); then
    echo "::error::Gave up after $attempts attempts (exit $status): $*"
    exit "$status"
  fi
  echo "::warning::Attempt $try of $attempts failed (exit $status); retrying in $((wait * try))s: $*"
  sleep $((wait * try))
done
