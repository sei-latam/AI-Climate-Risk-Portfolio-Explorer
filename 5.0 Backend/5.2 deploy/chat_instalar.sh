#!/usr/bin/env bash
# Instala la conversación de AI & Reports en el backend de la VM (~/ace-app).
# Uso:  bash ~/chat_inst/chat_instalar.sh ~/chat_inst
#       (la carpeta trae chat.py, main.py, config.py, agents.py y chat_schema.sql)
set -euo pipefail
SRC="${1:?falta la carpeta con los archivos}"
APP=~/ace-app
cd "$APP"

echo "== 1. Verifico que los archivos que voy a reemplazar son los esperados"
declare -A ESPERADO=( [app/main.py]=00674ce173672f0e5e0db4a67215b813 [app/config.py]=3c339318ad348ea27b4484f36542db2d [app/agents.py]=9004704400b900d4d099302e668d5b2e )
for f in "${!ESPERADO[@]}"; do
  actual=$(md5sum "$f" | cut -d' ' -f1)
  nuevo=$(md5sum "$SRC/$(basename "$f")" | cut -d' ' -f1)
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
cp "$SRC/chat.py" "$SRC/main.py" "$SRC/config.py" "$SRC/agents.py" app/
mkdir -p deploy && cp "$SRC/chat_schema.sql" deploy/
md5sum app/chat.py app/main.py app/config.py app/agents.py

echo "== 4. Tabla nueva en la base de datos"
val() { { grep -E "^$1=" .env || true; } | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//"; }
DBU=$(val DB_USER); DBN=$(val DB_NAME); DBH=$(val DB_HOST); DBP=$(val DB_PORT)
DBU=${DBU:-ace_app}; DBN=${DBN:-ace}; DBH=${DBH:-localhost}; DBP=${DBP:-5432}
if PGPASSWORD="$(val DB_PASS)" psql -h "$DBH" -p "$DBP" -U "$DBU" -d "$DBN" -v ON_ERROR_STOP=1 -q -f deploy/chat_schema.sql; then
  echo "   creada como $DBU"
else
  echo "   $DBU no puede crear tablas: la creo como postgres y se la asigno"
  sudo -u postgres psql -d "$DBN" -v ON_ERROR_STOP=1 -q -f deploy/chat_schema.sql
  sudo -u postgres psql -d "$DBN" -v ON_ERROR_STOP=1 -q -c "ALTER TABLE chat_messages OWNER TO $DBU; ALTER SEQUENCE chat_messages_id_seq OWNER TO $DBU;"
fi

echo "== 5. Compruebo que el backend arranca antes de reiniciar el servicio"
venv/bin/python -c "import app.main; print('   importa bien, versión', app.main.config.APP_VERSION)"

echo "== 6. Reinicio el servicio"
sudo systemctl restart ace-api
sleep 6
systemctl is-active ace-api
curl -s http://127.0.0.1:8000/health; echo

echo "== Listo. Si algo falla:  cp -a $BK/. $APP/app/ && sudo systemctl restart ace-api"
