#!/usr/bin/env bash
# Runs a command up to N times, waiting a little longer after each failure (G15).
# Used for CI steps that depend on flaky outside servers, such as apt mirrors.
#
#   bash scripts/retry.sh <attempts> <seconds> [--timeout <limit>] [--before-retry <cmd>] <command> [args...]
#
# Waits <seconds> after the first failure, twice that after the second, and so on.
# With --timeout, an attempt still running after <limit> seconds is stopped and counts as a
# failure (exit 124), so a stalled download is retried instead of hanging the job (G17).
# With --before-retry, <cmd> runs (through bash) before each retry, to clear up what a failed or
# stopped attempt left behind (G18).
# Exits with the command's own status once the last attempt fails.
set -u
attempts=$1
wait=$2
shift 2
limit=
before=
while [[ ${1-} == --timeout || ${1-} == --before-retry ]]; do
  if [[ $1 == --timeout ]]; then limit=$2; else before=$2; fi
  shift 2
done
for ((try = 1; ; try++)); do
  if [[ -n $limit ]]; then
    timeout --kill-after=10 "$limit" "$@" && exit 0
  else
    "$@" && exit 0
  fi
  status=$?
  if ((status == 124)); then
    echo "::warning::Attempt $try of $attempts ran past ${limit}s and was stopped: $*"
  fi
  if ((try >= attempts)); then
    echo "::error::Gave up after $attempts attempts (exit $status): $*"
    exit "$status"
  fi
  echo "::warning::Attempt $try of $attempts failed (exit $status); retrying in $((wait * try))s: $*"
  sleep $((wait * try))
  if [[ -n $before ]]; then
    bash -c "$before" || echo "::warning::--before-retry failed: $before"
  fi
done
