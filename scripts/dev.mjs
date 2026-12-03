import {spawn} from "node:child_process";

const servers = [
  spawn(".venv/bin/python", ["-u", "apps/backend/manage.py", "runserver", "127.0.0.1:8000", "--noreload"], {stdio: "inherit"}),
  spawn("vite", [], {cwd: "apps/web", stdio: "inherit"}),
];

function stop(exitCode) {
  if (process.exitCode !== undefined) return;
  process.exitCode = exitCode;
  for (const server of servers) server.kill();
}

process.on("SIGINT", () => stop(130));
process.on("SIGTERM", () => stop(143));

for (const server of servers) {
  server.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  server.on("exit", (code) => stop(code ?? 1));
}
