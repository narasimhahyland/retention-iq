#!/bin/bash
# RetentionIQ UI Audit Script
# Scans all frontend components for common issues:
#   - Dead buttons (no click handler)
#   - Hardcoded magic-number fallbacks in templates
#   - Empty/placeholder methods
#   - Static fake data arrays
#   - Missing API integration
#   - Data consistency between endpoints
#
# Usage: bash scripts/audit-ui.sh

RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m'
BOLD='\033[1m'

COMPONENTS_DIR="frontend/src/app"
ISSUE_COUNT_FILE=$(mktemp)
WARN_COUNT_FILE=$(mktemp)
echo "0" > "$ISSUE_COUNT_FILE"
echo "0" > "$WARN_COUNT_FILE"
trap "rm -f $ISSUE_COUNT_FILE $WARN_COUNT_FILE" EXIT

header() { echo -e "\n${BOLD}${CYAN}═══ $1 ═══${NC}"; }
issue() {
  echo -e "  ${RED}✗${NC} $1"
  echo $(( $(cat "$ISSUE_COUNT_FILE") + 1 )) > "$ISSUE_COUNT_FILE"
}
warn() {
  echo -e "  ${YELLOW}⚠${NC} $1"
  echo $(( $(cat "$WARN_COUNT_FILE") + 1 )) > "$WARN_COUNT_FILE"
}
ok() { echo -e "  ${GREEN}✓${NC} $1"; }

echo -e "${BOLD}RetentionIQ UI Audit${NC}"
echo "Scanning $COMPONENTS_DIR for issues..."

# ──────────────────────────────────────────────
header "1. Dead Buttons (no click handler)"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  issue "$SHORTFILE:$LINENUM — button without (click)"
  FOUND=1
done < <(grep -rn '<button[^>]*>' "$COMPONENTS_DIR" --include='*.ts' | grep -v '(click)' | grep -v 'type="checkbox"' | grep -v 'type="submit"' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "All buttons have click handlers"
fi

# ──────────────────────────────────────────────
header "2. Hardcoded Magic-Number Fallbacks (?? N where N > 0)"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  issue "$SHORTFILE:$LINENUM — magic number fallback (suggests missing real data)"
  FOUND=1
done < <(grep -rn '??\s*[1-9][0-9]*' "$COMPONENTS_DIR" --include='*.ts' | grep -v 'node_modules' | grep -v '\.spec\.' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "No magic-number fallbacks found"
fi

# ──────────────────────────────────────────────
header "3. Empty / Placeholder Methods"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  warn "$SHORTFILE:$LINENUM — empty method body"
  FOUND=1
done < <(grep -rn ')\s*:\s*void\s*{\s*}' "$COMPONENTS_DIR" --include='*.ts' | grep -v 'constructor' | grep -v 'interface' || true)

while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  warn "$SHORTFILE:$LINENUM — placeholder/TODO comment"
  FOUND=1
done < <(grep -rni '//.*\(placeholder\|todo\|fixme\|stub\|not implemented\)' "$COMPONENTS_DIR" --include='*.ts' || true)

if [ "$FOUND" -eq 0 ]; then
  ok "No empty or placeholder methods found"
fi

# ──────────────────────────────────────────────
header "4. Components Without API Service Injection"
# ──────────────────────────────────────────────
while IFS= read -r FILE; do
  [ -z "$FILE" ] && continue
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  if ! grep -q 'ApiService' "$FILE"; then
    warn "$SHORTFILE — feature component with no ApiService (likely uses static data)"
  fi
done < <(grep -rl 'export class.*Component' "$COMPONENTS_DIR/features/" --include='*.ts' 2>/dev/null || true)

# ──────────────────────────────────────────────
header "5. Hardcoded Static Data Arrays in Feature Components"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  warn "$SHORTFILE:$LINENUM — static data array (should this come from API?)"
  FOUND=1
done < <(grep -rn ':\s*\w*\[\]\s*=\s*\[' "$COMPONENTS_DIR/features/" --include='*.ts' | grep -v '=\s*\[\];' | grep -v 'filters' | grep -v 'dateOptions' | grep -v 'suggestedPrompts' | grep -v 'navItems' | grep -v 'tabs' | grep -v 'deptColors' | grep -v 'riskLevels' | grep -v 'totalPages' | grep -v 'columns' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "No suspicious static data arrays"
fi

# ──────────────────────────────────────────────
header "6. Hardcoded Text in Templates (suspicious static strings)"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  warn "$SHORTFILE:$LINENUM — hardcoded metric in template"
  FOUND=1
done < <(grep -rn '[0-9]\+\.[0-9]k\|[0-9]\+ added\|[0-9]\+\.[0-9]%\s*from' "$COMPONENTS_DIR/features/" --include='*.ts' | grep -v '\.subscribe\|\.pipe\|import\|console\|\/\/' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "No hardcoded metrics in templates"
fi

# ──────────────────────────────────────────────
header "7. API Endpoint Health Check"
# ──────────────────────────────────────────────
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
  ENDPOINTS=(
    "/api/health"
    "/api/records?page=1&limit=1"
    "/api/policies"
    "/api/compliance/dashboard"
    "/api/compliance/exceptions"
    "/api/ai/insights"
  )
  for EP in "${ENDPOINTS[@]}"; do
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000$EP" 2>/dev/null || echo "000")
    if [ "$STATUS" = "200" ]; then
      ok "$EP → $STATUS"
    else
      issue "$EP → $STATUS (expected 200)"
    fi
  done
else
  warn "Backend not running on port 3000 — skipping endpoint checks"
fi

# ──────────────────────────────────────────────
header "8. Data Consistency Checks"
# ──────────────────────────────────────────────
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
  DASHBOARD=$(curl -s http://localhost:3000/api/compliance/dashboard 2>/dev/null)
  if [ -n "$DASHBOARD" ]; then
    TOTAL=$(echo "$DASHBOARD" | python3 -c "import sys,json; print(json.load(sys.stdin)['stats']['totalRecords'])" 2>/dev/null || echo "?")
    RISK_SUM=$(echo "$DASHBOARD" | python3 -c "import sys,json; d=json.load(sys.stdin); print(sum(r['count'] for r in d['riskDistribution']))" 2>/dev/null || echo "?")
    if [ "$TOTAL" = "$RISK_SUM" ]; then
      ok "Dashboard: totalRecords ($TOTAL) == sum of riskDistribution ($RISK_SUM)"
    else
      issue "Dashboard: totalRecords ($TOTAL) != sum of riskDistribution ($RISK_SUM)"
    fi

    HIGH_RISK_KPI=$(echo "$DASHBOARD" | python3 -c "import sys,json; print(json.load(sys.stdin)['stats']['highRiskCount'])" 2>/dev/null || echo "?")
    HIGH_RISK_ACTION=$(echo "$DASHBOARD" | python3 -c "import sys,json; print(json.load(sys.stdin)['actionCounts']['highRisk'])" 2>/dev/null || echo "?")
    if [ "$HIGH_RISK_KPI" = "$HIGH_RISK_ACTION" ]; then
      ok "Dashboard: highRiskCount KPI ($HIGH_RISK_KPI) == actionCounts.highRisk ($HIGH_RISK_ACTION)"
    else
      issue "Dashboard: highRiskCount KPI ($HIGH_RISK_KPI) != actionCounts.highRisk ($HIGH_RISK_ACTION)"
    fi
  fi

  POLICIES_JSON=$(curl -s http://localhost:3000/api/policies 2>/dev/null)
  if [ -n "$POLICIES_JSON" ]; then
    POLICY_COUNT=$(echo "$POLICIES_JSON" | python3 -c "import sys,json; print(len(json.load(sys.stdin)))" 2>/dev/null || echo "0")
    ok "Policies endpoint returned $POLICY_COUNT policies"

    FIRST_ID=$(echo "$POLICIES_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0]['id'] if d else '')" 2>/dev/null || echo "")
    if [ -n "$FIRST_ID" ]; then
      LIST_RC=$(echo "$POLICIES_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0].get('recordCount','-'))" 2>/dev/null)
      LIST_MC=$(echo "$POLICIES_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d[0].get('mismatchCount','-'))" 2>/dev/null)
      DETAIL=$(curl -s "http://localhost:3000/api/policies/$FIRST_ID" 2>/dev/null)
      DET_RC=$(echo "$DETAIL" | python3 -c "import sys,json; print(json.load(sys.stdin).get('recordCount','-'))" 2>/dev/null)
      DET_MC=$(echo "$DETAIL" | python3 -c "import sys,json; print(json.load(sys.stdin).get('mismatchCount','-'))" 2>/dev/null)
      if [ "$LIST_RC" = "$DET_RC" ]; then
        ok "Policy recordCount: list ($LIST_RC) == detail ($DET_RC)"
      else
        issue "Policy recordCount: list ($LIST_RC) != detail ($DET_RC)"
      fi
      if [ "$LIST_MC" = "$DET_MC" ]; then
        ok "Policy mismatchCount: list ($LIST_MC) == detail ($DET_MC)"
      else
        issue "Policy mismatchCount: list ($LIST_MC) != detail ($DET_MC)"
      fi
    fi
  fi
else
  warn "Backend not running — skipping data consistency checks"
fi

# ──────────────────────────────────────────────
header "9. Dead Anchor Tags (<a> without href/routerLink/(click))"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  issue "$SHORTFILE:$LINENUM — <a> tag without href, routerLink, or (click)"
  FOUND=1
done < <(grep -rn '<a[ >]' "$COMPONENTS_DIR/features/" --include='*.ts' | grep -v 'href' | grep -v 'routerLink' | grep -v '(click)' | grep -v '<!--' | grep -v '^\s*//' | grep -v 'class=".*a ' | grep -v '<app-' | grep -v '<aside' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "All anchor tags have href, routerLink, or (click)"
fi

# ──────────────────────────────────────────────
header "10. Interactive-looking Table Rows Without Click Handlers"
# ──────────────────────────────────────────────
FOUND=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  FILE=$(echo "$line" | cut -d: -f1)
  LINENUM=$(echo "$line" | cut -d: -f2)
  SHORTFILE=$(echo "$FILE" | sed "s|$COMPONENTS_DIR/||")
  warn "$SHORTFILE:$LINENUM — <tr> with hover styling but no (click) handler"
  FOUND=1
done < <(grep -rn '<tr' "$COMPONENTS_DIR/features/" --include='*.ts' | grep -v '(click)' | grep -v '<tr>' | grep -v 'thead' | grep -v '<track' || true)
if [ "$FOUND" -eq 0 ]; then
  ok "All interactive table rows have click handlers"
fi

# ──────────────────────────────────────────────
header "11. Routes Completeness (all feature components routed)"
# ──────────────────────────────────────────────
ROUTES_FILE="$COMPONENTS_DIR/app.routes.ts"
if [ -f "$ROUTES_FILE" ]; then
  for COMP_FILE in $(grep -rl 'export class.*Component' "$COMPONENTS_DIR/features/" --include='*.ts' 2>/dev/null || true); do
    COMP_NAME=$(grep 'export class' "$COMP_FILE" | head -1 | sed 's/.*class \([^ ]*\).*/\1/')
    if ! grep -q "$COMP_NAME" "$ROUTES_FILE"; then
      warn "$(echo "$COMP_FILE" | sed "s|$COMPONENTS_DIR/||") — $COMP_NAME not referenced in app.routes.ts"
    fi
  done
fi

# ──────────────────────────────────────────────
header "12. Date Filter Integration Check"
# ──────────────────────────────────────────────
if curl -s http://localhost:3000/api/health > /dev/null 2>&1; then
  ALL=$(curl -s "http://localhost:3000/api/compliance/dashboard?dateRange=All+Time" | python3 -c "import sys,json; print(json.load(sys.stdin)['stats']['totalRecords'])" 2>/dev/null || echo "?")
  YEAR=$(curl -s "http://localhost:3000/api/compliance/dashboard?dateRange=This+Year" | python3 -c "import sys,json; print(json.load(sys.stdin)['stats']['totalRecords'])" 2>/dev/null || echo "?")
  if [ "$ALL" != "?" ] && [ "$YEAR" != "?" ] && [ "$ALL" != "$YEAR" ]; then
    ok "Date filter changes data: All Time ($ALL) != This Year ($YEAR)"
  elif [ "$ALL" = "$YEAR" ]; then
    warn "Date filter may not work: All Time ($ALL) == This Year ($YEAR)"
  fi
fi

# ──────────────────────────────────────────────
ISSUES=$(cat "$ISSUE_COUNT_FILE")
WARNINGS=$(cat "$WARN_COUNT_FILE")
echo ""
echo -e "${BOLD}══════════════════════════════════════${NC}"
echo -e "${BOLD}Audit Complete${NC}"
echo -e "  ${RED}Issues:${NC}   $ISSUES"
echo -e "  ${YELLOW}Warnings:${NC} $WARNINGS"
if [ "$ISSUES" -eq 0 ] && [ "$WARNINGS" -eq 0 ]; then
  echo -e "  ${GREEN}All checks passed!${NC}"
fi
echo -e "${BOLD}══════════════════════════════════════${NC}"
