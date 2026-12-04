#!/usr/bin/env bash
# Instala el módulo Climate VaR en el backend de la VM (~/ace-app).
# Uso:  bash "5.2 deploy/cvar_instalar.sh" "<carpeta 5.0 Backend>"
set -euo pipefail
SRC="${1:?falta la carpeta 5.0 Backend}"
APPSRC="$SRC/5.1 app"; DEP="$SRC/5.2 deploy"; TST="$SRC/5.3 tests"
APP=~/ace-app
cd "$APP"

echo "== 1. Verifico que los archivos que voy a reemplazar son los esperados"
declare -A ESPERADO=( [app/main.py]=11ced83812001587f0ed19df69db9ace [app/config.py]=87df6715effbbad4bf26f42b1f7793b6 [app/security.py]=9605ce2d7d9187db88afd3e0c5fb715b )
for f in "${!ESPERADO[@]}"; do
  actual=$(md5sum "$f" | cut -d' ' -f1)
  nuevo=$(md5sum "$APPSRC/$(basename "$f")" | cut -d' ' -f1)
  if [ "$actual" = "$nuevo" ]; then echo "   ok $f (ya instalado)"; continue; fi
  if [ "$actual" != "${ESPERADO[$f]}" ]; then
    echo "   ALTO: $f no es la versión esperada (md5 $actual). No cambio nada."; exit 1
  fi
  echo "   ok $f"
done

echo "== 2. Copia de seguridad"
BK=~/ace-app-backup-$(date +%Y%m%d-%H%M%S)
cp -a "$APP/app" "$BK"
echo "   $BK"

echo "== 3. Copio los archivos nuevos"
cp "$APPSRC/main.py" "$APPSRC/config.py" "$APPSRC/security.py" app/
mkdir -p app/cvar deploy tests
cp "$APPSRC/cvar/__init__.py" "$APPSRC/cvar/climate_var.py" "$APPSRC/cvar/rcompat.py" "$APPSRC/cvar/service.py" "$APPSRC/cvar/api.py" app/cvar/
cp "$DEP/cvar_schema.sql" "$DEP/cvar_calentar_cache.py" deploy/
cp "$TST/cvar_probar_api.py" tests/

echo "== 4. Secreto para cifrar las IP (solo si no existe)"
if ! grep -q '^IP_HASH_SALT=' .env; then
  echo "IP_HASH_SALT=$(openssl rand -hex 32)" >> .env; echo "   agregado a .env"
else
  echo "   ya existía"
fi

echo "== 5. Tablas nuevas en la base de datos"
val() { { grep -E "^$1=" .env || true; } | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
DBU=$(val DB_USER); DBN=$(val DB_NAME); DBH=$(val DB_HOST); DBP=$(val DB_PORT)
DBU=${DBU:-ace_app}; DBN=${DBN:-ace}; DBH=${DBH:-localhost}; DBP=${DBP:-5432}
if PGPASSWORD="$(val DB_PASS)" psql -h "$DBH" -p "$DBP" -U "$DBU" -d "$DBN" -v ON_ERROR_STOP=1 -q -f deploy/cvar_schema.sql; then
  echo "   creadas como $DBU"
else
  echo "   $DBU no puede crear tablas: las creo como postgres y se las asigno"
  sudo -u postgres psql -d "$DBN" -v ON_ERROR_STOP=1 -q -f deploy/cvar_schema.sql
  sudo -u postgres psql -d "$DBN" -v ON_ERROR_STOP=1 -q -c "ALTER TABLE cvar_runs OWNER TO $DBU; ALTER TABLE cvar_anon_usage OWNER TO $DBU; ALTER SEQUENCE cvar_anon_usage_id_seq OWNER TO $DBU;"
fi

echo "== 6. Compruebo que el backend arranca antes de reiniciar el servicio"
venv/bin/python -c "import app.main; print('   importa bien, versión', app.main.config.APP_VERSION)"

echo "== 7. Reinicio el servicio"
sudo systemctl restart ace-api
sleep 6
systemctl is-active ace-api
curl -s http://127.0.0.1:8000/health; echo

echo "== Listo. Si algo falla:  cp -a $BK/. $APP/app/ && sudo systemctl restart ace-api"
