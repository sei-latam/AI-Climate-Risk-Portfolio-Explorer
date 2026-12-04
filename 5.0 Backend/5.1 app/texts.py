"""Textos fijos aprobados en los tres idiomas. El LLM nunca redacta estos textos."""

LANG_NAME = {"en": "English", "es": "Spanish (Latin America)", "pt": "Brazilian Portuguese"}

RECOMMENDATIONS = {
    "dry": {
        "en": "Prioritise a site-level water-availability assessment and contingency plans for dry seasons at the most exposed sites.",
        "es": "Priorice una evaluación de la disponibilidad de agua en cada sitio y planes de contingencia para las temporadas secas en los sitios más expuestos.",
        "pt": "Priorize uma avaliação da disponibilidade de água em cada local e planos de contingência para as estações secas nos locais mais expostos.",
    },
    "heat": {
        "en": "Prioritise heat-stress protocols for workers (shifts, shade, hydration) and cooling needs at the most exposed sites.",
        "es": "Priorice protocolos de estrés térmico para los trabajadores (turnos, sombra, hidratación) y las necesidades de enfriamiento en los sitios más expuestos.",
        "pt": "Priorize protocolos de estresse térmico para os trabalhadores (turnos, sombra, hidratação) e as necessidades de resfriamento nos locais mais expostos.",
    },
    "rain": {
        "en": "Prioritise a review of drainage, flood defences and access routes at the most exposed sites.",
        "es": "Priorice una revisión del drenaje, las defensas contra inundaciones y las vías de acceso en los sitios más expuestos.",
        "pt": "Priorize uma revisão da drenagem, das defesas contra inundações e das rotas de acesso nos locais mais expostos.",
    },
    "fire": {
        "en": "Prioritise fire-prevention measures and vegetation management around the most exposed sites.",
        "es": "Priorice medidas de prevención de incendios y manejo de la vegetación alrededor de los sitios más expuestos.",
        "pt": "Priorize medidas de prevenção de incêndios e manejo da vegetação ao redor dos locais mais expostos.",
    },
    "water": {
        "en": "Prioritise water-supply security and efficiency measures at the most exposed sites.",
        "es": "Priorice medidas de seguridad y eficiencia en el abastecimiento de agua en los sitios más expuestos.",
        "pt": "Priorize medidas de segurança e eficiência no abastecimento de água nos locais mais expostos.",
    },
}

# Igual que RECO_BY_VAR del visor
RECO_BY_VAR = {
    "consecutive_dry_days": "dry", "spei_gamma_12": "dry", "prAdjust": "dry",
    "HI-danger": "heat", "TXx": "heat", "tasAdjust": "heat", "labour-productivity-loss": "heat",
    "rx1day": "rain", "rx5day": "rain", "fwixd": "fire", "wsi": "water", "dis": "water",
}

CAVEAT = {
    "en": "Values are changes relative to the CIE reference period, at ~55 km resolution. They describe climate hazard, not financial losses.",
    "es": "Los valores son cambios frente al periodo de referencia de CIE, con una resolución de ~55 km. Describen la amenaza climática, no pérdidas financieras.",
    "pt": "Os valores são mudanças em relação ao período de referência do CIE, com resolução de ~55 km. Descrevem a ameaça climática, não perdas financeiras.",
}

SCOPE_NOTE = {
    "en": "Note: this tool screens physical climate hazard; it does not provide investment or divestment advice.",
    "es": "Nota: esta herramienta analiza la amenaza climática física; no ofrece recomendaciones de inversión ni de desinversión.",
    "pt": "Nota: esta ferramenta analisa a ameaça climática física; não oferece recomendações de investimento nem de desinvestimento.",
}

LOWER_IS_WORSE = {
    "en": "For this variable, lower values mean more risk.",
    "es": "Para esta variable, valores más bajos significan más riesgo.",
    "pt": "Para esta variável, valores mais baixos significam mais risco.",
}

NO_DATA = {
    "en": "No assets with climate data were found for this question.",
    "es": "No se encontraron activos con datos climáticos para esta pregunta.",
    "pt": "Não foram encontrados ativos com dados climáticos para esta pergunta.",
}

# Respuesta segura sin LLM (la misma lógica que ya usa el visor)
TEMPLATE = {
    "main": {
        "en": "Under the {scen} scenario, {top} faces the highest risk for {var} by {yb}: {vb} relative to the reference period ({ya}: {va}).",
        "es": "En el escenario {scen}, {top} enfrenta el mayor riesgo de {var} para {yb}: {vb} frente al periodo de referencia ({ya}: {va}).",
        "pt": "No cenário {scen}, {top} enfrenta o maior risco de {var} até {yb}: {vb} em relação ao período de referência ({ya}: {va}).",
    },
    "other_a": {
        "en": "In {ya}, the most exposed location is {topa} ({vaa}).",
        "es": "En {ya}, la ubicación más expuesta es {topa} ({vaa}).",
        "pt": "Em {ya}, o local mais exposto é {topa} ({vaa}).",
    },
    "same_a": {
        "en": "{top} is also the most exposed location in {ya}.",
        "es": "{top} también es la ubicación más expuesta en {ya}.",
        "pt": "{top} também é o local mais exposto em {ya}.",
    },
    "fastest": {
        "en": "Risk grows fastest between {ya} and {yb} at {fast} ({d}).",
        "es": "El riesgo crece más rápido entre {ya} y {yb} en {fast} ({d}).",
        "pt": "O risco cresce mais rápido entre {ya} e {yb} em {fast} ({d}).",
    },
    "lowest": {
        "en": "The lowest exposure in {yb} is at {low} ({vl}).",
        "es": "La menor exposición en {yb} está en {low} ({vl}).",
        "pt": "A menor exposição em {yb} está em {low} ({vl}).",
    },
}
