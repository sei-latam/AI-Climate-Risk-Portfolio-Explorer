# 6.0 Knowledge base

Base de conocimiento de la IA de AI & Reports. Todo sale de los textos de la plataforma (carpeta `2.0 docs`) y de las opciones del servidor: la IA solo responde con esto y con los datos del usuario.

- `generar_fichas.js`: genera las fichas. Correr desde esta carpeta: `node generar_fichas.js "../2.0 docs"`.
- `opciones.json`: copia de las opciones del servidor (tipologías, archivos GIRI y versiones). Para actualizarla: `curl https://api.ai-climate-risk-portfolio-explorer.org/v1/cvar/options -o opciones.json`.
- `fichas.json`: las fichas (EN/ES/PT) que se cargan en la tabla `knowledge` de la VM.
- `revision_fichas.md`: versión legible para la revisión de SEI.
- `cargar_fichas.py`: carga las fichas en la tabla `knowledge` de la VM (capa `ace-kb`; no toca nada más). En la VM: `cd ~/ace-app && venv/bin/python ~/kb/cargar_fichas.py ~/kb/fichas.json`.
- `probar_busqueda.py` y `preguntas_prueba.json`: prueba de búsqueda en la VM (solo lectura, no toca la base de datos ni el chat).

Si cambia la Guía de usuario o un texto de la plataforma, se vuelve a correr el generador.

Lotes: 1 · Metodología y parámetros del Climate VaR. 2 · Variables, tipologías, estados climáticos, fuentes de datos, Results, Geovisor, pestañas, cómo hacer (recorrido guiado), sesión y términos.
