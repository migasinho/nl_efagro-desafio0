#!/bin/bash
# ============================================================================
# resolve-baseline.sh
# Marca a migration baseline (0_init) como já aplicada nos bancos existentes.
#
# Uso:
#   Modo single:  DIRECT_URL="postgresql://..." ./scripts/resolve-baseline.sh
#   Modo batch:   ./scripts/resolve-baseline.sh  (lê de scripts/database-urls.txt)
#
# O arquivo database-urls.txt deve conter uma DIRECT_URL por linha.
# Linhas vazias e comentários (#) são ignorados.
# NUNCA commit esse arquivo no git!
# ============================================================================

set -euo pipefail

MIGRATION_NAME="0_init"

resolve_single() {
  local url="$1"
  local label="${2:-single}"

  if DIRECT_URL="$url" npx prisma migrate resolve --applied "$MIGRATION_NAME" 2>&1; then
    echo "  [$label] OK"
    return 0
  else
    echo "  [$label] FALHOU"
    return 1
  fi
}

# Modo single: DIRECT_URL definida no ambiente
if [ -n "${DIRECT_URL:-}" ]; then
  echo "Resolvendo baseline em um unico banco..."
  resolve_single "$DIRECT_URL"
  echo "Concluido."
  exit 0
fi

# Modo batch: lê de database-urls.txt
URLS_FILE="scripts/database-urls.txt"

if [ ! -f "$URLS_FILE" ]; then
  echo "ERRO: Nenhuma DIRECT_URL definida e arquivo $URLS_FILE nao encontrado."
  echo ""
  echo "Crie o arquivo com uma URL por linha:"
  echo "  postgresql://postgres.xxx:senha@aws-0-region.pooler.supabase.com:5432/postgres"
  echo "  postgresql://postgres.yyy:senha@aws-0-region.pooler.supabase.com:5432/postgres"
  echo "  # comentarios sao ignorados"
  echo ""
  echo "Ou execute com DIRECT_URL no ambiente:"
  echo "  DIRECT_URL=\"postgresql://...\" ./scripts/resolve-baseline.sh"
  exit 1
fi

# Contar URLs validas (ignorando vazias e comentarios)
TOTAL=$(grep -cvE '^\s*$|^\s*#' "$URLS_FILE" || echo "0")
CURRENT=0
FAILED=0
SUCCEEDED=0

echo "============================================"
echo "  Resolve Baseline Migration: $MIGRATION_NAME"
echo "  Bancos encontrados: $TOTAL"
echo "============================================"
echo ""

while IFS= read -r url || [ -n "$url" ]; do
  # Ignorar linhas vazias e comentarios
  [[ -z "$url" ]] && continue
  [[ "$url" =~ ^[[:space:]]*# ]] && continue

  # Trim whitespace
  url=$(echo "$url" | xargs)

  CURRENT=$((CURRENT + 1))
  echo "[$CURRENT/$TOTAL] Resolvendo baseline..."

  if resolve_single "$url" "$CURRENT/$TOTAL"; then
    SUCCEEDED=$((SUCCEEDED + 1))
  else
    FAILED=$((FAILED + 1))
  fi

  echo ""
done < "$URLS_FILE"

echo "============================================"
echo "  Resultado Final"
echo "  Sucesso: $SUCCEEDED / $TOTAL"
echo "  Falhas:  $FAILED / $TOTAL"
echo "============================================"

if [ "$FAILED" -gt 0 ]; then
  echo ""
  echo "ATENCAO: $FAILED banco(s) falharam. Verifique as URLs e tente novamente."
  exit 1
fi
