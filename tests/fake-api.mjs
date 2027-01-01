// A stand-in for Exwave: checks GitHub's signed message as Exwave does, says that "dev"
// follows this branch (except for the game 4444…), and takes functions and files.
import { createHash, createPublicKey, verify } from "node:crypto";
import { createServer } from "node:http";

const issuer = "https://token.actions.githubusercontent.com";
const { keys } = await (await fetch(`${issuer}/.well-known/jwks`)).json();
const DEV = "de000000-0000-4000-8000-000000000000";
const live = new Map([["gone", "sha256:gone"]]);

function refuse(token) {
  const [head, body, signature] = token.split(".");
  const part = (s) => JSON.parse(Buffer.from(s, "base64url"));
  const jwk = keys.find((k) => k.kid === part(head).kid);
  if (!jwk || !verify("RSA-SHA256", Buffer.from(`${head}.${body}`), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(signature, "base64url"))) return "signature";
  const c = part(body);
  if (c.iss !== issuer || c.aud !== "https://api.exwave.net") return "audience";
  if (c.exp * 1000 < Date.now()) return "expired";
  if (c.repository !== process.env.GITHUB_REPOSITORY) return "repository";
  console.log(`token ok: ${c.repository} ${c.ref} ${c.event_name} workflow=${c.job_workflow_ref} lives ${c.exp - c.iat}s`);
}

createServer((req, res) => {
  const chunks = [];
  req.on("data", (d) => chunks.push(d));
  req.on("end", () => {
    const answer = (status, body) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    const error = (status, code) => answer(status, { error: { code, message: code } });
    let why;
    try {
      why = refuse((req.headers.authorization ?? "").replace("Bearer ", ""));
    } catch (e) {
      why = e.message;
    }
    if (why) return console.log("refused:", why), error(401, "invalid_token");
    const [, , , platform, area, ...rest] = req.url.split("?")[0].split("/");
    if (area === "github") {
      if (rest.join("/") === "runs/finish") return res.writeHead(204).end();
      if (rest.join("/") === "runs/settings") {
        const sections = Object.keys(JSON.parse(Buffer.concat(chunks)));
        return answer(200, { changes: sections.map((section) => ({ section, text: `Apply [${section}]` })), notices: [], failures: [], waiting_for: null });
      }
      return answer(200, { environment: platform.startsWith("4444") ? null : { name: "dev", platform_id: DEV }, followed_branches: ["main"] });
    }
    // Everything goes to the environment that this server named, not to the game.
    if (platform !== DEV) return error(404, "platform_not_found");
    if (area === "assets") {
      if (rest[0] === "storage") return answer(200, { location: "eu", access_mode: "read_write", quota_bytes: 1, used_bytes: 0 });
      const body = JSON.parse(Buffer.concat(chunks));
      if (body.commit_version !== 7) return error(400, "commit_version");
      if (rest.at(-1) === "preview") {
        const files = { total: 1, added: 1, changed: 0, removed: 0 };
        return answer(200, { environment: "dev", changed: true, version: 7, live: null, files, to_send: { files: 0, bytes: 0 }, access: [], undoes: [], kept_live: null, warnings: [] });
      }
      return rest.join("/") === "deployments" ? answer(201, { id: "d", version: body.version }) : answer(200, { number: 7 });
    }
    if (req.method === "GET") {
      return answer(200, { data: [...live].map(([name, digest]) => ({ name, active_deployment: { id: name, version: 1, digest } })), next_cursor: null });
    }
    const digest = `sha256:${createHash("sha256").update(Buffer.concat(chunks)).digest("hex")}`;
    if (digest !== req.headers["x-exwave-bundle-digest"]) return error(400, "digest");
    live.set(req.url.split("/").at(-2), digest);
    answer(201, { id: "d", version: 1, active: true });
  });
}).listen(8099, () => console.log("ready"));
