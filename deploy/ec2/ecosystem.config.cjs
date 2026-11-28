const path = require("node:path");

const backend = path.resolve(__dirname, "../../backend");

module.exports = {
  apps: [{
    name: "zenoxi-api",
    cwd: backend,
    script: ".venv/bin/uvicorn",
    interpreter: "none",
    args: "app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers --no-access-log --log-level info",
    instances: 1,
    exec_mode: "fork",
  }],
};
