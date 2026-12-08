#!/usr/bin/env bash
# Runs a command up to N times, waiting a little longer after each failure (G15).
# Used for CI steps that depend on flaky outside servers, such as apt mirrors.
#
#   bash scripts/retry.sh <attempts> <seconds> [--timeout <limit>] <command> [args...]
#
# Waits <seconds> after the first failure, twice that after the second, and so on.
# With --timeout, an attempt still running after <limit> seconds is stopped and counts as a
# failure (exit 124), so a stalled download is retried instead of hanging the job (G17).
# Exits with the command's own status once the last attempt fails.
set -u
attempts=$1
wait=$2
shift 2
limit=
if [[ ${1-} == --timeout ]]; then
  limit=$2
  shift 2
fi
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
done
