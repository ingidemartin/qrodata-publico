# QRODATA · Versión pública

**Pregúntale a Querétaro con datos oficiales.** Necesidades sociales, seguridad, agua, salud, educación, empleo y mapas de los 18 municipios y los 15 distritos locales de Querétaro, cada cifra con fuente, año y enlace.

- **Demo con IA en vivo:** https://qrodata.com/publico/ (temporal, durante el hackathon)
- **Respaldo sin servidor:** https://ingidemartin.github.io/qrodata-publico/ (cifras precargadas, sin IA)
- **App Android (APK):** [Releases › última versión](https://github.com/ingidemartin/qrodata-publico/releases/latest)

## Qué hace
1. Eliges un municipio (o el estado) y escribes una pregunta: *¿Cómo está la seguridad en Querétaro?*, *mapa del distrito 2*, *¿Qué colonias hay en la sección 324?*
2. QRODATA responde con las cifras ya cargadas, las compara con el promedio estatal y marca las **necesidades persistentes** (peor que el estado 3 o más periodos seguidos).
3. Cada respuesta trae mapa o gráfica, fuentes oficiales (INEGI, CONEVAL, CONAPO, SESNSP, SESEQ, INE, IEEQ, OCQ) y botones para descargar un **resumen en Word** o **PDF**.

También: perfiles públicos de los cargos electos (con fuente), encuestas registradas ante el IEEQ (modo POLLS) y mapa de secciones electorales con sus colonias.

## Reglas de los datos
- Toda cifra lleva fuente, año y enlace. Si no hay dato, dice "no hay información".
- Ninguna cifra la calcula una IA: los índices y comparaciones se calcularon en SQL en la base de QRODATA.
- Solo datos públicos y agregados. Nada de padrón ni datos de personas. Colonia y calle son aproximadas (vía sección electoral).

## Cómo está hecha esta versión
QRODATA es una plataforma privada (PostgreSQL + agente de IA en n8n con Gemini + web). Esta versión pública **no la modifica**: `scripts/armar-sitio.mjs` toma una copia de su página web y de sus archivos de datos públicos y genera `sitio/`:

| Cambio | Por qué |
|---|---|
| Respaldo en GitHub Pages: sin conexión al servidor (`webhookUrl` vacío) | Responde con las cifras incluidas, sin llaves ni cuotas de IA |
| Demo en `qrodata.com/publico/`: una sola ruta al agente | Una copia del flujo de n8n sin escrituras en la base, con límite de 6 preguntas por minuto por IP; lo privado sigue con contraseña |
| CSP en la página | Igual que producción; solo permite fuentes de Google, Leaflet, docx y mapas de OpenStreetMap |
| Se omite `reputacion.json` y las fotos de municipios | Requieren aprobación para uso público |
| Botón Flash oculto | Depende del servidor de noticias privado |
| Service worker y manifiesto | Se instala como app y funciona sin conexión tras la primera visita |

- **Sitio:** `.github/workflows/pages.yml` publica `sitio/` en GitHub Pages (gratis).
- **APK:** `.github/workflows/apk.yml` compila con Capacitor en GitHub Actions y sube el APK a Releases. En cada `push` empaqueta `sitio/` (funciona sin servidor); a mano, con la entrada `url`, crea la versión que abre la demo con IA. No se necesita Android Studio.

### Actualizar
```bash
node scripts/armar-sitio.mjs <copia de web/ de QRODATA>   # regenera sitio/
node scripts/servir.mjs sitio 8790                          # prueba en http://127.0.0.1:8790
git add sitio && git commit -m "Actualiza datos" && git push  # publica sitio y APK
```

## Agentes de IA
- **Para construirla:** Claude Code (Anthropic) escribió y probó el ETL, el SQL, el flujo de n8n, la web y esta versión pública, siempre con validación humana.
- **En el producto completo (privado):** un agente en n8n con Gemini consulta la base con herramientas SQL; otro paso verifica que cada cifra citada exista en los datos y descarta la que no.

## Panel de Deska
La carpeta [`deska-panel/`](deska-panel/) es un panel comunitario de Deska con las cifras de los 18 municipios y 6 acciones de solo lectura que otros agentes pueden usar (`consultar_municipio`, `necesidades_persistentes`, `comparar_municipios`, `buscar_indicadores`, `propuestas`, `listar_municipios`). Cómo instalarlo: [deska-panel/README.md](deska-panel/README.md).

## Licencia de los datos
Datos abiertos de sus fuentes oficiales, citadas en cada respuesta. Mapas © colaboradores de OpenStreetMap; cartografía electoral del INE.
