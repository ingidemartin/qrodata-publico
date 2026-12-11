# QRODATA Querétaro · panel de Deska

Panel comunitario de Deska con las cifras oficiales de los 18 municipios de Querétaro: 88 indicadores (pobreza, seguridad, agua, educación, salud, economía, gasto público y más), cada uno con año, valor estatal, fuente y enlace. También marca las **necesidades persistentes**: indicadores en que el municipio está peor que el estado 3 o más periodos seguidos.

Funciona sin internet y sin IA: los datos van dentro del paquete (`datos.json`, públicos y agregados por municipio).

## Acciones para agentes
Cualquier agente en Deska (Claude Code, Codex, Gemini…) puede usarlas como herramientas:

| Acción | Qué responde |
|---|---|
| `listar_municipios` | Los 18 municipios y el estado, con clave INEGI, y los temas |
| `consultar_municipio` | Cifras de un municipio (nombre o clave), opcionalmente de un tema, comparadas con el estado |
| `necesidades_persistentes` | Necesidades persistentes por municipio y/o tema |
| `comparar_municipios` | Ranking de los 18 municipios en un indicador, del peor al mejor |
| `buscar_indicadores` | Indicadores que coinciden con unas palabras o un tema |
| `propuestas` | Propuestas de política pública para un indicador y quién las ejecuta |

Todas son de solo lectura. Cuando un agente consulta un municipio, el panel lo muestra para que la persona vea lo mismo.

## Instalar
1. Descarga esta carpeta (`deska-panel/`) del repositorio.
2. En Deska: **Marketplace → Yours → My panels → Create a panel → Load a folder** y elige la carpeta.
3. Abre el panel. Los agentes lo ven en `panels_connected` y lo usan con `panel_action`.

## Actualizar los datos
```
node scripts/armar-panel.mjs                # datos.json desde sitio/index.html
node scripts/armar-manifiesto-panel.mjs     # panel.json (acciones y esquemas)
```

Datos: INEGI, CONEVAL, SESNSP, CONAPO, SESEQ, IEEQ, IMCO y otros; la fuente exacta de cada cifra viene en la respuesta.
