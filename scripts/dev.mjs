import { spawn } from "node:child_process";

const isWin = process.platform === "win32";

const services = [
  {
    name: "FRONTEND",
    color: "\x1b[36m", // Cyan
    command: "npm",
    args: ["--prefix", "frontend", "run", "dev"],
  },
  {
    name: "BACKEND",
    color: "\x1b[32m", // Green
    command: "npm",
    args: ["--prefix", "backend", "run", "start:dev"],
  },
  {
    name: "AGENTATION",
    color: "\x1b[35m", // Magenta
    command: "npx",
    args: ["-y", "agentation-mcp", "server"],
  },
];

const reset = "\x1b[0m";
const children = [];

function prefixLines(name, color, stream, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`${color}[${name}]${reset} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) {
      target.write(`${color}[${name}]${reset} ${buffer}\n`);
    }
  });
}

console.log("\x1b[1mStarting Majstruj stack (Frontend + Backend + Agentation)...\x1b[0m\n");

for (const svc of services) {
  const child = spawn(svc.command, svc.args, {
    shell: isWin,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
  });

  prefixLines(svc.name, svc.color, child.stdout, process.stdout);
  prefixLines(svc.name, svc.color, child.stderr, process.stderr);

  child.on("exit", (code) => {
    console.log(`${svc.color}[${svc.name}]${reset} exited with code ${code}`);
  });

  children.push(child);
}

function shutdown() {
  for (const child of children) {
    try {
      child.kill();
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

