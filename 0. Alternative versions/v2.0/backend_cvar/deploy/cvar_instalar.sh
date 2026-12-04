#!/usr/bin/env bash
# Instala el módulo Climate VaR en el backend (~/ace-app). Uso:  bash cvar_instalar.sh <carpeta backend_cvar>
set -euo pipefail
SRC="${1:?falta la carpeta backend_cvar}"
APP=~/ace-app
cd "$APP"

echo "== 1. Verifico que los archivos que voy a reemplazar son los esperados"
declare -A ESPERADO=( [app/main.py]=11ced83812001587f0ed19df69db9ace [app/config.py]=87df6715effbbad4bf26f42b1f7793b6 [app/security.py]=9605ce2d7d9187db88afd3e0c5fb715b )
for f in "${!ESPERADO[@]}"; do
  actual=$(md5sum "$f" | cut -d' ' -f1)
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
cp "$SRC/app/main.py" "$SRC/app/config.py" "$SRC/app/security.py" app/
cp "$SRC/app/cvar/__init__.py" "$SRC/app/cvar/climate_var.py" "$SRC/app/cvar/rcompat.py" "$SRC/app/cvar/service.py" "$SRC/app/cvar/api.py" app/cvar/
mkdir -p deploy && cp "$SRC/deploy/cvar_schema.sql" "$SRC/deploy/cvar_calentar_cache.py" "$SRC/deploy/cvar_probar_api.py" deploy/

echo "== 4. Secreto para cifrar las IP (solo si no existe)"
if ! grep -q '^IP_HASH_SALT=' .env; then
  echo "IP_HASH_SALT=$(openssl rand -hex 32)" >> .env; echo "   agregado a .env"
else
  echo "   ya existía"
fi

echo "== 5. Tablas nuevas en la base de datos"
val() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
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
