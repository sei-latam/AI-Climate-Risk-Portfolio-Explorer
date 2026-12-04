# Climate VaR en Python (traducción fiel de `climate_var_aura 2.R`)

Motor de cálculo de Juan Sebastián Herrera traducido a Python **sin cambios de lógica**: mismas fórmulas,
mismo orden de operaciones, mismos supuestos y mismos mensajes. Es la base para el backend de la plataforma.

| Archivo | Qué es |
|---|---|
| `climate_var.py` | El motor (PARTE 1 del R): estados climáticos, CIE, GIRI, pérdidas, simulación, Climate VaR, calibración con historial, hoja de supuestos y exportación de CSV. |
| `rcompat.py` | Réplicas exactas de funciones de R: generador `set.seed`/Mersenne-Twister, `rnorm` (inversión), `sample.int`, `pnorm`, `qnorm`, `quantile(type = 7)`, `approx`, `mean`, `sum`, `rowSums`, `colMeans`. |
| `ejecutar_referencia.py` | Corre el caso de referencia y lo compara con `../resultados_referencia/`. |

## Cómo correrlo en el PC

```
cd "0. Alternative versions\v2.0\python"
pip install -r requirements.txt
python ejecutar_referencia.py
```

## Validación hecha

Se corrió el mismo código R (con R 4.3.3 y los mismos paquetes) y esta versión en Python con los mismos datos:

- Caso de referencia (el de la app): los 7 CSV **idénticos** a los de `resultados_referencia/` (diferencia 0 en las 15 cifras que escribe R).
- Con historial de pérdidas (calibración "base histórica"), modo de inundación "caudal" y modo "archivo": idénticos.
- Portafolio de 12 activos con 8 tipologías y `anio_inicio`, historial con canales en español y con tildes, calibración "curvas",
  nivel de confianza 99% y 90%, horizontes 2027, 2040 y 2060, tasas 0%, 3% y 5%, línea base 3.0 °C, radios de 0 y 1000 m: idénticos.

Detalle técnico: los números aleatorios son los mismos de R (misma semilla 123 y 130), así que las simulaciones
Monte Carlo dan exactamente los mismos años simulados. En el servidor Linux los resultados son idénticos bit a bit;
en Windows pueden diferir solo en la última cifra de algunos decimales por la biblioteca matemática del sistema.
