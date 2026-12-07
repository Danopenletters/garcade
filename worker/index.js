// G's Arcade Worker: accounts, coins, G's Pass, Stripe payments and game gating.
// Static files come from ./public (env.ASSETS). Everything under /api/* and /games/* runs through here first.
import { DurableObject } from "cloudflare:workers";

const FREE_PER_DAY = 3;
const FREE_GAMES = ["bedtime-chalk-guy"];          // play without a coin
const PAID_GAMES = ["six-elements", "zombie-snipe", "cat-dash", "jumpy-jumpy"];
const PRODUCTS = {
  coins:      { name: "G's Arcade coin bag (20 coins)", amount: 199, mode: "payment" },
  pass_month: { name: "G's Pass (monthly)",             amount: 399, mode: "subscription", interval: "month" },
  pass_year:  { name: "G's Pass (yearly)",              amount: 2900, mode: "subscription", interval: "year" },
};
const SESSION_DAYS = 30;
const PLAY_HOURS = 6;

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rand = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const ukDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) { // constant-time string compare
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
}
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}

// ---------- the accounts database (one SQLite-backed Durable Object) ----------
export class Accounts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, pw TEXT, salt TEXT,
      coins INTEGER DEFAULT 0, free_left INTEGER DEFAULT ${FREE_PER_DAY}, free_day TEXT, customer TEXT, sub_id TEXT, sub_status TEXT, sub_plan TEXT, created INTEGER);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, user_id INTEGER, exp INTEGER);
      CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, at INTEGER);
      CREATE TABLE IF NOT EXISTS fails(email TEXT PRIMARY KEY, n INTEGER, until INTEGER);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  secret() { // signing key for play and guest cookies, made once and kept here
    let r = this.one("SELECT v FROM meta WHERE k='secret'");
    if (!r) { r = { v: rand() }; this.sql.exec("INSERT INTO meta(k,v) VALUES('secret',?)", r.v); }
    return r.v;
  }
  view(u) {
    if (!u) return null;
    if (u.free_day !== ukDay()) { this.sql.exec("UPDATE users SET free_left=?, free_day=? WHERE id=?", FREE_PER_DAY, ukDay(), u.id); u.free_left = FREE_PER_DAY; }
    const pass = u.sub_status === "active" || u.sub_status === "trialing";
    return { email: u.email, coins: u.coins, free: u.free_left, pass, plan: pass ? u.sub_plan : null, canManage: !!u.customer };
  }
  async signup(email, pw) {
    if (this.one("SELECT id FROM users WHERE email=?", email)) return { error: "There's already an account with that email. Try signing in." };
    const salt = rand(16), h = await hashPw(pw, salt);
    this.sql.exec("INSERT INTO users(email,pw,salt,free_day,created) VALUES(?,?,?,?,?)", email, h, salt, ukDay(), Date.now());
    return this.newSession(this.one("SELECT id FROM users WHERE email=?", email).id);
  }
  async signin(email, pw) {
    const f = this.one("SELECT n,until FROM fails WHERE email=?", email);
    if (f && f.until > Date.now()) return { error: "Too many tries. Wait 15 minutes and try again." };
    const u = this.one("SELECT id,pw,salt FROM users WHERE email=?", email);
    const ok = u && same(await hashPw(pw, u.salt), u.pw);
    if (!ok) {
      const n = (f ? f.n : 0) + 1;
      this.sql.exec("INSERT OR REPLACE INTO fails(email,n,until) VALUES(?,?,?)", email, n >= 10 ? 0 : n, n >= 10 ? Date.now() + 15 * 60e3 : 0);
      return { error: "That email and password don't match." };
    }
    this.sql.exec("DELETE FROM fails WHERE email=?", email);
    return this.newSession(u.id);
  }
  async newSession(userId) {
    const token = rand(), exp = Date.now() + SESSION_DAYS * 864e5;
    this.sql.exec("INSERT INTO sessions(hash,user_id,exp) VALUES(?,?,?)", await sha(token), userId, exp);
    this.sql.exec("DELETE FROM sessions WHERE exp<?", Date.now());
    return { token };
  }
  async user(token) {
    if (!token) return null;
    const s = this.one("SELECT user_id,exp FROM sessions WHERE hash=?", await sha(token));
    if (!s || s.exp < Date.now()) return null;
    return this.one("SELECT * FROM users WHERE id=?", s.user_id);
  }
  async me(token) { return this.view(await this.user(token)); }
  async signout(token) { if (token) this.sql.exec("DELETE FROM sessions WHERE hash=?", await sha(token)); return {}; }
  async userId(token) { const u = await this.user(token); return u ? { id: u.id, email: u.email, customer: u.customer } : null; }

  // spend a play: pass = free, then today's free coins, then bought coins
  async spend(token, guestCookie) {
    const u = await this.user(token);
    if (u) {
      const v = this.view(u);
      if (v.pass) return { ok: true, me: v };
      if (v.free > 0) this.sql.exec("UPDATE users SET free_left=free_left-1 WHERE id=?", u.id);
      else if (v.coins > 0) this.sql.exec("UPDATE users SET coins=coins-1 WHERE id=?", u.id);
      else return { ok: false, reason: "coins", me: v };
      return { ok: true, me: this.view(this.one("SELECT * FROM users WHERE id=?", u.id)) };
    }
    // guests: 3 free plays a day, counted in a signed cookie
    const key = this.secret(), day = ukDay();
    let used = 0;
    if (guestCookie) { const [d, n, sig] = guestCookie.split("."); if (d === day && same(sig, await hmac(key, d + "." + n))) used = +n || 0; }
    if (used >= FREE_PER_DAY) return { ok: false, reason: "guest" };
    used++;
    return { ok: true, guest: `${day}.${used}.${await hmac(key, day + "." + used)}`, guestLeft: FREE_PER_DAY - used };
  }
  async playToken(game) { const exp = Date.now() + PLAY_HOURS * 36e5; return `${game}.${exp}.${await hmac(this.secret(), game + "." + exp)}`; }
  async checkPlay(cookie, game, token) {
    if (cookie) { const [g, exp, sig] = cookie.split("."); if (g === game && +exp > Date.now() && same(sig, await hmac(this.secret(), g + "." + exp))) return true; }
    const u = await this.user(token); return !!(u && this.view(u).pass);
  }

  // Stripe webhook results (each event handled once)
  stripeEvent(ev) {
    if (this.one("SELECT id FROM events WHERE id=?", ev.id)) return { dup: true };
    this.sql.exec("INSERT INTO events(id,at) VALUES(?,?)", ev.id, Date.now());
    const o = ev.data.object;
    if (ev.type === "checkout.session.completed") {
      const uid = +(o.metadata && o.metadata.user_id), kind = o.metadata && o.metadata.kind;
      if (!uid) return {};
      if (o.customer) this.sql.exec("UPDATE users SET customer=? WHERE id=?", o.customer, uid);
      if (kind === "coins" && o.payment_status === "paid") this.sql.exec("UPDATE users SET coins=coins+20 WHERE id=?", uid);
      if (kind && kind.startsWith("pass") && o.subscription) this.sql.exec("UPDATE users SET sub_id=?, sub_status='active', sub_plan=? WHERE id=?", o.subscription, kind, uid);
    }
    if (ev.type === "customer.subscription.updated" || ev.type === "customer.subscription.deleted") {
      this.sql.exec("UPDATE users SET sub_status=? WHERE sub_id=?", ev.type.endsWith("deleted") ? "canceled" : o.status, o.id);
    }
    return {};
  }
}

// ---------- HTTP ----------
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const cookies = (req) => Object.fromEntries((req.headers.get("cookie") || "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const setCookie = (name, value, maxAge) => `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const okEmail = (e) => typeof e === "string" && e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

async function stripe(env, path, params) {
  const body = new URLSearchParams(params);
  const r = await fetch("https://api.stripe.com/v1/" + path, { method: "POST", headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY, "content-type": "application/x-www-form-urlencoded" }, body });
  const d = await r.json();
  if (!r.ok) throw new Error((d.error && d.error.message) || "Stripe error");
  return d;
}
async function verifyStripe(env, req, raw) {
  const sig = req.headers.get("stripe-signature") || "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=")).filter((p) => p.length === 2 && p[0] === "t"));
  const v1 = sig.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const t = +parts.t;
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expect = await hmac(env.STRIPE_WEBHOOK_SECRET, `${t}.${raw}`);
  return v1.some((s) => same(s, expect));
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    const db = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main"));
    const c = cookies(req), token = c.gsid;

    // games: paid games need a play ticket (or a G's Pass); pictures are always allowed
    if (path.startsWith("/games/")) {
      const game = path.split("/")[2];
      if (FREE_GAMES.includes(game) || /\.(jpe?g|png|webp|gif|svg)$/i.test(path) || !PAID_GAMES.includes(game)) return env.ASSETS.fetch(req);
      if (await db.checkPlay(c.gplay, game, token)) return env.ASSETS.fetch(req);
      return Response.redirect(url.origin + "/#games", 302);
    }
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);

    // simple CSRF guard: writes must come from this site as JSON
    if (req.method === "POST" && path !== "/api/stripe-webhook") {
      if (req.headers.get("origin") !== url.origin || !(req.headers.get("content-type") || "").includes("application/json")) return json({ error: "Bad request" }, 403);
    }
    const body = req.method === "POST" && path !== "/api/stripe-webhook" ? await req.json().catch(() => ({})) : {};
    const payOn = !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);

    try {
      if (path === "/api/me") return json({ me: await db.me(token), payments: payOn });

      if (path === "/api/signup" || path === "/api/signin") {
        const email = String(body.email || "").trim().toLowerCase(), pw = String(body.password || "");
        if (!okEmail(email)) return json({ error: "Please enter a real email address." }, 400);
        if (path === "/api/signup") {
          if (pw.length < 8) return json({ error: "Use at least 8 characters for the password." }, 400);
          if (!body.adult) return json({ error: "Accounts are for grown-ups. Please tick the box." }, 400);
        }
        const r = path === "/api/signup" ? await db.signup(email, pw.slice(0, 200)) : await db.signin(email, pw.slice(0, 200));
        if (r.error) return json(r, 400);
        return json({ me: await db.me(r.token) }, 200, { "set-cookie": setCookie("gsid", r.token, SESSION_DAYS * 86400) });
      }
      if (path === "/api/signout") { await db.signout(token); return json({ ok: true }, 200, { "set-cookie": setCookie("gsid", "", 0) }); }

      if (path === "/api/play" && req.method === "POST") {
        const game = String(body.game || "");
        if (FREE_GAMES.includes(game)) return json({ ok: true });
        if (!PAID_GAMES.includes(game)) return json({ error: "Unknown game" }, 404);
        const r = await db.spend(token, c.gguest);
        if (!r.ok) return json({ ok: false, reason: r.reason, me: r.me || null }, 402);
        const h = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
        h.append("set-cookie", setCookie("gplay", await db.playToken(game), PLAY_HOURS * 3600));
        if (r.guest) h.append("set-cookie", setCookie("gguest", r.guest, 2 * 86400));
        return new Response(JSON.stringify({ ok: true, me: r.me || null, guestLeft: r.guestLeft }), { headers: h });
      }

      if (path === "/api/checkout" && req.method === "POST") {
        const p = PRODUCTS[body.kind];
        if (!p) return json({ error: "Unknown item" }, 400);
        if (!payOn) return json({ error: "Payments aren't switched on yet." }, 503);
        const u = await db.userId(token);
        if (!u) return json({ error: "signin" }, 401);
        const params = {
          mode: p.mode, success_url: url.origin + "/?paid=1#top", cancel_url: url.origin + "/#passes",
          client_reference_id: String(u.id), "metadata[user_id]": String(u.id), "metadata[kind]": body.kind,
          "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "gbp",
          "line_items[0][price_data][unit_amount]": String(p.amount), "line_items[0][price_data][product_data][name]": p.name,
        };
        if (u.customer) params.customer = u.customer; else params.customer_email = u.email;
        if (p.mode === "payment" && !u.customer) params.customer_creation = "always";
        if (p.interval) { params["line_items[0][price_data][recurring][interval]"] = p.interval; params["subscription_data[metadata][user_id]"] = String(u.id); }
        const s = await stripe(env, "checkout/sessions", params);
        return json({ url: s.url });
      }

      if (path === "/api/portal" && req.method === "POST") {
        const u = await db.userId(token);
        if (!u || !u.customer || !payOn) return json({ error: "No billing account yet." }, 400);
        const s = await stripe(env, "billing_portal/sessions", { customer: u.customer, return_url: url.origin + "/#passes" });
        return json({ url: s.url });
      }

      if (path === "/api/stripe-webhook" && req.method === "POST") {
        if (!payOn) return json({ error: "off" }, 503);
        const raw = await req.text();
        if (!(await verifyStripe(env, req, raw))) return json({ error: "bad signature" }, 400);
        await db.stripeEvent(JSON.parse(raw));
        return json({ received: true });
      }
      return json({ error: "Not found" }, 404);
    } catch (e) {
      return json({ error: e.message || "Something went wrong" }, 500);
    }
  },
};
