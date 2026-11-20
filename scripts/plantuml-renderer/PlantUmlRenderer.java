import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

/**
 * Renders every PlantUML source under docs/diagrams to docs/public.
 *
 * The source-relative path is preserved, for example:
 * docs/diagrams/07-architecture/component-diagram.puml
 * becomes docs/public/07-architecture/component-diagram.png.
 */
public final class PlantUmlRenderer {
    private PlantUmlRenderer() {
    }

    public static void main(String[] args) {
        try {
            Options options = Options.parse(args);
            Path repositoryRoot = findRepositoryRoot(Paths.get("").toAbsolutePath().normalize());
            Path sourceRoot = repositoryRoot.resolve(options.sourceDirectory);
            Path outputRoot = repositoryRoot.resolve(options.outputDirectory);
            List<Path> sources = findSources(sourceRoot);

            if (sources.isEmpty()) {
                throw new IllegalStateException("No .puml files found under " + sourceRoot);
            }

            if (options.checkOnly) {
                checkOutputs(sourceRoot, outputRoot, sources);
                System.out.printf(Locale.ROOT, "PASS: %d PlantUML sources have matching PNG outputs.%n", sources.size());
                return;
            }

            Path plantUmlJar = options.jarPath != null
                    ? repositoryRoot.resolve(options.jarPath).normalize()
                    : resolveJarFromEnvironment();
            if (!Files.isRegularFile(plantUmlJar)) {
                throw new IllegalArgumentException(
                        "PlantUML JAR not found: " + plantUmlJar
                                + ". Pass --plantuml-jar PATH or set PLANTUML_JAR.");
            }
            requireCommand("java", "java -version");
            requireDotCommand();

            Files.createDirectories(outputRoot);
            for (Path source : sources) {
                render(repositoryRoot, sourceRoot, outputRoot, plantUmlJar, source);
            }
            checkOutputs(sourceRoot, outputRoot, sources);
            System.out.printf(Locale.ROOT, "PASS: rendered %d PlantUML sources.%n", sources.size());
        } catch (Exception exception) {
            System.err.println("PlantUML rendering failed: " + exception.getMessage());
            System.exit(1);
        }
    }

    private static Path findRepositoryRoot(Path start) {
        Path current = start;
        while (current != null) {
            if (Files.isDirectory(current.resolve("docs/diagrams"))
                    && Files.isDirectory(current.resolve("docs/public"))) {
                return current;
            }
            current = current.getParent();
        }
        throw new IllegalStateException("Could not find repository root containing docs/diagrams and docs/public");
    }

    private static List<Path> findSources(Path sourceRoot) throws IOException {
        try (Stream<Path> paths = Files.walk(sourceRoot)) {
            return paths.filter(Files::isRegularFile)
                    .filter(path -> path.toString().endsWith(".puml"))
                    .sorted(Comparator.naturalOrder())
                    .toList();
        }
    }

    private static void checkOutputs(Path sourceRoot, Path outputRoot, List<Path> sources) throws IOException {
        List<String> missing = new ArrayList<>();
        for (Path source : sources) {
            Path relative = sourceRoot.relativize(source);
            Path output = outputRoot.resolve(relative.toString().replaceFirst("\\.puml$", ".png"));
            if (!Files.isRegularFile(output) || Files.size(output) == 0) {
                missing.add(output.toString());
            }
        }
        if (!missing.isEmpty()) {
            throw new IllegalStateException("Missing or empty PNG outputs:\n" + String.join("\n", missing));
        }
    }

    private static void render(
            Path repositoryRoot,
            Path sourceRoot,
            Path outputRoot,
            Path plantUmlJar,
            Path source) throws IOException, InterruptedException {
        Path relative = sourceRoot.relativize(source);
        Path expectedOutput = outputRoot.resolve(relative.toString().replaceFirst("\\.puml$", ".png"));
        Files.createDirectories(expectedOutput.getParent());

        List<String> command = List.of(
                "java",
                "-jar",
                plantUmlJar.toString(),
                "-tpng",
                "-o",
                expectedOutput.getParent().toString(),
                source.toString());
        Process process = new ProcessBuilder(command)
                .directory(repositoryRoot.toFile())
                .redirectErrorStream(true)
                .inheritIO()
                .start();
        int exitCode = process.waitFor();
        if (exitCode != 0) {
            throw new IllegalStateException("PlantUML failed for " + relative + " (exit code " + exitCode + ")");
        }
    }

    private static Path resolveJarFromEnvironment() {
        String configured = System.getenv("PLANTUML_JAR");
        if (configured != null && !configured.isBlank()) {
            return Paths.get(configured).toAbsolutePath().normalize();
        }
        Path localJar = Paths.get("scripts/plantuml-renderer/plantuml.jar").toAbsolutePath().normalize();
        if (Files.isRegularFile(localJar)) {
            return localJar;
        }
        throw new IllegalArgumentException(
                "PlantUML JAR not found. Set PLANTUML_JAR or place plantuml.jar in scripts/plantuml-renderer/");
    }

    private static void requireCommand(String command, String versionCommand) throws IOException, InterruptedException {
        Process process = new ProcessBuilder(command, "--version")
                .redirectErrorStream(true)
                .start();
        if (process.waitFor() != 0) {
            throw new IllegalStateException("Required command is unavailable: " + versionCommand);
        }
    }

    private static void requireDotCommand() throws IOException, InterruptedException {
        Process process = new ProcessBuilder("dot", "-V")
                .redirectErrorStream(true)
                .start();
        if (process.waitFor() != 0) {
            throw new IllegalStateException("Required command is unavailable: dot -V");
        }
    }

    private static final class Options {
        private final boolean checkOnly;
        private final Path jarPath;
        private final String sourceDirectory;
        private final String outputDirectory;

        private Options(boolean checkOnly, Path jarPath, String sourceDirectory, String outputDirectory) {
            this.checkOnly = checkOnly;
            this.jarPath = jarPath;
            this.sourceDirectory = sourceDirectory;
            this.outputDirectory = outputDirectory;
        }

        private static Options parse(String[] args) {
            boolean checkOnly = false;
            Path jarPath = null;
            String sourceDirectory = "docs/diagrams";
            String outputDirectory = "docs/public";
            for (int index = 0; index < args.length; index++) {
                switch (args[index]) {
                    case "--check" -> checkOnly = true;
                    case "--plantuml-jar" -> {
                        if (++index >= args.length) {
                            throw new IllegalArgumentException("--plantuml-jar requires a path");
                        }
                        jarPath = Paths.get(args[index]);
                    }
                    case "--source" -> {
                        if (++index >= args.length) {
                            throw new IllegalArgumentException("--source requires a path");
                        }
                        sourceDirectory = args[index];
                    }
                    case "--output" -> {
                        if (++index >= args.length) {
                            throw new IllegalArgumentException("--output requires a path");
                        }
                        outputDirectory = args[index];
                    }
                    default -> throw new IllegalArgumentException("Unknown argument: " + args[index]);
                }
            }
            return new Options(checkOnly, jarPath, sourceDirectory, outputDirectory);
        }
    }
}
