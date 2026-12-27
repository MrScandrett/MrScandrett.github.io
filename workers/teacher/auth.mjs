const decode = part => Uint8Array.from(atob(part.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
const parse = part => JSON.parse(new TextDecoder().decode(decode(part)));
let cached;
export async function authorized(req, env, get = fetch) {
  // Only fixed stage names may reach Worker logs. Never log claims, tokens or exceptions.
  let stage = "configuration";
  const deny = () => {
    if (env.AUTH_DIAGNOSTICS === "on") console.warn("Teacher authentication denied", stage);
    return false;
  };
  try {
    const { ACCESS_ISSUER: issuer, ACCESS_AUD: aud, OWNER_EMAIL: owner } = env;
    const token = req.headers.get("Cf-Access-Jwt-Assertion");
    if (!owner || !aud ||
        !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)) return deny();
    stage = "assertion";
    if (!token || token.length > 16384) return deny();
    stage = "format";
    const parts = token.split(".");
    if (parts.length !== 3 || !parts.every(p => /^[\w-]+$/.test(p))) return deny();
    const [head, body, signature] = parts;
    const { kid, alg } = parse(head);
    const claims = parse(body);
    const now = Date.now() / 1000;
    stage = "issuer";
    if (alg !== "RS256" || !kid || claims.iss !== issuer) return deny();
    stage = "audience";
    if (![claims.aud].flat().includes(aud)) return deny();
    stage = "identity";
    if (claims.type !== "app" || !claims.sub || claims.email?.toLowerCase() !== owner.toLowerCase()) return deny();
    stage = "time";
    if (!Number.isFinite(claims.exp) || claims.exp <= now || !Number.isFinite(claims.iat) ||
        claims.iat > now + 30 || (claims.nbf !== undefined && !(Number.isFinite(claims.nbf) && claims.nbf <= now))) return deny();
    if (cached?.issuer !== issuer || cached.until <= now) {
      stage = "key-fetch";
      const res = await get(issuer + "/cdn-cgi/access/certs", { redirect: "manual", signal: AbortSignal.timeout(4000) });
      if (!res.ok) return deny();
      cached = { issuer, until: now + 300, keys: (await res.json()).keys };
    }
    stage = "key-selection";
    const jwk = cached.keys.find(k => k.kid === kid && k.kty === "RSA");
    if (!jwk) return deny();
    stage = "key-import";
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    stage = "signature";
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decode(signature), new TextEncoder().encode(head + "." + body));
    return valid || deny();
  } catch { return deny(); }
}
