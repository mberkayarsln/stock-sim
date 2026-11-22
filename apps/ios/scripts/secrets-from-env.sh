#!/bin/sh
set -e
here="$(cd "$(dirname "$0")" && pwd)"
env_file="${1:-$here/../../mobile/.env}"
out="$here/../Config/Secrets.xcconfig"
value() { grep -E "^$1=" "$env_file" | head -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//" -e 's#//#/$()/#g'; }
{
  echo "API_URL = $(value EXPO_PUBLIC_API_URL)"
  echo "WS_URL = $(value EXPO_PUBLIC_WS_URL)"
  echo "SUPABASE_URL = $(value EXPO_PUBLIC_SUPABASE_URL)"
  echo "SUPABASE_ANON_KEY = $(value EXPO_PUBLIC_SUPABASE_ANON_KEY)"
  echo "REVENUECAT_IOS_KEY = $(value EXPO_PUBLIC_REVENUECAT_IOS_KEY)"
} > "$out"
echo "wrote $out"
