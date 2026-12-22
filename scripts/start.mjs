import { spawn, spawnSync } from "node:child_process";
import {
  lstatSync,
  linkSync,
  mkdtempSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFile } from "node:process";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const prisma = resolve(
  dirname(require.resolve("prisma/package.json")),
  "build/index.js",
);
const next = require.resolve("next/dist/bin/next");

function stat(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function databasePath() {
  const url = process.env.DATABASE_URL || "file:./dev.db";
  if (!url.startsWith("file:") || !url.slice(5) || /[?#]/.test(url)) {
    throw new Error(
      "DATABASE_URL must be a SQLite file: path without query parameters.",
    );
  }
  const path = url.slice(5);
  const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
  const onRailway =
    mount ||
    process.env.RAILWAY_PROJECT_ID ||
    process.env.RAILWAY_ENVIRONMENT_ID;
  if (!onRailway) return resolve(root, "prisma", path);
  if (!mount || !isAbsolute(mount)) {
    throw new Error(
      "Attach a Railway volume before starting Tarazino (mount it at /data).",
    );
  }
  const volume = realpathSync(mount);
  if (!stat(volume)?.isDirectory() || volume === sep) {
    throw new Error("Railway volume mount must be a dedicated directory.");
  }
  const requested = resolve(volume, path);
  const parent = realpathSync(dirname(requested));
  const fromVolume = relative(volume, parent);
  if (
    fromVolume === ".." ||
    fromVolume.startsWith(`..${sep}`) ||
    isAbsolute(fromVolume)
  ) {
    throw new Error(
      "The SQLite database must be stored inside the Railway volume.",
    );
  }
  return resolve(parent, relative(dirname(requested), requested));
}

function runPrisma(args, database) {
  const result = spawnSync(process.execPath, [prisma, ...args], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: `file:${database}` },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Prisma ${args.join(" ")} failed.`);
}

function prepare(database) {
  const existing = stat(database);
  if (existing) {
    if (!existing.isFile() || existing.size === 0) {
      throw new Error(
        "The existing database is not a nonempty regular file; check the backup and database path.",
      );
    }
    runPrisma(["migrate", "deploy"], database);
    return;
  }
  if (process.env.TARAZINO_REQUIRE_EXISTING_DB === "true") {
    throw new Error(
      "The expected SQLite database is missing. Restore it to the volume before starting.",
    );
  }
  if (["-wal", "-shm", "-journal"].some((suffix) => stat(database + suffix))) {
    throw new Error(
      "SQLite sidecar files exist without the main database. Recover the database before starting.",
    );
  }

  // Prepare beside the destination. Publish only a migrated and seeded database,
  // and never replace a file restored or created by another process in the meantime.
  const stage = mkdtempSync(resolve(dirname(database), ".tarazino-init-"));
  const staged = resolve(stage, "bootstrap.db");
  try {
    runPrisma(["migrate", "deploy"], staged);
    runPrisma(
      [
        "db",
        "seed",
        ...(process.env.TARAZINO_SEED_DEMO === "false"
          ? ["--", "--empty"]
          : []),
      ],
      staged,
    );
    if (["-wal", "-journal"].some((suffix) => stat(staged + suffix)?.size)) {
      throw new Error(
        "SQLite initialization left an uncheckpointed journal; no database was published.",
      );
    }
    linkSync(staged, database);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

try {
  if (stat(resolve(root, ".env"))) loadEnvFile(resolve(root, ".env"));
  const database = databasePath();
  prepare(database);
  const server = spawn(
    process.execPath,
    [next, "start", "--hostname", "0.0.0.0"],
    {
      cwd: root,
      env: { ...process.env, DATABASE_URL: `file:${database}` },
      stdio: "inherit",
    },
  );
  const stop = (signal) => server.kill(signal);
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  server.on("error", (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  server.on("exit", (code, signal) => {
    process.removeListener("SIGTERM", stop);
    process.removeListener("SIGINT", stop);
    process.exitCode = code ?? (signal === "SIGINT" ? 130 : 143);
  });
} catch (error) {
  console.error(`Tarazino startup: ${error.message}`);
  process.exitCode = 1;
}
