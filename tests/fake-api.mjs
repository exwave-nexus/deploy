// A stand-in for the Functions API: checks GitHub's signed message as Exwave does, keeps
// the digests, and answers 409 when a file named "paused" exists. Never talks to Exwave.
import { createHash, createPublicKey, verify } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";

const issuer = "https://token.actions.githubusercontent.com";
const { keys } = await (await fetch(`${issuer}/.well-known/jwks`)).json();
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
    if (existsSync(`${process.env.RUNNER_TEMP}/paused`)) return error(409, "github_deploys_paused");
    if (req.method === "GET") {
      return answer(200, { data: [...live].map(([name, digest]) => ({ name, active_deployment: { id: name, version: 1, digest } })), next_cursor: null });
    }
    const digest = `sha256:${createHash("sha256").update(Buffer.concat(chunks)).digest("hex")}`;
    if (digest !== req.headers["x-exwave-bundle-digest"]) return error(400, "digest");
    live.set(req.url.split("/").at(-2), digest);
    answer(201, { id: "d", version: 1, active: true });
  });
}).listen(8099, () => console.log("ready"));
