#!/bin/bash

# Mechanical work on tasks, specs and later items in the shared state folder.
# TASK.md and SPEC.md frontmatter is the source; the indexes are derived from it.
# Bash 3.2 and POSIX awk/find/sort are sufficient.
set -u
LC_ALL=C; export LC_ALL

PROGRAM=${0##*/}
SEP=$(printf '\034')
ROOT=
TODAY=
COMMAND=
TARGET=

usage() {
  cat <<'EOF'
Usage: state.sh <command> [options]
  show                 Print active tasks and specs, due later items and problems
  index                Rebuild tasks/index.md and specs/INDEX.md, then print the same
  archive <workspace>  Move a finished task or spec to done/, repair references
                       to its old path, then rebuild the indexes
  --root DIR           Project root (default: inferred from script path)
  --today YYYY-MM-DD   Date used for staleness and due items

Stale after: in-progress or running 7 days, awaiting review 3, planning or drafting 14.
Exit: 0 done; 1 refused, nothing was changed; 2 usage or runtime failure, and
an archive that stopped halfway can be run again.
EOF
}
die() { printf '%s: %s\n' "$PROGRAM" "$1" >&2; exit 2; }
refuse() { printf 'REFUSED: %s\n' "$1" >&2; exit 1; }

while [ "$#" -gt 0 ]; do
  case "$1" in
    --root) [ "$#" -ge 2 ] || die "--root requires an argument"; ROOT=$2; shift 2 ;;
    --today) [ "$#" -ge 2 ] || die "--today requires an argument"; TODAY=$2; shift 2 ;;
    --help|-h) usage; exit 0 ;;
    -*) die "unknown option: $1" ;;
    *)
      if [ -z "$COMMAND" ]; then COMMAND=$1
      elif [ "$COMMAND" = archive ] && [ -z "$TARGET" ]; then TARGET=$1
      else die "unexpected argument: $1"; fi
      shift ;;
  esac
done
case "$COMMAND" in
  show|index) ;;
  archive) [ -n "$TARGET" ] || die "archive requires a workspace id" ;;
  '') usage >&2; exit 2 ;;
  *) die "unknown command: $COMMAND" ;;
esac

if [ -z "$ROOT" ]; then
  ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." 2>/dev/null && pwd -P) || die "cannot infer the project root"
else
  ROOT=$(CDPATH='' cd -- "$ROOT" 2>/dev/null && pwd -P) || die "cannot open the project root"
fi
[ -n "$TODAY" ] || TODAY=$(date +%Y-%m-%d)
[[ $TODAY =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || die "--today requires YYYY-MM-DD"

STATE=$ROOT/.claudart
for path in "$STATE" "$STATE/tasks" "$STATE/tasks/done" "$STATE/specs" "$STATE/specs/done" \
  "$STATE/tasks/index.md" "$STATE/specs/INDEX.md" "$STATE/knowledge"; do
  [ ! -L "$path" ] || die "symlinked state is not supported: ${path#"$ROOT/"}"
done
[ -d "$STATE" ] || die "no .claudart/ in $ROOT"

TMP=$(mktemp -d "${TMPDIR:-/tmp}/claudart-state.XXXXXX") || die "cannot create a temporary directory"
trap 'rm -rf -- "$TMP"' EXIT
trap 'exit 2' HUP INT TERM

TASK_ID='^[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{3}-[a-z0-9]+(-[a-z0-9]+)*$'
SPEC_ID='^[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]+(-[a-z0-9]+)*$'

# Prints status, reviewer, slug and updated from a file's frontmatter.
frontmatter() {
  awk -v sep="$SEP" '
    NR==1 { if($0 !~ /^---[ \t\r]*$/) exit; next }
    /^---[ \t\r]*$/ { exit }
    /^(status|reviewer|slug|updated):/ {
      key=$0; sub(/:.*/, "", key)
      value=$0; sub(/^[^:]*:[ \t]*/, "", value); sub(/[ \t]+#.*$/, "", value)
      gsub(/^["\047]|["\047]?[ \t\r]*$/, "", value)
      if(key=="updated" && value ~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/) value=substr(value, 1, 10)
      found[key]=value
    }
    END { print found["status"] sep found["reviewer"] sep found["slug"] sep found["updated"] }
  ' "$1"
}

# The date of the last LEDGER entry, which shows a mission's activity.
ledger_date() {
  [ -f "$1" ] && [ ! -L "$1" ] || return 0
  awk '/^### [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/ { last=substr($2, 1, 10) } END { if(last) print last }' "$1"
}

# Problems in the archive are collected apart, so they never crowd out open work.
problem() { printf '%s\n' "$2" >>"$TMP/problems-$1"; }

# An open workspace that cannot be read holds its index back. An archived spec
# is still listed by its folder; the task index lists only recent archives.
unreadable() {
  if [ "$2" = active ]; then printf '%s\n' "${3#"$STATE/"}" >>"$TMP/unreadable-$1"
  elif [ "$1" = specs ] && [ -f "$3/SPEC.md" ]; then
    printf '%s\n' "done$SEP${3##*/}${SEP}status unknown$SEP${3##*/}$SEP"
  fi
}

# Writes `place|id|status|slug|updated` for each workspace of one kind.
collect() {
  local kind=$1 file=$2 pattern=$3 parent dir id place meta status reviewer slug updated activity terminal
  for parent in "$STATE/$kind" "$STATE/$kind/done"; do
    place=active; [ "$parent" = "$STATE/$kind" ] || place="done"
    for dir in "$parent"/*; do
      id=${dir##*/}
      [ -d "$dir" ] && [ ! -L "$dir" ] && [ "$dir" != "$STATE/$kind/done" ] || continue
      if ! [[ $id =~ $pattern ]]; then
        problem "$place" "${dir#"$STATE/"}: folder name does not follow the format"
        [ ! -f "$dir/$file" ] || unreadable "$kind" "$place" "$dir"
        continue
      fi
      if [ ! -f "$dir/$file" ] || [ -L "$dir/$file" ]; then
        problem "$place" "${dir#"$STATE/"}: $file is missing"; unreadable "$kind" "$place" "$dir"; continue
      fi
      meta=$(frontmatter "$dir/$file") || die "cannot read ${dir#"$ROOT/"}/$file"
      IFS=$SEP read -r status reviewer slug updated <<<"$meta"
      case "$kind:$status" in
        tasks:planning|tasks:in-progress|tasks:awaiting-review|tasks:blocked) terminal=0 ;;
        specs:drafting|specs:poc-review|specs:ready|specs:running|specs:blocked|specs:awaiting-final-review) terminal=0 ;;
        *:done|*:cancelled) terminal=1 ;;
        *) problem "$place" "${dir#"$STATE/"}: status is missing or invalid"; unreadable "$kind" "$place" "$dir"; continue ;;
      esac
      if [ "$kind" = tasks ] && [ "$place" = active ]; then
        case "$reviewer" in user|agent) ;; *) problem active "$kind/$id: reviewer is missing or invalid" ;; esac
        [ "$status:$reviewer" != awaiting-review:agent ] || problem active "$kind/$id: awaiting-review needs reviewer: user"
      fi
      case "$id" in *"-$slug") ;; *) problem "$place" "${dir#"$STATE/"}: slug does not match the folder" ;; esac
      [ "$place:$terminal" != active:1 ] || problem active "$kind/$id: $status but not archived"
      [ "$place:$terminal" != done:0 ] || problem "done" "$kind/done/$id: archived with status $status"
      if [ "$kind" = specs ] && [ "$place" = active ]; then
        activity=$(ledger_date "$dir/LEDGER.md")
        [[ "$activity" > "$updated" ]] && updated=$activity
      fi
      [[ $updated =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || problem "$place" "${dir#"$STATE/"}: updated is missing or invalid"
      printf '%s\n' "$place$SEP$id$SEP$status$SEP${slug:-$id}$SEP${updated:-unknown}"
    done
  done
}

survey() {
  : >"$TMP/problems-active"
  : >"$TMP/problems-done"
  rm -f "$TMP/unreadable-tasks" "$TMP/unreadable-specs"
  collect tasks TASK.md "$TASK_ID" >"$TMP/tasks" || exit 2
  collect specs SPEC.md "$SPEC_ID" >"$TMP/specs" || exit 2
  if [ -f "$STATE/LATER.md" ] && [ ! -L "$STATE/LATER.md" ]; then
    awk '/^[-*] / && !/^- [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9] \|/ {
      print "LATER.md:" NR ": not in the form - YYYY-MM-DD | what | link"
    }' "$STATE/LATER.md" >>"$TMP/problems-active" || die "cannot read LATER.md"
  fi
}

ORDINAL='
  function ordinal(s, y,m,d,era,yoe,mp,doy) {
    if(s !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) return -1
    y=substr(s,1,4)+0; m=substr(s,6,2)+0; d=substr(s,9,2)+0
    if(m<=2) y--
    era=int(y/400); yoe=y-era*400; mp=m+(m>2?-3:9); doy=int((153*mp+2)/5)+d-1
    return era*146097+yoe*365+int(yoe/4)-int(yoe/100)+doy
  }'

print_active() {
  awk -F "$SEP" -v kind="$1" -v file="$2" -v today="$TODAY" "$ORDINAL"'
    BEGIN {
      limit["in-progress"]=limit["running"]=7
      limit["awaiting-review"]=limit["poc-review"]=limit["awaiting-final-review"]=3
      limit["planning"]=limit["drafting"]=14
      now=ordinal(today)
    }
    $1=="active" && $3!="done" && $3!="cancelled" {
      line="- " $4 " (" $3 ", updated " $5 ")"
      if($3 ~ /review$/) line=line " — waiting for the user"
      then_=ordinal($5)
      if(($3 in limit) && then_>=0 && now-then_>limit[$3]) line=line " — STALE " now-then_ " days"
      print line " — .claudart/" kind "/" $2 "/" file; found=1
    }
    END { if(!found) print "- none" }
  ' "$TMP/$1"
}

show() {
  printf 'Active tasks\n'; print_active tasks TASK.md
  printf 'Active specs\n'; print_active specs SPEC.md
  if [ -f "$STATE/LATER.md" ] && [ ! -L "$STATE/LATER.md" ]; then
    awk -v today="$TODAY" '
      /^- [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9] \|/ && substr($2,1,10)<=today {
        if(!found++) print "Due from .claudart/LATER.md"
        print
      }' "$STATE/LATER.md"
  fi
  if [ -s "$TMP/problems-active" ] || [ -s "$TMP/problems-done" ]; then
    printf 'Problems\n'
    sed 's/^/- /' "$TMP/problems-active"
    awk 'NR<=3 { print "- " $0 } END { if(NR>3) print "- and " NR-3 " more in the archive" }' "$TMP/problems-done"
  fi
}

# Replaces an index only when its content changed, and never while a workspace
# it should list cannot be read: that entry would disappear from it.
publish() {
  [ -d "$STATE/$1" ] || return 0
  if [ -f "$TMP/unreadable-$1" ]; then
    printf 'Kept %s/%s as it is: %s could not be read\n' "$1" "$3" "$(head -n 1 "$TMP/unreadable-$1")"
  elif [ ! -f "$STATE/$1/$3" ] || ! cmp -s "$2" "$STATE/$1/$3"; then
    cat "$2" >"$STATE/$1/$3" || die "cannot write $1/$3"
  fi
}

write_indexes() {
  {
    printf '%s\n\n## Active\n\n' '<!-- .claudart/tasks/index.md — generated by state.sh from each TASK.md. Do not edit. -->'
    awk -F "$SEP" '
      $1=="active" && $3!="done" && $3!="cancelled" {
        print "- [" $4 "](" $2 "/TASK.md) — " $3 " — updated " $5 ($3=="awaiting-review" ? " ⏳ awaiting your confirmation" : ""); n++
      }
      END { if(!n) print "- _(none)_" }' "$TMP/tasks"
    printf '\n## Recently Done (last 14 days)\n\n'
    sort -t "$SEP" -k5,5r -k2,2r "$TMP/tasks" | awk -F "$SEP" -v today="$TODAY" "$ORDINAL"'
      BEGIN { now=ordinal(today) }
      $1=="done" && ordinal($5)>=0 && now-ordinal($5)<=14 && n<40 {
        print "- [" $4 "](done/" $2 "/TASK.md) — " $3 " " $5; n++
      }
      END { if(!n) print "- _(none)_" }'
  } >"$TMP/tasks-index" || die "cannot build the task index"
  {
    printf '%s\n\n## Active\n\n' '<!-- .claudart/specs/INDEX.md — generated by state.sh from each SPEC.md. Do not edit. -->'
    awk -F "$SEP" '
      $1=="active" && $3!="done" && $3!="cancelled" {
        print "- [" $4 "](" $2 "/SPEC.md) — " $3 " — updated " $5 ($3 ~ /review$/ ? " ⏳ awaiting your review" : ""); n++
      }
      END { if(!n) print "- _(none)_" }' "$TMP/specs"
    printf '\n## Done\n\n'
    sort -t "$SEP" -k2,2r "$TMP/specs" | awk -F "$SEP" '
      $1=="done" { print "- [" $4 "](done/" $2 "/SPEC.md) — " $3 ($5=="" ? "" : " " $5); n++ }
      END { if(!n) print "- _(none)_" }'
  } >"$TMP/specs-index" || die "cannot build the spec index"
  publish tasks "$TMP/tasks-index" index.md
  publish specs "$TMP/specs-index" INDEX.md
}

# Open boxes in a done task's steps and criteria. A struck line is resolved.
open_boxes() {
  awk '
    /^```/ { fence=!fence }
    fence { next }
    /^## / { inside=($0 ~ /^## (Concrete Steps|Validation & Acceptance)/) }
    inside && /^[ \t]*- \[ \]/ && !/~~/ { n++ }
    END { print n+0 }' "$1"
}
outcomes_filled() {
  awk '
    /^## / { inside=($0 ~ /^## Outcomes/); next }
    inside { line=$0; gsub(/<[^>]*>/, "", line); if(line ~ /[^ \t\r]/) found=1 }
    END { exit !found }' "$1"
}

# Rewrites the archived workspace's old path. In another task or spec, a link
# into it becomes its id, because that link would break again later.
repair() {
  grep -qF -- "$2" "$4"
  case $? in
    0) ;;
    1) return 0 ;;
    *) die "cannot read ${4#"$ROOT/"}" ;;
  esac
  if ! tr -d '\000' <"$4" | cmp -s - "$4"; then
    printf 'Not repaired %s: it contains a NUL byte\n' "${4#"$ROOT/"}"
    return 0
  fi
  awk -v kind="$1" -v id="$2" -v links="$3" '
    function edge(s) { return s=="" || s !~ /^[a-z0-9-]/ }
    {
      line=$0
      if(links) {
        out=""
        while(match(line, /!?\[[^]]*\]\([^)]*\)/)) {
          link=substr(line, RSTART, RLENGTH)
          target=link; sub(/^!?\[[^]]*\]\(/, "", target); sub(/\)$/, "", target)
          at=index("/" target "/", "/" id "/")
          if(at && target !~ /^[a-z]+:/) {
            text=link; sub(/^!?\[/, "", text); sub(/\]\(.*$/, "", text)
            link=(index(text, id) ? text : text " (" id ")")
          }
          out=out substr(line, 1, RSTART-1) link
          line=substr(line, RSTART+RLENGTH)
        }
        line=out line
      }
      old=kind "/" id; out=""
      while((at=index(line, old))>0) {
        rest=substr(line, at+length(old))
        out=out substr(line, 1, at-1)
        word=out; sub(/.*[ \t(<"`]/, "", word)
        out=out (edge(rest) && word !~ /:\/\// ? kind "/done/" id : old)
        line=rest
      }
      print out line
    }' "$4" >"$TMP/repaired" || die "cannot read ${4#"$ROOT/"}"
  if ! cmp -s "$TMP/repaired" "$4"; then
    # Some awks do not report a failed write, so compare the length as well, and
    # replace the file only when its new content is complete.
    [ "$(wc -l <"$TMP/repaired")" -ge "$(wc -l <"$4")" ] || die "cannot repair ${4#"$ROOT/"}"
    if ! { cp -p -- "$4" "$4.repair" && cat "$TMP/repaired" >"$4.repair" && mv -f -- "$4.repair" "$4"; }; then
      rm -f -- "$4.repair"
      die "cannot write ${4#"$ROOT/"}"
    fi
    printf 'Repaired %s\n' "${4#"$ROOT/"}"
  fi
}

archive() {
  local id=$1 kind file source destination meta status reviewer slug updated count
  if [[ $id =~ $TASK_ID ]] && [ -d "$STATE/tasks/$id" ]; then kind=tasks; file=TASK.md
  elif [[ $id =~ $SPEC_ID ]] && [ -d "$STATE/specs/$id" ]; then kind=specs; file=SPEC.md
  else refuse "no active workspace with a valid name: $id"; fi
  source=$STATE/$kind/$id
  destination=$STATE/$kind/done/$id
  [ ! -L "$source" ] && [ -f "$source/$file" ] && [ ! -L "$source/$file" ] || refuse "$kind/$id has no regular $file"
  meta=$(frontmatter "$source/$file") || die "cannot read $kind/$id/$file"
  IFS=$SEP read -r status reviewer slug updated <<<"$meta"
  case "$status" in done|cancelled) ;; *) refuse "$kind/$id is ${status:-without a status}, not done or cancelled" ;; esac
  if [ "$kind" = tasks ]; then
    case "$reviewer" in user|agent) ;; *) refuse "$kind/$id does not say who reviews it" ;; esac
    outcomes_filled "$source/$file" || refuse "$kind/$id has an empty Outcomes section"
    count=$(open_boxes "$source/$file")
    [ "$status" = cancelled ] || [ "$count" -eq 0 ] || refuse "$kind/$id is done but has $count open boxes"
  fi
  [ ! -e "$destination" ] && [ ! -L "$destination" ] || refuse "$kind/done/$id already exists"
  mkdir -p "$STATE/$kind/done" || die "cannot create $kind/done"

  # The move comes last: until then the same command can simply run again.
  for path in "$STATE/CONTEXT.md" "$STATE/LATER.md"; do
    [ -f "$path" ] && [ ! -L "$path" ] && repair "$kind" "$id" 0 "$path"
  done
  if [ -d "$STATE/knowledge" ]; then
    find "$STATE/knowledge" -type f -name '*.md' -print >"$TMP/files" || die "cannot list knowledge"
    while IFS= read -r path; do repair "$kind" "$id" 0 "$path"; done <"$TMP/files"
  fi
  : >"$TMP/files"
  for path in "$STATE"/tasks/*/TASK.md "$STATE"/specs/*/*.md; do
    case "$path" in */LEDGER.md|"$source"/*) continue ;; esac
    [ -f "$path" ] && [ ! -L "$path" ] && [ ! -L "$(dirname "$path")" ] && printf '%s\n' "$path" >>"$TMP/files"
  done
  while IFS= read -r path; do repair "$kind" "$id" 1 "$path"; done <"$TMP/files"
  mv -- "$source" "$destination" || die "cannot move $kind/$id"
  printf 'Archived %s/done/%s\n' "$kind" "$id"
}

[ "$COMMAND" != archive ] || archive "$TARGET"
survey
[ "$COMMAND" = show ] || write_indexes
show
