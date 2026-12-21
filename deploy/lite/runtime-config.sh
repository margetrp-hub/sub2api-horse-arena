#!/bin/sh
set -eu
case "$USAGE_SOURCE" in sub2api|newapi) ;; *) echo 'USAGE_SOURCE must be sub2api or newapi' >&2; exit 1;; esac
BRAND_EMBLEM="${BRAND_EMBLEM:-OH!}"
BRAND_TITLE="${BRAND_TITLE:-薅乐马算力地堡}"
BRAND_POINTS_LABEL="${BRAND_POINTS_LABEL:-积分}"
printf 'window.OH_HAOLEMA_RUNTIME={apiBase:"",rankingPath:"/api/ranking",pollMs:30000,source:"%s",brand:{emblem:"%s",title:"%s",pointsLabel:"%s"}};\n' \
  "$USAGE_SOURCE" "$BRAND_EMBLEM" "$BRAND_TITLE" "$BRAND_POINTS_LABEL" > /usr/share/nginx/html/runtime-config.js
