// =========================================================================
// ACE · GOBERNANZA DE LA IA (datos reales del servidor)
// Una sola lógica para el panel de Análisis con IA y para /admin: lee las preguntas reales
// del chat (chat_messages) y guarda las revisiones en el servidor (chat_reviews), con la
// cuenta de SEI de quien revisa. Solo personal de SEI: la API está en /api/admin/chat/...,
// protegida por la aplicación de /admin en Cloudflare Access (y el servidor exige @sei.org).
// =========================================================================
window.GOB = (function () {
  var API = '/api/admin/chat';
  var T = {
    en: {"adminTitle": "Administration · Human-in-the-loop", "back": "Back to explorer", "signout": "Sign out", "tOverview": "Overview", "tQueue": "Review queue", "tFeedback": "User feedback", "tAudit": "Audit log", "tSettings": "Settings", "govTitle": "AI governance", "expand": "Expand panel", "collapse": "Back to the side-by-side view", "dragResize": "Drag to resize · double-click to reset", "kQueries": "Questions answered", "kQueriesS": "by the 4 agents · {n} in the last 7 days", "kPending": "Pending review", "kPendingS": "{n} flagged automatically", "kApproval": "Approved without changes", "kApprovalS": "of reviewed answers", "kRating": "Marked useful", "kRatingS": "{n} answers rated by users", "howTitle": "How the human-in-the-loop works", "mPost": "Post-review", "mPre": "Pre-approval", "nUser": "User question", "nUserS": "AI Analysis · chat", "n1": "1. Understand", "n1s": "language, follow-up, own data", "n2": "2. Gather", "n2s": "knowledge base + your data", "n3": "3. Respond", "n3s": "answer + verification", "n4": "4. Deliver", "n4s": "sources + useful / not useful", "nH": "SEI review", "nHs": "approve · correct · reject", "notePost": "Post-review: the user gets the answer right away; SEI specialists review it afterwards (flagged cases first) and their corrections improve the agents' instructions and knowledge base.", "notePre": "Pre-approval: answers wait in the queue and are delivered only after an SEI specialist approves or corrects them.", "catsTitle": "What reviewers corrected", "catsHelp": "Each correction is classified so the team can see where the agents fail and what to improve.", "ratingTitle": "User feedback (useful / not useful)", "fAll": "All", "fPending": "Pending", "fFlagged": "Flagged", "fReviewed": "Reviewed", "emptyList": "No items in this filter.", "pickItem": "Select an item to review it.", "s_pending": "Pending review", "s_approved": "Approved", "s_corrected": "Corrected", "s_rejected": "Rejected", "fl_useful": "Not useful", "fl_oos": "Outside the platform", "fl_advice": "Advice request", "fl_fallback": "No safe answer", "c1": "Understand", "c2": "Gather (knowledge base and your data)", "c3": "Respond and verify", "c4": "Deliver", "cFollow": "follow-up", "cOwn": "about own data", "cAdvice": "advice", "cNoKb": "no knowledge card under the cut-off", "cData": "characters of data on screen:", "cTries": "{n} attempt(s)", "cFixed": "the verifier asked for a correction", "cUseful": "useful", "cNoSources": "No sources (answer without platform information).", "cLatency": "Time", "k_answer": "answer", "k_out_of_scope": "outside the platform", "k_advice": "advice request (refused)", "k_failed": "no safe answer", "k_action": "action", "as_pendiente": "waiting for the user", "as_ejecutando": "running", "as_hecho": "confirmed and done", "as_hechoD": "done", "as_cancelado": "cancelled by the user", "as_fallo": "failed", "asDirect": "no confirmation needed", "revTitleH": "SEI specialist review", "d_approve": "Approve", "d_correct": "Correct", "d_reject": "Reject", "cats": "What was wrong?", "c_data": "Incorrect data", "c_interp": "Misinterpretation", "c_caveat": "Missing caveat", "c_scope": "Out of scope", "c_lang": "Tone / language", "corrected": "Corrected answer (sent to the user and used to improve the agents)", "original": "Original answer", "note": "Reviewer note", "notePh": "Why? This note is saved in the audit log.", "save": "Save review", "saved": "Review saved and recorded in the audit log.", "needCat": "Select at least one category.", "needNote": "Please add a short note.", "reviewedBy": "Reviewed by {u} · {d}", "fbTitle": "What users said", "fbResp": "Answers rated", "fbUseful": "Found it useful", "fbLow": "Marked not useful", "fbNone": "No user feedback yet.", "auditTitle": "Audit log", "auditHelp": "Every review decision is recorded with the reviewer's SEI account (from Cloudflare Access) and the time.", "auditEmpty": "No review decisions yet.", "when": "When", "reviewer": "Reviewer", "action": "Action", "item": "Question", "date": "Date", "comment": "Comment", "useful": "Useful", "yes": "Yes", "no": "No", "ok": "OK", "modeTitle": "Review mode", "modePostT": "Post-review (current)", "modePostD": "Users receive answers immediately. SEI reviews afterwards, starting with flagged cases (no safe answer, outside the platform, advice requests, \"not useful\").", "modePreT": "Pre-approval (next phase)", "modePreD": "Answers are held in the queue and delivered only after an SEI specialist approves or corrects them. More rigorous, but users wait.", "revTitle": "Reviewers", "revHelp": "Access is limited to @sei.org accounts by Cloudflare Access. A smaller reviewer group can be defined there without changing code.", "revRole": "SEI reviewer", "revYou": "you", "privTitle": "Data and privacy", "qid": "Query ID", "lang": "Language", "user": "User", "userAnon": "Pseudonymised", "answer": "Answer generated by the LLM", "query": "Question", "liveTitle": "Live · agent workflow", "liveIdle": "No question in progress. Ask the agents on the left and follow each step here.", "st_wait": "Waiting", "st_run": "Working…", "st_done": "Done", "st_err": "Error", "cErr": "The assistant server did not answer.", "inQueue": "In the review queue", "openItem": "Review it", "usefulL": "Useful", "notUseful": "Not useful", "notRated": "Not rated", "fbComments": "Comments", "privText": "Questions are stored on SEI's server without emails or phone numbers, and people appear with a pseudonym (U-xxxx). Only SEI staff can see this panel. Each review is saved with the reviewer's SEI account and the time.", "loading": "Loading…", "errSession": "Your SEI governance session is not active in this tab. Open the Administration page to sign in, then come back here.", "openAdmin": "Open Administration", "errServer": "The governance data could not be loaded. Try again in a moment.", "retry": "Try again", "refresh": "Refresh", "page": "Page", "history": "Review history", "reReview": "Review again", "dataSource": "Data on screen", "errSave": "The review could not be saved. Try again.", "userFb": "User feedback", "noFb": "The user did not rate this answer.", "model": "Model", "kindL": "Type"},
    es: {"adminTitle": "Administración · Human-in-the-loop", "back": "Volver al visor", "signout": "Cerrar sesión", "tOverview": "Resumen", "tQueue": "Cola de revisión", "tFeedback": "Opiniones de usuarios", "tAudit": "Registro", "tSettings": "Ajustes", "govTitle": "Gobernanza de la IA", "expand": "Ampliar el panel", "collapse": "Volver a la vista lado a lado", "dragResize": "Arrastre para ajustar el ancho · doble clic para restablecer", "kQueries": "Preguntas respondidas", "kQueriesS": "por los 4 agentes · {n} en los últimos 7 días", "kPending": "Pendientes de revisión", "kPendingS": "{n} marcadas automáticamente", "kApproval": "Aprobadas sin cambios", "kApprovalS": "de las respuestas revisadas", "kRating": "Marcadas como útiles", "kRatingS": "{n} respuestas calificadas por los usuarios", "howTitle": "Cómo funciona el human-in-the-loop", "mPost": "Revisión posterior", "mPre": "Aprobación previa", "nUser": "Pregunta del usuario", "nUserS": "Análisis con IA · chat", "n1": "1. Entender", "n1s": "idioma, continuación, datos propios", "n2": "2. Reunir", "n2s": "base de conocimiento + sus datos", "n3": "3. Responder", "n3s": "respuesta + verificación", "n4": "4. Entregar", "n4s": "fuentes + útil / no útil", "nH": "Revisión SEI", "nHs": "aprobar · corregir · rechazar", "notePost": "Revisión posterior: el usuario recibe la respuesta de inmediato; los especialistas de SEI la revisan después (primero los casos marcados) y sus correcciones mejoran las instrucciones y la base de conocimiento de los agentes.", "notePre": "Aprobación previa: las respuestas esperan en la cola y solo se entregan cuando un especialista de SEI las aprueba o corrige.", "catsTitle": "Qué corrigieron los revisores", "catsHelp": "Cada corrección se clasifica para que el equipo vea en qué fallan los agentes y qué mejorar.", "ratingTitle": "Opinión de los usuarios (útil / no útil)", "fAll": "Todas", "fPending": "Pendientes", "fFlagged": "Marcadas", "fReviewed": "Revisadas", "emptyList": "No hay elementos en este filtro.", "pickItem": "Seleccione un elemento para revisarlo.", "s_pending": "Pendiente", "s_approved": "Aprobada", "s_corrected": "Corregida", "s_rejected": "Rechazada", "fl_useful": "No fue útil", "fl_oos": "Fuera de la plataforma", "fl_advice": "Pedido de asesoría", "fl_fallback": "Sin respuesta segura", "c1": "Entender", "c2": "Reunir (base de conocimiento y sus datos)", "c3": "Responder y verificar", "c4": "Entregar", "cFollow": "continuación", "cOwn": "sobre sus datos", "cAdvice": "asesoría", "cNoKb": "ninguna ficha bajo el corte", "cData": "caracteres de datos en pantalla:", "cTries": "{n} intento(s)", "cFixed": "el verificador pidió corregir", "cUseful": "útil", "cNoSources": "Sin fuentes (respuesta sin información de la plataforma).", "cLatency": "Tiempo", "k_answer": "respuesta", "k_out_of_scope": "fuera de la plataforma", "k_advice": "pedido de asesoría (rechazado)", "k_failed": "sin respuesta segura", "k_action": "acción", "as_pendiente": "esperando al usuario", "as_ejecutando": "ejecutándose", "as_hecho": "confirmada y hecha", "as_hechoD": "hecha", "as_cancelado": "cancelada por el usuario", "as_fallo": "falló", "asDirect": "sin confirmación", "revTitleH": "Revisión del especialista de SEI", "d_approve": "Aprobar", "d_correct": "Corregir", "d_reject": "Rechazar", "cats": "¿Qué estuvo mal?", "c_data": "Dato incorrecto", "c_interp": "Mala interpretación", "c_caveat": "Falta una advertencia", "c_scope": "Fuera de alcance", "c_lang": "Tono / idioma", "corrected": "Respuesta corregida (se envía al usuario y sirve para mejorar los agentes)", "original": "Respuesta original", "note": "Nota del revisor", "notePh": "¿Por qué? Esta nota queda en el registro.", "save": "Guardar revisión", "saved": "Revisión guardada y registrada.", "needCat": "Seleccione al menos una categoría.", "needNote": "Agregue una nota breve.", "reviewedBy": "Revisada por {u} · {d}", "fbTitle": "Lo que dijeron los usuarios", "fbResp": "Respuestas calificadas", "fbUseful": "Les fue útil", "fbLow": "Marcadas como no útiles", "fbNone": "Aún no hay opiniones de los usuarios.", "auditTitle": "Registro de auditoría", "auditHelp": "Cada decisión de revisión queda registrada con la cuenta de SEI del revisor (de Cloudflare Access) y la hora.", "auditEmpty": "Aún no hay decisiones de revisión.", "when": "Cuándo", "reviewer": "Revisor", "action": "Acción", "item": "Pregunta", "date": "Fecha", "comment": "Comentario", "useful": "Útil", "yes": "Sí", "no": "No", "ok": "OK", "modeTitle": "Modo de revisión", "modePostT": "Revisión posterior (actual)", "modePostD": "Los usuarios reciben la respuesta de inmediato. SEI revisa después, empezando por los casos marcados (sin respuesta segura, fuera de la plataforma, pedidos de asesoría, \"no fue útil\").", "modePreT": "Aprobación previa (siguiente fase)", "modePreD": "Las respuestas quedan en la cola y solo se entregan cuando un especialista de SEI las aprueba o corrige. Más riguroso, pero el usuario espera.", "revTitle": "Revisores", "revHelp": "Cloudflare Access limita el acceso a cuentas @sei.org. Ahí mismo se puede definir un grupo más pequeño de revisores sin cambiar código.", "revRole": "Revisor SEI", "revYou": "usted", "privTitle": "Datos y privacidad", "qid": "ID de consulta", "lang": "Idioma", "user": "Usuario", "userAnon": "Seudonimizado", "answer": "Respuesta generada por el LLM", "query": "Pregunta", "liveTitle": "En vivo · flujo de agentes", "liveIdle": "No hay ninguna pregunta en curso. Pregúntele a los agentes a la izquierda y siga cada paso aquí.", "st_wait": "En espera", "st_run": "Trabajando…", "st_done": "Listo", "st_err": "Error", "cErr": "El servidor del asistente no respondió.", "inQueue": "En la cola de revisión", "openItem": "Revisarla", "usefulL": "Útil", "notUseful": "No útil", "notRated": "Sin calificar", "fbComments": "Comentarios", "privText": "Las preguntas se guardan en el servidor de SEI sin correos ni teléfonos, y las personas aparecen con un seudónimo (U-xxxx). Solo el personal de SEI ve este panel. Cada revisión queda guardada con la cuenta de SEI de quien revisó y la hora.", "loading": "Cargando…", "errSession": "Su sesión de gobernanza de SEI no está activa en esta pestaña. Abra la página de Administración para iniciar sesión y vuelva aquí.", "openAdmin": "Abrir Administración", "errServer": "No se pudieron cargar los datos de gobernanza. Intente de nuevo en un momento.", "retry": "Reintentar", "refresh": "Actualizar", "page": "Página", "history": "Historial de revisiones", "reReview": "Revisar de nuevo", "dataSource": "Datos en pantalla", "errSave": "No se pudo guardar la revisión. Intente de nuevo.", "userFb": "Opinión del usuario", "noFb": "El usuario no calificó esta respuesta.", "model": "Modelo", "kindL": "Tipo"},
    pt: {"adminTitle": "Administração · Human-in-the-loop", "back": "Voltar ao visualizador", "signout": "Sair", "tOverview": "Resumo", "tQueue": "Fila de revisão", "tFeedback": "Opiniões dos usuários", "tAudit": "Registro", "tSettings": "Configurações", "govTitle": "Governança da IA", "expand": "Ampliar o painel", "collapse": "Voltar à visão lado a lado", "dragResize": "Arraste para ajustar a largura · clique duplo para restaurar", "kQueries": "Perguntas respondidas", "kQueriesS": "pelos 4 agentes · {n} nos últimos 7 dias", "kPending": "Pendentes de revisão", "kPendingS": "{n} sinalizadas automaticamente", "kApproval": "Aprovadas sem alterações", "kApprovalS": "das respostas revisadas", "kRating": "Marcadas como úteis", "kRatingS": "{n} respostas avaliadas pelos usuários", "howTitle": "Como funciona o human-in-the-loop", "mPost": "Revisão posterior", "mPre": "Aprovação prévia", "nUser": "Pergunta do usuário", "nUserS": "Análise com IA · chat", "n1": "1. Entender", "n1s": "idioma, continuação, dados próprios", "n2": "2. Reunir", "n2s": "base de conhecimento + seus dados", "n3": "3. Responder", "n3s": "resposta + verificação", "n4": "4. Entregar", "n4s": "fontes + útil / não útil", "nH": "Revisão SEI", "nHs": "aprovar · corrigir · rejeitar", "notePost": "Revisão posterior: o usuário recebe a resposta na hora; os especialistas do SEI a revisam depois (primeiro os casos sinalizados) e suas correções melhoram as instruções e a base de conhecimento dos agentes.", "notePre": "Aprovação prévia: as respostas aguardam na fila e só são entregues depois que um especialista do SEI as aprova ou corrige.", "catsTitle": "O que os revisores corrigiram", "catsHelp": "Cada correção é classificada para que a equipe veja onde os agentes falham e o que melhorar.", "ratingTitle": "Opinião dos usuários (útil / não útil)", "fAll": "Todas", "fPending": "Pendentes", "fFlagged": "Sinalizadas", "fReviewed": "Revisadas", "emptyList": "Não há itens neste filtro.", "pickItem": "Selecione um item para revisá-lo.", "s_pending": "Pendente", "s_approved": "Aprovada", "s_corrected": "Corrigida", "s_rejected": "Rejeitada", "fl_useful": "Não foi útil", "fl_oos": "Fora da plataforma", "fl_advice": "Pedido de assessoria", "fl_fallback": "Sem resposta segura", "c1": "Entender", "c2": "Reunir (base de conhecimento e seus dados)", "c3": "Responder e verificar", "c4": "Entregar", "cFollow": "continuação", "cOwn": "sobre os próprios dados", "cAdvice": "assessoria", "cNoKb": "nenhuma ficha abaixo do corte", "cData": "caracteres de dados na tela:", "cTries": "{n} tentativa(s)", "cFixed": "o verificador pediu correção", "cUseful": "útil", "cNoSources": "Sem fontes (resposta sem informações da plataforma).", "cLatency": "Tempo", "k_answer": "resposta", "k_out_of_scope": "fora da plataforma", "k_advice": "pedido de assessoria (recusado)", "k_failed": "sem resposta segura", "k_action": "ação", "as_pendiente": "aguardando o usuário", "as_ejecutando": "executando", "as_hecho": "confirmada e feita", "as_hechoD": "feita", "as_cancelado": "cancelada pelo usuário", "as_fallo": "falhou", "asDirect": "sem confirmação", "revTitleH": "Revisão do especialista do SEI", "d_approve": "Aprovar", "d_correct": "Corrigir", "d_reject": "Rejeitar", "cats": "O que estava errado?", "c_data": "Dado incorreto", "c_interp": "Interpretação errada", "c_caveat": "Falta uma ressalva", "c_scope": "Fora do escopo", "c_lang": "Tom / idioma", "corrected": "Resposta corrigida (enviada ao usuário e usada para melhorar os agentes)", "original": "Resposta original", "note": "Nota do revisor", "notePh": "Por quê? Esta nota fica no registro.", "save": "Salvar revisão", "saved": "Revisão salva e registrada.", "needCat": "Selecione pelo menos uma categoria.", "needNote": "Adicione uma nota breve.", "reviewedBy": "Revisada por {u} · {d}", "fbTitle": "O que os usuários disseram", "fbResp": "Respostas avaliadas", "fbUseful": "Acharam útil", "fbLow": "Marcadas como não úteis", "fbNone": "Ainda não há opiniões dos usuários.", "auditTitle": "Registro de auditoria", "auditHelp": "Cada decisão de revisão fica registrada com a conta SEI do revisor (do Cloudflare Access) e o horário.", "auditEmpty": "Ainda não há decisões de revisão.", "when": "Quando", "reviewer": "Revisor", "action": "Ação", "item": "Pergunta", "date": "Data", "comment": "Comentário", "useful": "Útil", "yes": "Sim", "no": "Não", "ok": "OK", "modeTitle": "Modo de revisão", "modePostT": "Revisão posterior (atual)", "modePostD": "Os usuários recebem a resposta na hora. O SEI revisa depois, começando pelos casos marcados (sem resposta segura, fora da plataforma, pedidos de assessoria, \"não foi útil\").", "modePreT": "Aprovação prévia (próxima fase)", "modePreD": "As respostas ficam na fila e só são entregues depois que um especialista do SEI as aprova ou corrige. Mais rigoroso, mas o usuário espera.", "revTitle": "Revisores", "revHelp": "O Cloudflare Access limita o acesso a contas @sei.org. Ali mesmo é possível definir um grupo menor de revisores sem alterar o código.", "revRole": "Revisor SEI", "revYou": "você", "privTitle": "Dados e privacidade", "qid": "ID da consulta", "lang": "Idioma", "user": "Usuário", "userAnon": "Pseudonimizado", "answer": "Resposta gerada pelo LLM", "query": "Pergunta", "liveTitle": "Ao vivo · fluxo de agentes", "liveIdle": "Nenhuma pergunta em andamento. Pergunte aos agentes à esquerda e acompanhe cada passo aqui.", "st_wait": "Aguardando", "st_run": "Trabalhando…", "st_done": "Pronto", "st_err": "Erro", "cErr": "O servidor do assistente não respondeu.", "inQueue": "Na fila de revisão", "openItem": "Revisar", "usefulL": "Útil", "notUseful": "Não útil", "notRated": "Sem avaliação", "fbComments": "Comentários", "privText": "As perguntas ficam no servidor do SEI sem e-mails nem telefones, e as pessoas aparecem com um pseudônimo (U-xxxx). Só a equipe do SEI vê este painel. Cada revisão fica salva com a conta do SEI de quem revisou e o horário.", "loading": "Carregando…", "errSession": "Sua sessão de governança do SEI não está ativa nesta aba. Abra a página de Administração para entrar e volte aqui.", "openAdmin": "Abrir Administração", "errServer": "Não foi possível carregar os dados de governança. Tente novamente em instantes.", "retry": "Tentar novamente", "refresh": "Atualizar", "page": "Página", "history": "Histórico de revisões", "reReview": "Revisar novamente", "dataSource": "Dados na tela", "errSave": "Não foi possível salvar a revisão. Tente novamente.", "userFb": "Opinião do usuário", "noFb": "O usuário não avaliou esta resposta.", "model": "Modelo", "kindL": "Tipo"}
  };
  var LOCALE = { en: 'en-GB', es: 'es-CO', pt: 'pt-BR' };
  var CATS = ['c_data', 'c_interp', 'c_caveat', 'c_scope', 'c_lang'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /** Deja solo <b> del HTML generado por los agentes */
  function safeAnswer(h) { return String(h || '').replace(/<(?!\/?b>)[^>]*>/g, ''); }
  function plain(h) { var d = document.createElement('div'); d.innerHTML = safeAnswer(h); return d.textContent.replace(/\s+/g, ' ').trim(); }

  function SesionGob() { this.name = 'SesionGob'; }

  /**
   * Crea una gobernanza dentro de una página.
   * opts.G(id): elemento por id lógico (el panel usa 'gv-' + id; /admin usa el id tal cual)
   * opts.raiz: contenedor de los [data-t] y de los clics
   * opts.idioma(): 'en' | 'es' | 'pt'
   * opts.aviso(msg): mensaje breve (toast)
   * opts.alCambiar(stats): se llama tras cada carga (p. ej. para el número de pendientes en la pestaña)
   * opts.urlAdmin: a dónde mandar para iniciar sesión (solo el panel)
   */
  function crear(opts) {
    var G = opts.G, raiz = opts.raiz;
    var lang = 'en';
    var S = { stats: null, items: [], audit: [], feedback: [], detalle: {}, estado: 'vacio', error: null };
    var view = 'overview', filter = 'all', selected = null, guardando = false, cargando = null;

    function tr(k, v) { var s = (T[lang] && T[lang][k]) || T.en[k] || k; if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }
    function fmtDate(iso, conHora) {
      var d = new Date(iso);
      return d.toLocaleDateString(LOCALE[lang], { day: '2-digit', month: 'short', year: 'numeric' }) + (conHora ? ' · ' + d.toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' }) : '');
    }
    function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '—'; }

    async function api(path, init) {
      var r = await fetch(API + path, Object.assign({ credentials: 'same-origin', redirect: 'manual', cache: 'no-store' }, init || {}));
      if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403 || r.status === 0) throw new SesionGob();
      if (!r.ok) { var e = new Error(String(r.status)); e.status = r.status; try { e.detail = (await r.json()).detail; } catch (x) { } throw e; }
      return r.json();
    }

    // ---------------- Carga ----------------
    function cargar() {
      if (cargando) return cargando;
      if (S.estado === 'vacio') { S.estado = 'cargando'; render(); }
      cargando = Promise.all([api('/stats'), api('/messages?limit=500'), api('/audit?limit=300'), api('/feedback?limit=300')])
        .then(function (r) {
          S.stats = r[0]; S.items = r[1]; S.audit = r[2]; S.feedback = r[3]; S.estado = 'listo'; S.error = null;
        })
        .catch(function (e) { S.estado = 'error'; S.error = e instanceof SesionGob ? 'sesion' : 'servidor'; if (!(e instanceof SesionGob)) console.error(e); })
        .then(function () { cargando = null; render(); if (opts.alCambiar) opts.alCambiar(S.stats); });
      return cargando;
    }

    // ---------------- Banderas y estados ----------------
    function banderas(it) {
      var f = [];
      if (it.kind === 'failed') f.push('fl_fallback');
      if (it.kind === 'out_of_scope') f.push('fl_oos');
      if (it.kind === 'advice') f.push('fl_advice');
      if (it.useful === false) f.push('fl_useful');
      return f;
    }
    function estadoBadge(st) {
      var icon = { pending: 'fa-hourglass-half', approved: 'fa-circle-check', corrected: 'fa-pen', rejected: 'fa-ban' }[st];
      return '<span class="badge b-' + st + '"><i class="fa-solid ' + icon + '"></i> ' + tr('s_' + st) + '</span>';
    }
    function bandBadges(it) { return banderas(it).map(function (f) { return '<span class="badge b-flag"><i class="fa-solid fa-flag"></i> ' + tr(f) + '</span>'; }).join(''); }
    function utilTxt(u) { return u == null ? '<span class="faint">' + tr('notRated') + '</span>' : u ? tr('yes') : '<b style="color:var(--rose)">' + tr('no') + '</b>'; }

    // ---------------- Textos fijos y mensajes de estado ----------------
    function aplicarTextos() {
      raiz.querySelectorAll('[data-t]').forEach(function (el) { el.innerHTML = tr(el.dataset.t); });
      raiz.querySelectorAll('.notice').forEach(function (el) { el.classList.add('hidden'); });   // ya no hay datos de ejemplo
      var rs = G('reset'); if (rs) rs.classList.add('hidden');
    }
    function mensajeEstado() {
      if (S.estado === 'cargando') return '<div class="card"><p class="muted" style="margin:0"><i class="fa-solid fa-spinner fa-spin"></i> ' + tr('loading') + '</p></div>';
      if (S.estado !== 'error') return '';
      if (S.error === 'sesion') return '<div class="card"><p class="muted" style="margin:0 0 10px"><i class="fa-solid fa-lock" style="color:var(--amber)"></i> ' + tr('errSession') + '</p>' +
        (opts.urlAdmin ? '<a class="btn" href="' + esc(opts.urlAdmin) + '" target="_blank" rel="noopener"><i class="fa-solid fa-user-shield"></i> ' + tr('openAdmin') + '</a> ' : '') +
        '<button class="btn" data-gob="reintentar"><i class="fa-solid fa-rotate-right"></i> ' + tr('retry') + '</button></div>';
      return '<div class="card"><p class="muted" style="margin:0 0 10px"><i class="fa-solid fa-triangle-exclamation" style="color:var(--rose)"></i> ' + tr('errServer') + '</p><button class="btn" data-gob="reintentar"><i class="fa-solid fa-rotate-right"></i> ' + tr('retry') + '</button></div>';
    }

    // ---------------- Resumen ----------------
    function renderOverview() {
      var st = S.stats;
      var revisadas = st ? st.approved + st.corrected + st.rejected : 0;
      var k = [
        ['fa-robot', 'var(--sky)', st ? st.total : '—', tr('kQueries'), tr('kQueriesS', { n: st ? st.last7 : 0 })],
        ['fa-hourglass-half', 'var(--amber)', st ? st.pending : '—', tr('kPending'), tr('kPendingS', { n: st ? st.flagged : 0 })],
        ['fa-circle-check', 'var(--green)', st ? pct(st.approved, revisadas) : '—', tr('kApproval'), tr('kApprovalS')],
        ['fa-thumbs-up', 'var(--amber)', st ? pct(st.useful_yes, st.rated) : '—', tr('kRating'), tr('kRatingS', { n: st ? st.rated : 0 })]
      ];
      G('kpis').innerHTML = mensajeEstado() + k.map(function (c) {
        return '<div class="card kpi"><div class="l"><i class="fa-solid ' + c[0] + '" style="color:' + c[1] + '"></i> ' + c[3] + '</div><div class="v">' + c[2] + '</div><div class="s">' + c[4] + '</div></div>';
      }).join('');
      G('modeName').textContent = tr('mPost');
      var node = function (icon, color, t1, t2, extra) { return '<div class="node ' + (extra || '') + '"><i class="fa-solid ' + icon + '" style="color:' + color + '"></i><b>' + tr(t1) + '</b><span class="faint">' + tr(t2) + '</span></div>'; };
      G('flow').innerHTML = [node('fa-user', 'var(--muted)', 'nUser', 'nUserS'), node('fa-magnifying-glass-chart', 'var(--sky)', 'n1', 'n1s'), node('fa-shield-halved', 'var(--amber)', 'n2', 'n2s'),
        node('fa-file-lines', 'var(--green)', 'n3', 'n3s'), node('fa-paper-plane', 'var(--violet)', 'n4', 'n4s'), node('fa-user-shield', 'var(--green)', 'nH', 'nHs', 'hitl')].join('<i class="fa-solid fa-chevron-right arrow"></i>');
      G('flowNote').textContent = tr('notePost');
      var cuenta = {}; CATS.forEach(function (c) { cuenta[c] = 0; });
      ((st && st.categories) || []).forEach(function (x) { if (x.category in cuenta) cuenta[x.category] = x.n; });
      var max = Math.max.apply(null, CATS.map(function (c) { return cuenta[c]; }).concat([1]));
      G('catBars').innerHTML = CATS.map(function (c) {
        return '<div class="row"><span>' + tr(c) + '</span><div class="track"><div class="fill" style="width:' + (cuenta[c] / max * 100) + '%"></div></div><b class="mono" style="text-align:right">' + cuenta[c] + '</b></div>';
      }).join('');
      var filas = st ? [['usefulL', st.useful_yes, 'var(--green)'], ['notUseful', st.useful_no, 'var(--rose)'], ['notRated', st.total - st.rated, 'var(--faint)']] : [];
      var dmax = Math.max.apply(null, filas.map(function (f) { return f[1]; }).concat([1]));
      G('ratingBars').innerHTML = filas.map(function (f) {
        return '<div class="row"><span>' + tr(f[0]) + '</span><div class="track"><div class="fill" style="width:' + (f[1] / dmax * 100) + '%;background:' + f[2] + '"></div></div><b class="mono" style="text-align:right">' + f[1] + '</b></div>';
      }).join('');
      var pc = G('pendingCount'); if (pc) pc.textContent = st ? st.pending : 0;
    }

    // ---------------- Cola de revisión ----------------
    function filtradas() {
      return S.items.filter(function (x) {
        if (filter === 'pending') return x.review_status === 'pending';
        if (filter === 'flagged') return x.flagged;
        if (filter === 'reviewed') return x.review_status !== 'pending';
        return true;
      });
    }
    function renderQueue() {
      var n = { all: S.items.length, pending: 0, flagged: 0, reviewed: 0 };
      S.items.forEach(function (x) { if (x.review_status === 'pending') n.pending++; else n.reviewed++; if (x.flagged) n.flagged++; });
      G('filters').innerHTML = ['all', 'pending', 'flagged', 'reviewed'].map(function (f) {
        return '<button data-f="' + f + '" class="' + (filter === f ? 'on' : '') + '">' + tr('f' + f.charAt(0).toUpperCase() + f.slice(1)) + ' · ' + n[f] + '</button>';
      }).join('') + '<button data-gob="refrescar" title="' + esc(tr('refresh')) + '"><i class="fa-solid fa-rotate-right"></i></button>';
      var lista = filtradas();
      if (!selected || !S.items.some(function (x) { return x.msg_id === selected; })) selected = lista.length ? lista[0].msg_id : null;
      G('list').innerHTML = S.estado !== 'listo' ? mensajeEstado() : lista.length ? lista.map(function (it) {
        return '<button class="item' + (it.msg_id === selected ? ' sel' : '') + '" data-id="' + esc(it.msg_id) + '">' +
          '<div class="q">' + esc(it.question) + '</div>' +
          '<div class="m">' + estadoBadge(it.review_status) + bandBadges(it) + '</div>' +
          '<div class="m"><span class="mono">' + esc(it.user) + '</span>·<span>' + fmtDate(it.created_at, true) + '</span>·<span class="mono">' + esc((it.lang || 'en').toUpperCase()) + '</span></div></button>';
      }).join('') : '<div class="empty">' + tr('emptyList') + '</div>';
      renderDetail();
    }

    function cargarDetalle(id) {
      if (S.detalle[id] && S.detalle[id] !== 'cargando') return;
      S.detalle[id] = 'cargando';
      api('/messages/' + encodeURIComponent(id))
        .then(function (d) { S.detalle[id] = d; })
        .catch(function (e) { delete S.detalle[id]; if (e instanceof SesionGob) { S.estado = 'error'; S.error = 'sesion'; } })
        .then(function () { if (selected === id) renderDetail(); });
    }

    function sino(v) { return v ? tr('yes') : tr('no'); }
    /** Lo que hizo cada uno de los 4 agentes (traza guardada por el servidor) */
    function pasos(it) {
      var d = {}; (it.trace || []).forEach(function (t) { d[t.agent] = t; });
      var a1 = d[1] && d[1].detail, a2 = d[2] && d[2].detail, a3 = (d[3] && d[3].detail) || {};
      var ms = function (n) { var v = d[n] && d[n].ms; return v ? ' <span class="faint">· ' + (v >= 1000 ? (v / 1000).toFixed(1) + ' s' : v + ' ms') + '</span>' : ''; };
      var intentos = (a3.attempts || []).map(function (x) {
        return '<tr><td class="mono">' + esc(x.model) + '</td><td>' + (x.ok ? '<b style="color:var(--green)">' + tr('ok') + '</b>' : '<b style="color:var(--rose)">✗</b>') + '</td><td class="muted">' + esc((x.problems || []).join('; ') || x.error || '') + '</td></tr>';
      }).join('');
      var ultima = (it.reviews || [])[0];
      var corregida = ultima && ultima.decision === 'corrected' && ultima.corrected_answer;
      var fuentes = (it.sources || []).map(function (s) { return '<span class="badge b-corrected" style="margin:0 4px 4px 0">' + esc(s.id === 'data' ? tr('dataSource') : (s.title || s.id)) + (s.origin ? ' · ' + esc(s.origin) : '') + '</span>'; }).join('');
      var accion = '';
      if (it.action) {
        var desc = typeof chatDescribir === 'function' ? chatDescribir(it.action) : (it.action.name || '');
        var st = it.action_status || 'pendiente';
        accion = '<div style="margin-bottom:6px"><i class="fa-solid fa-wand-magic-sparkles" style="color:var(--violet)"></i> ' + esc(desc) + ' · <b>' + tr(!it.action.confirm && st === 'hecho' ? 'as_hechoD' : 'as_' + st) + '</b>' +
          (it.action.confirm ? '' : ' <span class="faint">(' + tr('asDirect') + ')</span>') + (it.action_detail ? ' · ' + esc(it.action_detail) : '') + '</div>';
      }
      var paso = function (n, icono, color, cuerpo) { return '<div class="step s' + n + '"><div class="t"><span class="n">' + n + '</span><i class="fa-solid ' + icono + '" style="color:var(--' + color + ')"></i> ' + tr('c' + n) + ms(n) + '</div><div class="c">' + cuerpo + '</div></div>'; };
      return '<div class="steps">' +
        paso(1, 'fa-language', 'sky', a1 ? tr('lang') + ' ' + esc(String(a1.lang || '').toUpperCase()) + ' · ' + tr('cFollow') + ' ' + sino(a1.follow_up) + ' · ' + tr('cOwn') + ' ' + sino(a1.own_data) + ' · ' + tr('cAdvice') + ' ' + sino(a1.advice) : '—') +
        paso(2, 'fa-book', 'amber', a2 ? ((a2.passages || []).length ? a2.passages.map(function (p) { return '<span class="mono">' + esc(p.id) + '</span> (' + Number(p.distance).toFixed(2) + ')'; }).join(', ') : tr('cNoKb')) + ' · ' + tr('cData') + ' ' + (a2.data_chars || 0) : '—') +
        paso(3, 'fa-comment-dots', 'green',
          (corregida ? '<div class="faint" style="font-size:11px;margin-bottom:4px">' + tr('original') + '</div><div class="answer old">' + safeAnswer(it.answer) + '</div>' +
            '<div class="faint" style="font-size:11px;margin:8px 0 4px">' + tr('s_corrected') + '</div><div class="answer" style="border-color:var(--blue)">' + esc(ultima.corrected_answer) + '</div>'
            : '<div class="faint" style="font-size:11px;margin-bottom:4px">' + tr('answer') + ' · ' + tr('k_' + (it.kind || 'answer')) + ' · ' + esc(it.model || '') + '</div><div class="answer">' + safeAnswer(it.answer) + '</div>') +
          (intentos ? '<details style="margin-top:8px"><summary class="muted" style="cursor:pointer;font-size:12px">' + tr('cTries', { n: (a3.attempts || []).length }) + ((a3.attempts || []).some(function (x) { return (x.problems || []).length || x.error; }) ? ' · <span style="color:var(--amber)">' + tr('cFixed') + '</span>' : '') + '</summary><table style="margin-top:6px"><tbody>' + intentos + '</tbody></table></details>' : '')) +
        paso(4, 'fa-paper-plane', 'violet', accion + (fuentes ? '<div style="margin-bottom:6px">' + fuentes + '</div>' : '<div class="faint">' + tr('cNoSources') + '</div>') +
          '<div class="kv"><div><span>' + tr('useful') + '</span>' + utilTxt(it.useful) + '</div><div><span>' + tr('cLatency') + '</span>' + (it.latency_ms ? (it.latency_ms / 1000).toFixed(1) + ' s' : '—') + '</div></div>' +
          (it.feedback_comment ? '<div class="answer" style="margin-top:8px"><i class="fa-solid fa-quote-left faint"></i> ' + esc(it.feedback_comment) + '</div>' : '')) +
        '</div>';
    }

    function formulario(it, otraVez) {
      return '<div class="review"><h4><i class="fa-solid fa-user-shield" style="color:var(--green)"></i> ' + tr('revTitleH') + (opts.correo ? ' · <span class="mono" style="font-weight:600">' + esc(opts.correo()) + '</span>' : '') + '</h4>' +
        '<div class="decisions">' +
        '<label><input type="radio" name="gob-dec" value="approved" checked> <i class="fa-solid fa-circle-check" style="color:var(--green)"></i> ' + tr('d_approve') + '</label>' +
        '<label><input type="radio" name="gob-dec" value="corrected"> <i class="fa-solid fa-pen" style="color:var(--blue)"></i> ' + tr('d_correct') + '</label>' +
        '<label><input type="radio" name="gob-dec" value="rejected"> <i class="fa-solid fa-ban" style="color:var(--rose)"></i> ' + tr('d_reject') + '</label></div>' +
        '<div data-gob="cats" class="hidden"><div class="field"><span>' + tr('cats') + '</span><div class="cats">' + CATS.map(function (c) { return '<label><input type="checkbox" value="' + c + '"> ' + tr(c) + '</label>'; }).join('') + '</div></div></div>' +
        '<div data-gob="corr" class="hidden field"><span>' + tr('corrected') + '</span><textarea data-gob="corrText" rows="4" maxlength="4000">' + esc(plain(it.answer)) + '</textarea></div>' +
        '<div class="field"><span>' + tr('note') + '</span><textarea data-gob="noteText" rows="2" maxlength="1000" placeholder="' + esc(tr('notePh')) + '"></textarea></div>' +
        '<button class="btn green" data-gob="guardar"' + (guardando ? ' disabled' : '') + '><i class="fa-solid ' + (guardando ? 'fa-spinner fa-spin' : 'fa-floppy-disk') + '"></i> ' + tr('save') + '</button>' +
        (otraVez ? ' <button class="btn" data-gob="cancelar">' + tr('no') + '</button>' : '') + '</div>';
    }

    var reabierto = null;
    function renderDetail() {
      var box = G('detail');
      if (S.estado !== 'listo') { box.innerHTML = ''; return; }
      var base = S.items.find(function (x) { return x.msg_id === selected; });
      if (!base) { box.innerHTML = '<div class="empty"><i class="fa-solid fa-hand-pointer"></i><br>' + tr('pickItem') + '</div>'; return; }
      var it = S.detalle[selected];
      if (!it || it === 'cargando') { cargarDetalle(selected); box.innerHTML = '<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><br>' + tr('loading') + '</div>'; return; }
      var h = '<div class="head"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + estadoBadge(it.review_status) + bandBadges(it) + '</div>' +
        '<div class="kv" style="margin-top:8px"><div><span>' + tr('qid') + '</span><span class="mono">' + esc(it.msg_id) + '</span></div><div><span>' + tr('date') + '</span>' + fmtDate(it.created_at, true) + '</div>' +
        '<div><span>' + tr('user') + '</span><span class="mono">' + esc(it.user) + '</span> <span class="faint">(' + tr('userAnon') + ')</span></div><div><span>' + tr('lang') + '</span>' + esc((it.lang || '').toUpperCase()) + '</div></div></div>' +
        '<div class="field" style="margin-top:10px"><span>' + tr('query') + '</span><div class="answer">' + esc(it.question) + '</div></div>' + pasos(it);
      var ultima = (it.reviews || [])[0];
      if (it.review_status === 'pending' || reabierto === it.msg_id) h += formulario(it, it.review_status !== 'pending');
      else if (ultima) {
        h += '<div class="done"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + estadoBadge(it.review_status) + '<span class="muted">' + tr('reviewedBy', { u: '<span class="mono">' + esc(ultima.reviewer) + '</span>', d: fmtDate(ultima.created_at, true) }) + '</span>' +
          ' <button class="btn" data-gob="reabrir" style="margin-left:auto"><i class="fa-solid fa-pen-to-square"></i> ' + tr('reReview') + '</button></div>' +
          ((ultima.categories || []).length ? '<div style="margin-top:6px">' + ultima.categories.map(function (c) { return '<span class="badge b-corrected" style="margin-right:4px">' + tr(c) + '</span>'; }).join('') + '</div>' : '') +
          (ultima.note ? '<div style="margin-top:6px"><i class="fa-solid fa-note-sticky faint"></i> ' + esc(ultima.note) + '</div>' : '') + '</div>';
      }
      if ((it.reviews || []).length > 1) {
        h += '<details style="margin-top:10px"><summary class="muted" style="cursor:pointer;font-size:12px">' + tr('history') + ' · ' + it.reviews.length + '</summary><table style="margin-top:6px"><tbody>' +
          it.reviews.map(function (r) { return '<tr><td style="white-space:nowrap">' + fmtDate(r.created_at, true) + '</td><td class="mono">' + esc(r.reviewer) + '</td><td>' + estadoBadge(r.decision) + '</td><td class="muted">' + esc(r.note || '—') + '</td></tr>'; }).join('') + '</tbody></table></details>';
      }
      box.innerHTML = h;
    }

    function guardar() {
      var it = S.detalle[selected];
      if (!it || it === 'cargando' || guardando) return;
      var box = G('detail');
      var dec = (box.querySelector('input[name=gob-dec]:checked') || {}).value || 'approved';
      var cats = [].slice.call(box.querySelectorAll('[data-gob=cats] input:checked')).map(function (x) { return x.value; });
      var nota = box.querySelector('[data-gob=noteText]').value.trim();
      var corr = dec === 'corrected' ? box.querySelector('[data-gob=corrText]').value.trim() : '';
      if (dec !== 'approved' && !cats.length) { opts.aviso(tr('needCat')); return; }
      if (dec !== 'approved' && !nota) { opts.aviso(tr('needNote')); return; }
      if (dec === 'corrected' && !corr) { opts.aviso(tr('needNote')); return; }
      guardando = true; renderDetail();
      api('/messages/' + encodeURIComponent(it.msg_id) + '/review', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: dec, categories: dec === 'approved' ? [] : cats, note: nota, corrected_answer: corr })
      }).then(function (d) {
        S.detalle[d.msg_id] = d; reabierto = null;
        var fila = S.items.find(function (x) { return x.msg_id === d.msg_id; }); if (fila) fila.review_status = d.review_status;
        opts.aviso(tr('saved'));
        guardando = false;
        return cargar();
      }).catch(function (e) {
        guardando = false;
        if (e instanceof SesionGob) { S.estado = 'error'; S.error = 'sesion'; render(); } else { opts.aviso(tr('errSave')); renderDetail(); }
      });
    }

    // ---------------- Opiniones ----------------
    function renderFeedback() {
      var st = S.stats;
      var k = [['fa-comments', 'var(--violet)', st ? st.rated : '—', tr('fbResp')], ['fa-thumbs-up', 'var(--green)', st ? pct(st.useful_yes, st.rated) : '—', tr('fbUseful')],
               ['fa-flag', 'var(--rose)', st ? st.useful_no : '—', tr('fbLow')], ['fa-quote-left', 'var(--sky)', st ? st.comments : '—', tr('fbComments')]];
      G('fbKpis').innerHTML = k.map(function (c) { return '<div class="card kpi"><div class="l"><i class="fa-solid ' + c[0] + '" style="color:' + c[1] + '"></i> ' + c[3] + '</div><div class="v">' + c[2] + '</div></div>'; }).join('');
      var f = S.feedback;
      G('fbTable').innerHTML = f.length ? '<thead><tr><th>' + tr('date') + '</th><th>' + tr('query') + '</th><th>' + tr('useful') + '</th><th>' + tr('comment') + '</th></tr></thead><tbody>' +
        f.map(function (x) { return '<tr><td style="white-space:nowrap">' + fmtDate(x.created_at) + '</td><td><a href="#" data-open="' + esc(x.msg_id) + '">' + esc(x.question) + '</a></td><td>' + utilTxt(x.useful) + '</td><td class="muted">' + esc(x.comment || '—') + '</td></tr>'; }).join('') + '</tbody>'
        : '<tbody><tr><td class="empty">' + tr('fbNone') + '</td></tr></tbody>';
    }

    // ---------------- Registro ----------------
    function renderAudit() {
      var a = S.audit, icon = { approved: 'fa-circle-check', corrected: 'fa-pen', rejected: 'fa-ban' };
      G('auditTable').innerHTML = a.length ? '<thead><tr><th>' + tr('when') + '</th><th>' + tr('reviewer') + '</th><th>' + tr('action') + '</th><th>' + tr('item') + '</th><th>' + tr('note') + '</th></tr></thead><tbody>' +
        a.map(function (x) { return '<tr><td style="white-space:nowrap">' + fmtDate(x.created_at, true) + '</td><td class="mono" style="white-space:nowrap">' + esc(x.reviewer) + '</td><td><span class="badge b-' + x.decision + '"><i class="fa-solid ' + icon[x.decision] + '"></i> ' + tr('s_' + x.decision) + '</span></td><td><a href="#" data-open="' + esc(x.msg_id) + '">' + esc(x.question) + '</a></td><td class="muted">' + esc(x.note || '—') + '</td></tr>'; }).join('') + '</tbody>'
        : '<tbody><tr><td class="empty">' + tr('auditEmpty') + '</td></tr></tbody>';
    }

    // ---------------- Ajustes ----------------
    function renderSettings() {
      G('modes').innerHTML = [['post', 'modePostT', 'modePostD', 'fa-forward', true], ['pre', 'modePreT', 'modePreD', 'fa-hand', false]].map(function (m) {
        return '<label class="mode' + (m[4] ? ' on' : '') + '" style="' + (m[4] ? '' : 'opacity:.6;cursor:not-allowed') + '"><b><input type="radio" name="gob-mode" value="' + m[0] + '"' + (m[4] ? ' checked' : ' disabled') + '> <i class="fa-solid ' + m[3] + '"></i> ' + tr(m[1]) + '</b><p class="muted" style="margin:6px 0 0;font-size:12px">' + tr(m[2]) + '</p></label>';
      }).join('');
      var yo = opts.correo ? opts.correo() : '';
      var otros = {}; S.audit.forEach(function (x) { if (x.reviewer && x.reviewer !== yo) otros[x.reviewer] = 1; });
      G('reviewers').innerHTML = (yo ? '<tr><td class="mono">' + esc(yo) + ' <span class="faint">(' + tr('revYou') + ')</span></td><td><span class="badge b-approved">' + tr('revRole') + '</span></td></tr>' : '') +
        Object.keys(otros).map(function (r) { return '<tr><td class="mono">' + esc(r) + '</td><td><span class="badge b-approved">' + tr('revRole') + '</span></td></tr>'; }).join('');
    }

    // ---------------- Todo ----------------
    function render() {
      lang = (opts.idioma && T[opts.idioma()]) ? opts.idioma() : 'en';
      aplicarTextos();
      renderOverview(); renderQueue(); renderFeedback(); renderAudit(); renderSettings();
      ['overview', 'queue', 'feedback', 'audit', 'settings'].forEach(function (v) { G('v-' + v).classList.toggle('hidden', v !== view); });
      G('tabs').querySelectorAll('button[data-tab]').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === view); });
    }
    function ir(v) { view = v; render(); if (opts.alIr) opts.alIr(); }

    // ---------------- Eventos ----------------
    G('tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) ir(b.dataset.tab); });
    G('filters').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]'); if (b) { filter = b.dataset.f; selected = null; renderQueue(); return; }
      if (e.target.closest('[data-gob=refrescar]')) { S.detalle = {}; cargar(); }
    });
    G('list').addEventListener('click', function (e) { var b = e.target.closest('.item'); if (b) { selected = b.dataset.id; reabierto = null; renderQueue(); } });
    G('detail').addEventListener('change', function (e) {
      if (e.target.name !== 'gob-dec') return;
      var box = G('detail');
      box.querySelector('[data-gob=cats]').classList.toggle('hidden', e.target.value === 'approved');
      box.querySelector('[data-gob=corr]').classList.toggle('hidden', e.target.value !== 'corrected');
    });
    raiz.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); selected = o.dataset.open; filter = 'all'; reabierto = null; ir('queue'); return; }
      if (e.target.closest('[data-gob=guardar]')) { guardar(); return; }
      if (e.target.closest('[data-gob=reabrir]')) { reabierto = selected; renderDetail(); return; }
      if (e.target.closest('[data-gob=cancelar]')) { reabierto = null; renderDetail(); return; }
      if (e.target.closest('[data-gob=reintentar]')) { S.estado = 'vacio'; cargar(); }
    });

    return {
      cargar: cargar, render: render, ir: ir,
      pendientes: function () { return S.stats ? S.stats.pending : 0; },
      /** Fila de la cola para un mensaje del chat (la traza en vivo enlaza a ella) */
      fila: function (id) { return S.items.find(function (x) { return x.msg_id === id; }) || null; },
      abrir: function (id) { selected = id; filter = 'all'; reabierto = null; ir('queue'); },
      tr: function (k, v) { lang = (opts.idioma && T[opts.idioma()]) ? opts.idioma() : 'en'; return tr(k, v); }
    };
  }

  return { crear: crear, textos: T };
})();
