const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { createHash, randomUUID } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");

const PROJECT_ROOT = path.resolve(__dirname, "../..");
const ARTIFACTS_ROOT = path.join(PROJECT_ROOT, "artifacts", "test-runs");
const EXCLUDED_TOP_LEVEL = new Set([
  ".git",
  ".next",
  ".swc",
  "artifacts",
  "node_modules",
]);

function safeLabel(value) {
  return String(value || "test")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "test";
}

function resolveTestTempRoot() {
  const requestedRoot = process.env.TEST_APP_TEMP_ROOT ?? os.tmpdir();
  if (!path.isAbsolute(requestedRoot)) {
    throw new Error("TEST_APP_TEMP_ROOT debe ser una ruta absoluta fuera del repositorio.");
  }
  const repository = fs.realpathSync.native(PROJECT_ROOT);
  const assertOutsideRepository = (candidate) => {
    const relative = path.relative(repository, candidate);
    if (relative === "" ||
        (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(`..${path.sep}`))) {
      throw new Error(`El temporal debe quedar fuera del repositorio: ${candidate}. Configura TEST_APP_TEMP_ROOT en una carpeta hermana o en el temporal del sistema.`);
    }
  };
  const absoluteRoot = path.resolve(requestedRoot);
  assertOutsideRepository(absoluteRoot);
  fs.mkdirSync(absoluteRoot, { recursive: true });
  const canonicalRoot = fs.realpathSync.native(absoluteRoot);
  assertOutsideRepository(canonicalRoot);
  return canonicalRoot;
}

function shouldCopy(sourcePath) {
  const relativePath = path.relative(PROJECT_ROOT, sourcePath);
  if (!relativePath) return true;

  const parts = relativePath.split(path.sep);
  if (EXCLUDED_TOP_LEVEL.has(parts[0].toLowerCase())) return false;

  const basename = parts[parts.length - 1].toLowerCase();
  if (basename.startsWith(".env")) return false;
  if (/\.(?:db|sqlite|sqlite3)(?:-(?:wal|shm))?$/.test(basename)) return false;
  if (/\.sqlite-(?:wal|shm)$/.test(basename)) return false;

  return true;
}

function setTestTurbopackRoot(projectDirectory) {
  const nextConfigPath = path.join(projectDirectory, "next.config.ts");
  const config = fs.readFileSync(nextConfigPath, "utf8");
  const turbopackBlock = /^  turbopack: \{/m;

  if (!turbopackBlock.test(config)) {
    throw new Error(`No se encontró el bloque turbopack en ${nextConfigPath}.`);
  }

  fs.writeFileSync(
    nextConfigPath,
    config.replace(
      turbopackBlock,
      (block) => `${block}\n    root: ${JSON.stringify(projectDirectory)},`,
    ),
    "utf8",
  );
}

function reserveLoopbackPort() {
  return new Promise((resolve, reject) => {
    const reservation = net.createServer();
    reservation.once("error", reject);
    reservation.listen(0, "127.0.0.1", () => {
      const address = reservation.address();
      if (!address || typeof address === "string") {
        reservation.close(() => reject(new Error("No se pudo asignar un puerto TCP.")));
        return;
      }

      reservation.close((error) => {
        if (error) reject(error);
        else resolve(address.port);
      });
    });
  });
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function waitForExit(child, timeoutMs) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const onExit = () => finish(true);
    const timer = setTimeout(() => finish(false), timeoutMs);

    function finish(exited) {
      clearTimeout(timer);
      child.removeListener("exit", onExit);
      resolve(exited);
    }

    child.once("exit", onExit);
  });
}

function killWindowsProcessTree(pid) {
  return new Promise((resolve) => {
    const killer = spawn(
      "taskkill.exe",
      ["/PID", String(pid), "/T", "/F"],
      { windowsHide: true, stdio: "ignore" },
    );
    killer.once("error", () => resolve(false));
    killer.once("exit", (code) => resolve(code === 0));
  });
}

function createIsolatedAppServer({
  label = "test",
  startupTimeoutMs = 120000,
  authCredentials,
} = {}) {
  if (authCredentials !== undefined &&
      (typeof authCredentials !== "string" || !authCredentials.includes(":"))) {
    throw new Error("La credencial local de prueba debe tener el formato usuario:contraseña.");
  }
  const authorization = authCredentials === undefined
    ? undefined
    : `Basic ${Buffer.from(authCredentials, "utf8").toString("base64")}`;
  const runId = `${safeLabel(label)}-${randomUUID().slice(0, 8)}`;
  const runDirectory = path.join(ARTIFACTS_ROOT, runId);
  // En Windows TEMP puede usar un nombre corto, como FOODLO~1.
  const temporaryRunDirectory = path.join(
    resolveTestTempRoot(),
    "unir-gen-ai-actividad-test-runs",
    runId,
  );
  const projectDirectory = path.join(temporaryRunDirectory, "project");
  const logPath = path.join(runDirectory, "server.log");
  const pidPath = path.join(runDirectory, "server.pid");
  const startupPath = path.join(runDirectory, "startup.jsonl");
  const databasePath = path.join(projectDirectory, "editor.db");

  let prepared = false;
  let child = null;
  let childError = null;
  let currentPort = null;
  let logStream = null;

  function recordStartup(phase, event, details = {}) {
    const entry = { recordedAt: new Date().toISOString(), phase, event, ...details };
    fs.appendFileSync(startupPath, `${JSON.stringify(entry)}\n`, "utf8");
    console.log(`[${runId}] ${phase} ${event}${details.elapsedMs === undefined ? "" : ` ${details.elapsedMs}ms`}`);
  }

  function measureSyncPhase(phase, operation) {
    const started = Date.now();
    recordStartup(phase, "start");
    try {
      const result = operation();
      recordStartup(phase, "end", { elapsedMs: Date.now() - started });
      return result;
    } catch (error) {
      recordStartup(phase, "error", { elapsedMs: Date.now() - started, error: String(error) });
      throw error;
    }
  }

  function childEnvironment(port) {
    const env = { ...process.env };
    for (const key of Object.keys(env)) {
      if (/^RAILWAY_/i.test(key)) delete env[key];
    }

    // Las pruebas locales no heredan credenciales ni configuración de Railway.
    delete env.EDITOR_AUTH_SHA256;
    if (authCredentials !== undefined) {
      env.EDITOR_AUTH_SHA256 = createHash("sha256")
        .update(authCredentials, "utf8")
        .digest("hex");
    }
    env.NODE_ENV = "development";
    env.NEXT_TELEMETRY_DISABLED = "1";
    delete env.PORT;
    delete env.HOSTNAME;

    if (port !== undefined) {
      env.PORT = String(port);
      env.HOSTNAME = "127.0.0.1";
    }

    return env;
  }

  function prepareProject() {
    if (prepared) return;

    const sourceModules = path.join(PROJECT_ROOT, "node_modules");
    if (!fs.existsSync(path.join(sourceModules, "next", "package.json"))) {
      throw new Error("Faltan las dependencias instaladas del proyecto, incluido Next.js.");
    }

    fs.mkdirSync(runDirectory, { recursive: true });
    fs.mkdirSync(temporaryRunDirectory, { recursive: true });
    fs.writeFileSync(
      path.join(runDirectory, "run.json"),
      `${JSON.stringify(
        {
          runId,
          temporaryRunDirectory,
          projectDirectory,
          databasePath,
          logPath,
          startupPath,
          startupTimeoutMs,
          turbopackRoot: projectDirectory,
          dependencyDirectory: path.join(projectDirectory, "node_modules"),
          nodeVersion: process.version,
          libuvVersion: process.versions.uv,
          railwayEnvironmentVariablesRemoved: true,
          dotenvFilesCopied: false,
          localAuthenticationEnabled: authCredentials !== undefined,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    fs.appendFileSync(logPath, `[preparación] Copiando proyecto y dependencias a ${projectDirectory}\n`, "utf8");
    measureSyncPhase("copy-project", () => fs.cpSync(PROJECT_ROOT, projectDirectory, {
      recursive: true,
      filter: shouldCopy,
    }));
    measureSyncPhase("copy-dependencies", () => fs.cpSync(sourceModules, path.join(projectDirectory, "node_modules"), {
      recursive: true,
      dereference: true,
    }));
    setTestTurbopackRoot(projectDirectory);

    if (fs.existsSync(databasePath)) {
      throw new Error(`La copia debe empezar sin una base SQLite: ${databasePath}`);
    }

    prepared = true;
  }

  function runMigrations() {
    const migrationPath = path.join(projectDirectory, "scripts", "migrate.mjs");
    const result = spawnSync(process.execPath, [migrationPath], {
      cwd: projectDirectory,
      encoding: "utf8",
      env: childEnvironment(),
      timeout: 60000,
      windowsHide: true,
    });

    const output = [result.stdout, result.stderr].filter(Boolean).join("\n");
    fs.appendFileSync(
      logPath,
      `\n[migrations ${new Date().toISOString()}]\n${output}\n`,
      "utf8",
    );

    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`Fallaron las migraciones. Consulta ${logPath}`);
    }
  }

  async function waitUntilReady(url, processRef) {
    const started = Date.now();
    const deadline = Date.now() + startupTimeoutMs;
    let lastError = "El servidor aún no respondió.";
    let attempts = 0;
    recordStartup("first-http", "start", { url });

    while (Date.now() < deadline) {
      if (childError) throw childError;
      if (processRef.exitCode !== null) {
        throw new Error(`Next terminó con código ${processRef.exitCode}. Consulta ${logPath}`);
      }

      try {
        attempts += 1;
        const response = await fetch(url, {
          headers: authorization === undefined ? {} : { Authorization: authorization },
          signal: AbortSignal.timeout(2000),
        });
        if (response.status === 200) {
          recordStartup("first-http", "end", { elapsedMs: Date.now() - started, attempts, status: response.status });
          return;
        }
        lastError = `Next respondió HTTP ${response.status}.`;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
      }

      await delay(250);
    }

    recordStartup("first-http", "error", { elapsedMs: Date.now() - started, attempts, error: lastError });
    throw new Error(`Next no respondió a tiempo (${lastError}). Consulta ${logPath}`);
  }

  async function startNextProcess() {
    currentPort = await reserveLoopbackPort();
    childError = null;
    logStream = fs.createWriteStream(logPath, { flags: "a" });
    logStream.on("error", () => {});

    const nextCliPath = path.join(
      projectDirectory,
      "node_modules",
      "next",
      "dist",
      "bin",
      "next",
    );
    child = spawn(
      process.execPath,
      [
        nextCliPath,
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(currentPort),
      ],
      {
        cwd: projectDirectory,
        env: childEnvironment(currentPort),
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    child.stdout.pipe(logStream, { end: false });
    child.stderr.pipe(logStream, { end: false });
    child.once("error", (error) => {
      childError = error;
      fs.appendFileSync(logPath, `\n[spawn error]\n${error.stack || error}\n`, "utf8");
    });
    fs.writeFileSync(pidPath, `${child.pid}\n`, "utf8");
    logStream.write(`\n[next-start] pid=${child.pid} port=${currentPort} database=${databasePath}\n`);
    recordStartup("next-process", "start", { pid: child.pid, port: currentPort });

    try {
      await waitUntilReady(`http://127.0.0.1:${currentPort}/`, child);
    } catch (error) {
      recordStartup("next-process", "error", { error: String(error) });
      await stopNextProcess();
      throw error;
    }
  }

  async function stopNextProcess() {
    const processRef = child;
    if (!processRef) return;

    if (processRef.exitCode === null && processRef.signalCode === null) {
      if (process.platform === "win32") {
        const killed = await killWindowsProcessTree(processRef.pid);
        if (!killed && processRef.exitCode === null) processRef.kill("SIGTERM");
      } else {
        processRef.kill("SIGTERM");
      }

      if (!(await waitForExit(processRef, 10000))) {
        processRef.kill("SIGKILL");
        if (!(await waitForExit(processRef, 10000))) {
          throw new Error(`No se confirmó el cierre de Next, PID ${processRef.pid}. Consulta ${logPath}`);
        }
      }
    }

    if (logStream) {
      logStream.write(`\n[next-stop] pid=${processRef.pid} exitCode=${processRef.exitCode} signal=${processRef.signalCode}\n`);
      processRef.stdout?.unpipe(logStream);
      processRef.stderr?.unpipe(logStream);
      await new Promise((resolve) => logStream.end(resolve));
    }

    if (fs.existsSync(pidPath)) fs.unlinkSync(pidPath);
    child = null;
    currentPort = null;
    childError = null;
    logStream = null;
  }

  const api = {
    async start() {
      if (child && child.exitCode === null) return api;
      prepareProject();
      measureSyncPhase("migrations", runMigrations);
      await startNextProcess();
      return api;
    },
    async restart() {
      if (!prepared) throw new Error("Inicia el servidor antes de reiniciarlo.");
      await stopNextProcess();
      measureSyncPhase("migrations", runMigrations);
      await startNextProcess();
      return api;
    },
    async close() {
      await stopNextProcess();
    },
    get url() {
      return currentPort ? `http://127.0.0.1:${currentPort}` : null;
    },
    get port() {
      return currentPort;
    },
    get processId() {
      return child?.pid ?? null;
    },
    runId,
    runDirectory,
    temporaryRunDirectory,
    projectDirectory,
    databasePath,
    logPath,
    startupPath,
  };

  return api;
}

module.exports = { createIsolatedAppServer };
