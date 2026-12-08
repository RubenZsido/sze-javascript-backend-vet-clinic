import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "src", "infrastructure", "email", "templates");
const destination = path.join(root, "dist", "src", "infrastructure", "email", "templates");

// Templates land in a later step; a missing folder is not a build failure.
if (!existsSync(source)) process.exit(0);

mkdirSync(path.dirname(destination), { recursive: true });
cpSync(source, destination, { recursive: true });