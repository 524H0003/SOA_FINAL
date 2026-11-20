# PlantUML renderer

`PlantUmlRenderer.java` is the repository tool for rendering PlantUML sources.

## Local usage

The renderer requires a JDK, Graphviz (`dot`) and a PlantUML JAR. The JAR can be placed at `scripts/plantuml-renderer/plantuml.jar` (committed to the repository) or supplied via `PLANTUML_JAR` / `--plantuml-jar`.

```bash
javac --release 17 scripts/plantuml-renderer/PlantUmlRenderer.java
java -cp scripts/plantuml-renderer PlantUmlRenderer
```

Use `--check` to verify that every source has a non-empty PNG at the canonical mapped path without rendering:

```bash
java -cp scripts/plantuml-renderer PlantUmlRenderer --check
```

The renderer preserves the path relative to `docs/diagrams`:

`docs/diagrams/example.puml` → `docs/public/example.png`

The `PLANTUML_JAR` environment variable can be replaced with `--plantuml-jar PATH`.
