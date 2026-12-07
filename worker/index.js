// Grey Arcade Worker: accounts, coins, Grey Pass, Stripe payments and game gating.
// Static files come from ./public (env.ASSETS). Everything under /api/* and /games/* runs through here first.
import { DurableObject } from "cloudflare:workers";
import BADGES from "../public/badges.json";

const FREE_PER_DAY = 3;
const FREE_GAMES = ["bedtime-chalk-guy"];          // play without a coin
const PAID_GAMES = ["six-elements", "zombie-snipe", "cat-dash", "gone-fishing", "stick-fight", "jumpy-jumpy"];
// every game an admin can switch on or off in the admin panel (switched-off games only open for testers and admins)
const GAME_NAMES = { "jumpy-jumpy": "Jumpy Jumpy On Tour", "stick-fight": "Stick Fight", "six-elements": "Six Elements", "zombie-snipe": "Zombie Snipe", "cat-dash": "Chalk Guy Cat Dash", "gone-fishing": "Gone Fishing", "bedtime-chalk-guy": "Bedtime Chalk Guy" };
const ALL_GAMES = Object.keys(GAME_NAMES);
const PRODUCTS = {
  coins:      { name: "Grey Arcade coin bag (20 coins)", amount: 199, mode: "payment" },
  pass_month: { name: "Grey Pass (monthly)",             amount: 399, mode: "subscription", interval: "month" },
  pass_year:  { name: "Grey Pass (yearly)",              amount: 2900, mode: "subscription", interval: "year" },
};
// Tee shop: prices are set here, never trusted from the browser
const TEES = { gorilla: "Grey Arcade Monkey", jumpy: "Jumpy Jumpy On Tour", crew: "The Crew", crest: "Fox Coin", vs: "Cat vs Shark", bear: "Bear Mode", dog: "Player 2", chalk: "Chalk Guy", coons: "Maine Coon Chaos" };
const SIZES = ["Kids 3–4", "Kids 5–6", "Kids 7–8", "Kids 9–11", "Kids 12–13", "Adult S", "Adult M", "Adult L", "Adult XL"];
const teePrice = (size) => (size.startsWith("Kids") ? 1600 : 2000);
const SHIPPING = 395, FREE_SHIP_FROM = 3500, PASS_DISCOUNT = 0.1;
// Prize Zone: tickets are earned by playing (1 a minute, double with a Grey Pass) and spent on the Egg Grabber
const TICKET_DAILY_CAP = 60, TICK_GAP_MS = 55000, GRAB_COST = 10;
const RARITY_ODDS = [["common", 55], ["rare", 27], ["epic", 14], ["legendary", 4]];
const DUPE_REFUND = { common: 2, rare: 3, epic: 5, legendary: 8 };
const BY_RARITY = Object.fromEntries(RARITY_ODDS.map(([r]) => [r, BADGES.filter((b) => b.r === r)]));
const randInt = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const ROLES = ["player", "tester", "admin"]; // testers and admins: unlimited plays and free grabs; admins: admin panel
const HOME = "greyarcade.co.uk";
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
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS admin_log(at INTEGER, admin TEXT, target TEXT, action TEXT, detail TEXT);
      CREATE TABLE IF NOT EXISTS badges(user_id INTEGER, badge_id INTEGER, n INTEGER DEFAULT 1, first_at INTEGER, PRIMARY KEY(user_id, badge_id));
      CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, user_id INTEGER, items TEXT, subtotal INTEGER, discount INTEGER, shipping INTEGER, total INTEGER,
        status TEXT, email TEXT, name TEXT, address TEXT, session TEXT, created INTEGER, paid INTEGER, sent INTEGER);`);
    this.migrate();
  }
  migrate() {
    for (const col of ["tickets INTEGER DEFAULT 0", "nick TEXT", "shown INTEGER", "last_tick INTEGER DEFAULT 0", "tick_day TEXT", "tick_today INTEGER DEFAULT 0", "grabs INTEGER DEFAULT 0", "role TEXT DEFAULT 'player'", "comp_pass INTEGER DEFAULT 0"]) {
      try { this.sql.exec("ALTER TABLE users ADD COLUMN " + col); } catch (e) { /* already there */ }
    }
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  secret() { // signing key for play and guest cookies, made once and kept here
    let r = this.one("SELECT v FROM meta WHERE k='secret'");
    if (!r) { r = { v: rand() }; this.sql.exec("INSERT INTO meta(k,v) VALUES('secret',?)", r.v); }
    return r.v;
  }
  owners() { return String(this.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean); }
  roleOf(u) { return this.owners().includes(u.email) ? "admin" : (ROLES.includes(u.role) ? u.role : "player"); }
  view(u) {
    if (!u) return null;
    if (u.free_day !== ukDay()) { this.sql.exec("UPDATE users SET free_left=?, free_day=? WHERE id=?", FREE_PER_DAY, ukDay(), u.id); u.free_left = FREE_PER_DAY; }
    const pass = u.sub_status === "active" || u.sub_status === "trialing" || !!u.comp_pass;
    const role = this.roleOf(u), unlimited = role !== "player";
    const earned = u.tick_day === ukDay() ? u.tick_today || 0 : 0;
    const owned = this.one("SELECT COUNT(*) AS c FROM badges WHERE user_id=?", u.id).c;
    return { email: u.email, coins: u.coins, free: u.free_left, pass, plan: pass ? u.sub_plan : null, canManage: !!u.customer,
      tickets: u.tickets || 0, nick: u.nick || null, shown: u.shown || null, owned, earnedToday: earned, earnCap: TICKET_DAILY_CAP * (pass ? 2 : 1), role, unlimited, admin: role === "admin" };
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
  async userId(token) { const u = await this.user(token); return u ? { id: u.id, email: u.email, customer: u.customer, pass: this.view(u).pass } : null; }

  // spend a play: pass = free, then today's free coins, then bought coins
  async spend(token, guestCookie) {
    const u = await this.user(token);
    if (u) {
      const v = this.view(u);
      if (v.pass || v.unlimited) return { ok: true, me: v };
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
  // ---- Prize Zone ----
  async tick(token, playCookie, game) {
    const u = await this.user(token);
    if (!u) return { error: "signin" };
    const v = this.view(u);
    if (!(await this.checkPlay(playCookie, game, token))) return { error: "Not playing" };
    const now = Date.now(), day = ukDay();
    const today = u.tick_day === day ? u.tick_today || 0 : 0;
    const per = v.pass ? 2 : 1, cap = TICKET_DAILY_CAP * per;
    const gap = this.env.DEV_TICK_GAP_MS ? +this.env.DEV_TICK_GAP_MS : TICK_GAP_MS; // DEV_TICK_GAP_MS: local testing only
    if (now - (u.last_tick || 0) < gap) return { ok: false, wait: true, me: v };
    if (today >= cap) { this.sql.exec("UPDATE users SET last_tick=?, tick_day=?, tick_today=? WHERE id=?", now, day, today, u.id); return { ok: false, capped: true, me: v }; }
    const add = Math.min(per, cap - today);
    this.sql.exec("UPDATE users SET tickets=tickets+?, last_tick=?, tick_day=?, tick_today=? WHERE id=?", add, now, day, today + add, u.id);
    return { ok: true, added: add, me: this.view(this.one("SELECT * FROM users WHERE id=?", u.id)) };
  }
  async grab(token) {
    const u = await this.user(token);
    if (!u) return { error: "signin" };
    const cost = this.view(u).unlimited ? 0 : GRAB_COST; // testers and admins grab for free
    if ((u.tickets || 0) < cost) return { error: "tickets", me: this.view(u) };
    let roll = randInt(100), rarity = "common";
    for (const [r, w] of RARITY_ODDS) { if (roll < w) { rarity = r; break; } roll -= w; }
    const pool = BY_RARITY[rarity], badge = pool[randInt(pool.length)];
    const had = this.one("SELECT n FROM badges WHERE user_id=? AND badge_id=?", u.id, badge.id);
    const refund = had ? DUPE_REFUND[rarity] : 0;
    this.sql.exec("UPDATE users SET tickets=tickets-?+?, grabs=grabs+1 WHERE id=?", cost, refund, u.id);
    if (had) this.sql.exec("UPDATE badges SET n=n+1 WHERE user_id=? AND badge_id=?", u.id, badge.id);
    else this.sql.exec("INSERT INTO badges(user_id,badge_id,n,first_at) VALUES(?,?,1,?)", u.id, badge.id, Date.now());
    if (!had && !u.shown) this.sql.exec("UPDATE users SET shown=? WHERE id=?", badge.id, u.id);
    return { ok: true, badge: badge.id, rarity, isNew: !had, refund, me: this.view(this.one("SELECT * FROM users WHERE id=?", u.id)) };
  }
  async collection(token) {
    const u = await this.user(token);
    if (!u) return { error: "signin" };
    const rows = this.sql.exec("SELECT badge_id AS id, n FROM badges WHERE user_id=?", u.id).toArray();
    return { badges: rows, me: this.view(u) };
  }
  async profile(token, nick, shown) {
    const u = await this.user(token);
    if (!u) return { error: "signin" };
    if (shown !== undefined && shown !== null && !this.one("SELECT n FROM badges WHERE user_id=? AND badge_id=?", u.id, shown)) return { error: "You haven't collected that badge yet." };
    if (nick !== undefined) this.sql.exec("UPDATE users SET nick=? WHERE id=?", nick, u.id);
    if (shown !== undefined) this.sql.exec("UPDATE users SET shown=? WHERE id=?", shown, u.id);
    return { me: this.view(this.one("SELECT * FROM users WHERE id=?", u.id)) };
  }
  async playToken(game) { const exp = Date.now() + PLAY_HOURS * 36e5; return `${game}.${exp}.${await hmac(this.secret(), game + "." + exp)}`; }
  async checkPlay(cookie, game, token) {
    if (cookie) { const [g, exp, sig] = cookie.split("."); if (g === game && +exp > Date.now() && same(sig, await hmac(this.secret(), g + "." + exp))) return true; }
    const u = await this.user(token); if (!u) return false; const v = this.view(u); return v.pass || v.unlimited;
  }

  // ---- games switched on or off by admins ----
  offGames() { const r = this.one("SELECT v FROM meta WHERE k='off_games'"); try { return r ? JSON.parse(r.v).filter((g) => ALL_GAMES.includes(g)) : []; } catch (e) { return []; } }
  gamesView() { const off = this.offGames(); return ALL_GAMES.map((id) => ({ id, name: GAME_NAMES[id], on: !off.includes(id) })); }
  async gameOpen(game, token) { if (!this.offGames().includes(game)) return true; const u = await this.user(token); return !!(u && this.view(u).unlimited); }

  // ---- admin panel ----
  async admin(token, op, a = {}) {
    const me = await this.user(token);
    if (!me || this.roleOf(me) !== "admin") return { error: "forbidden" };
    const owners = this.owners();
    const log = (target, action, detail = "") => this.sql.exec("INSERT INTO admin_log(at,admin,target,action,detail) VALUES(?,?,?,?,?)", Date.now(), me.email, target, action, String(detail));
    const row = (u) => ({ id: u.id, email: u.email, nick: u.nick || null, role: this.roleOf(u), owner: owners.includes(u.email),
      coins: u.coins || 0, tickets: u.tickets || 0, grabs: u.grabs || 0, pass: u.sub_status === "active" || u.sub_status === "trialing" || !!u.comp_pass,
      paidPass: u.sub_status === "active" || u.sub_status === "trialing", compPass: !!u.comp_pass, created: u.created,
      badges: this.one("SELECT COUNT(*) AS c FROM badges WHERE user_id=?", u.id).c,
      lastSeen: (this.one("SELECT MAX(exp) AS e FROM sessions WHERE user_id=?", u.id).e || 0) - SESSION_DAYS * 864e5 });
    if (op === "list") {
      const q = "%" + String(a.q || "").toLowerCase().replace(/[%_]/g, "") + "%";
      const users = this.sql.exec("SELECT * FROM users WHERE lower(email) LIKE ? OR lower(ifnull(nick,'')) LIKE ? ORDER BY created DESC LIMIT 300", q, q).toArray().map(row);
      const st = (sql) => this.one(sql).c;
      const stats = { users: st("SELECT COUNT(*) AS c FROM users"), testers: st("SELECT COUNT(*) AS c FROM users WHERE role='tester'"),
        admins: st("SELECT COUNT(*) AS c FROM users WHERE role='admin'") , passes: st("SELECT COUNT(*) AS c FROM users WHERE sub_status IN ('active','trialing')"),
        comps: st("SELECT COUNT(*) AS c FROM users WHERE comp_pass=1"), grabs: st("SELECT ifnull(SUM(grabs),0) AS c FROM users") };
      const logs = this.sql.exec("SELECT * FROM admin_log ORDER BY at DESC LIMIT 40").toArray();
      return { users, stats, logs, meEmail: me.email, games: this.gamesView() };
    }
    if (op === "create") {
      const email = String(a.email || "").trim().toLowerCase(), pw = String(a.password || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: "Enter a real email address." };
      if (pw.length < 8) return { error: "Use at least 8 characters for the password." };
      if (this.one("SELECT id FROM users WHERE email=?", email)) return { error: "There's already an account with that email." };
      const role = ROLES.includes(a.role) ? a.role : "player";
      const salt = rand(16), h = await hashPw(pw.slice(0, 200), salt);
      this.sql.exec("INSERT INTO users(email,pw,salt,free_day,created,role) VALUES(?,?,?,?,?,?)", email, h, salt, ukDay(), Date.now(), role);
      log(email, "create", role);
      return { ok: true };
    }
    if (op === "games") {
      const game = String(a.game || "");
      if (!ALL_GAMES.includes(game)) return { error: "Unknown game." };
      const off = new Set(this.offGames()); if (a.on) off.delete(game); else off.add(game);
      this.sql.exec("INSERT INTO meta(k,v) VALUES('off_games',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", JSON.stringify([...off]));
      log(GAME_NAMES[game], a.on ? "switch game on" : "switch game off");
      return { ok: true, games: this.gamesView() };
    }
    const u = this.one("SELECT * FROM users WHERE id=?", parseInt(a.id, 10) || 0);
    if (!u) return { error: "That account doesn't exist any more." };
    const isOwner = owners.includes(u.email), self = u.id === me.id;
    if (op === "role") {
      if (!ROLES.includes(a.role)) return { error: "Unknown role." };
      if (isOwner) return { error: "The shop owner is always an admin." };
      if (self && a.role !== "admin") return { error: "You can't remove your own admin access." };
      this.sql.exec("UPDATE users SET role=? WHERE id=?", a.role, u.id); log(u.email, "role", a.role);
    } else if (op === "give") {
      const n = Math.max(-100000, Math.min(100000, parseInt(a.n, 10) || 0)), what = a.what === "coins" ? "coins" : "tickets";
      if (!n) return { error: "Enter a number." };
      this.sql.exec(`UPDATE users SET ${what}=MAX(0,ifnull(${what},0)+?) WHERE id=?`, n, u.id); log(u.email, "give " + what, n);
    } else if (op === "comp") {
      this.sql.exec("UPDATE users SET comp_pass=? WHERE id=?", a.on ? 1 : 0, u.id); log(u.email, "free pass", a.on ? "on" : "off");
    } else if (op === "signout") {
      this.sql.exec("DELETE FROM sessions WHERE user_id=?", u.id); log(u.email, "sign out everywhere");
    } else if (op === "password") {
      const pw = String(a.password || "");
      if (pw.length < 8) return { error: "Use at least 8 characters for the password." };
      const salt = rand(16), h = await hashPw(pw.slice(0, 200), salt);
      this.sql.exec("UPDATE users SET pw=?, salt=? WHERE id=?", h, salt, u.id);
      if (!self) this.sql.exec("DELETE FROM sessions WHERE user_id=?", u.id);
      this.sql.exec("DELETE FROM fails WHERE email=?", u.email); log(u.email, "set password");
    } else if (op === "nick") {
      this.sql.exec("UPDATE users SET nick=NULL WHERE id=?", u.id); log(u.email, "clear nickname");
    } else if (op === "delete") {
      if (isOwner || self) return { error: "You can't delete this account." };
      this.sql.exec("DELETE FROM sessions WHERE user_id=?", u.id); this.sql.exec("DELETE FROM badges WHERE user_id=?", u.id);
      this.sql.exec("DELETE FROM users WHERE id=?", u.id); log(u.email, "delete account");
      return { ok: true };
    } else return { error: "Unknown action." };
    return { ok: true, user: row(this.one("SELECT * FROM users WHERE id=?", u.id)) };
  }
  async isAdmin(token) { const u = await this.user(token); return !!(u && this.roleOf(u) === "admin"); }

  // tee orders
  newOrder(o) {
    const id = "G" + rand(4).toUpperCase();
    this.sql.exec("INSERT INTO orders(id,user_id,items,subtotal,discount,shipping,total,status,created) VALUES(?,?,?,?,?,?,?,'pending',?)",
      id, o.userId || null, JSON.stringify(o.items), o.subtotal, o.discount, o.shipping, o.total, Date.now());
    return id;
  }
  orderSession(id, session) { this.sql.exec("UPDATE orders SET session=? WHERE id=?", session, id); }
  orders() {
    return this.sql.exec("SELECT * FROM orders WHERE status!='pending' ORDER BY created DESC LIMIT 500").toArray()
      .map((o) => ({ ...o, items: JSON.parse(o.items || "[]"), address: o.address ? JSON.parse(o.address) : null }));
  }
  markSent(id, sent) { this.sql.exec("UPDATE orders SET status=?, sent=? WHERE id=? AND status!='pending'", sent ? "sent" : "paid", sent ? Date.now() : null, id); return {}; }

  // Stripe webhook results (each event handled once)
  stripeEvent(ev) {
    if (this.one("SELECT id FROM events WHERE id=?", ev.id)) return { dup: true };
    this.sql.exec("INSERT INTO events(id,at) VALUES(?,?)", ev.id, Date.now());
    const o = ev.data.object;
    if (ev.type === "checkout.session.completed") {
      const uid = +(o.metadata && o.metadata.user_id), kind = o.metadata && o.metadata.kind;
      if (!uid && kind !== "tees") return {};
      if (o.customer && uid) this.sql.exec("UPDATE users SET customer=? WHERE id=?", o.customer, uid);
      if (kind === "tees" && o.metadata.order_id && o.payment_status === "paid") {
        const sh = (o.collected_information && o.collected_information.shipping_details) || o.shipping_details || {};
        const cd = o.customer_details || {};
        this.sql.exec("UPDATE orders SET status='paid', paid=?, email=?, name=?, address=? WHERE id=? AND status='pending'",
          Date.now(), cd.email || null, sh.name || cd.name || null, JSON.stringify(sh.address || cd.address || null), o.metadata.order_id);
        return {};
      }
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

// STRIPE_API_BASE is only for local testing against a fake Stripe; leave it unset in Cloudflare
async function stripe(env, path, params) {
  const body = new URLSearchParams(params);
  const r = await fetch((env.STRIPE_API_BASE || "https://api.stripe.com/v1/") + path, { method: "POST", headers: { authorization: "Bearer " + env.STRIPE_SECRET_KEY, "content-type": "application/x-www-form-urlencoded" }, body });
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
    // one home address: send www. and the old workers.dev address to greyarcade.co.uk (API calls are left alone)
    if ((url.hostname === "www." + HOME || url.hostname.endsWith(".workers.dev")) && !path.startsWith("/api/")) {
      return Response.redirect("https://" + HOME + path + url.search + url.hash, 301);
    }
    const db = env.ACCOUNTS.get(env.ACCOUNTS.idFromName("main"));
    const c = cookies(req), token = c.gsid;

    // games: switched-off games only open for testers and admins; paid games need a play ticket (or a Grey Pass); pictures are always allowed
    if (path.startsWith("/games/")) {
      const game = path.split("/")[2];
      if (ALL_GAMES.includes(game) && !/\.(jpe?g|png|webp|gif|svg)$/i.test(path) && !(await db.gameOpen(game, token))) return Response.redirect(url.origin + "/#games", 302);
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
      if (path === "/api/me") return json({ me: await db.me(token), payments: payOn, off: await db.offGames() });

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
        if (ALL_GAMES.includes(game) && !(await db.gameOpen(game, token))) return json({ ok: false, reason: "off" }, 403);
        if (FREE_GAMES.includes(game)) return json({ ok: true });
        if (!PAID_GAMES.includes(game)) return json({ error: "Unknown game" }, 404);
        const r = await db.spend(token, c.gguest);
        if (!r.ok) return json({ ok: false, reason: r.reason, me: r.me || null }, 402);
        const h = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
        h.append("set-cookie", setCookie("gplay", await db.playToken(game), PLAY_HOURS * 3600));
        if (r.guest) h.append("set-cookie", setCookie("gguest", r.guest, 2 * 86400));
        return new Response(JSON.stringify({ ok: true, me: r.me || null, guestLeft: r.guestLeft }), { headers: h });
      }

      // ---- Prize Zone ----
      if (path === "/api/tick" && req.method === "POST") {
        const game = String(body.game || "");
        if (!PAID_GAMES.includes(game)) return json({ ok: false, error: "This game doesn't earn tickets." }, 400);
        const r = await db.tick(token, c.gplay, game);
        if (r.error === "signin") return json({ error: "signin" }, 401);
        return json(r, r.error ? 400 : 200);
      }
      if (path === "/api/grab" && req.method === "POST") {
        const r = await db.grab(token);
        if (r.error === "signin") return json({ error: "signin" }, 401);
        if (r.error === "tickets") return json({ error: "You need " + GRAB_COST + " tickets for a grab. Play some games to earn more!", me: r.me }, 402);
        return json(r);
      }
      if (path === "/api/badges") {
        const r = await db.collection(token);
        if (r.error) return json({ error: "signin" }, 401);
        return json(r);
      }
      if (path === "/api/profile" && req.method === "POST") {
        let nick, shown;
        if (body.nick !== undefined) {
          nick = String(body.nick || "").trim().replace(/\s+/g, " ");
          if (nick && !/^[A-Za-z0-9 _-]{2,16}$/.test(nick)) return json({ error: "Nicknames are 2 to 16 letters, numbers, spaces, - or _." }, 400);
          if (!nick) nick = null;
        }
        if (body.shown !== undefined) shown = body.shown === null ? null : parseInt(body.shown, 10) || null;
        const r = await db.profile(token, nick, shown);
        if (r.error === "signin") return json({ error: "signin" }, 401);
        return json(r, r.error ? 400 : 200);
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

      if (path === "/api/basket" && req.method === "POST") {
        // price the basket on the server, then send it to Stripe Checkout with a UK delivery address
        const lines = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
        const items = [];
        for (const l of lines) {
          const qty = Math.min(10, Math.max(1, parseInt(l.qty, 10) || 1));
          if (!TEES[l.id] || !SIZES.includes(l.size)) return json({ error: "Something in your basket isn't in the shop any more." }, 400);
          items.push({ id: l.id, name: TEES[l.id], size: l.size, qty, unit: teePrice(l.size) });
        }
        if (!items.length) return json({ error: "Your basket is empty." }, 400);
        if (!payOn) return json({ error: "Payments aren't switched on yet." }, 503);
        const u = await db.userId(token);
        const pass = !!(u && u.pass);
        const subtotal = items.reduce((a, i) => a + i.unit * i.qty, 0);
        const unitAfter = (unit) => (pass ? Math.round(unit * (1 - PASS_DISCOUNT)) : unit);
        const discounted = items.reduce((a, i) => a + unitAfter(i.unit) * i.qty, 0);
        const shipping = discounted >= FREE_SHIP_FROM ? 0 : SHIPPING;
        const orderId = await db.newOrder({ userId: u && u.id, items, subtotal, discount: subtotal - discounted, shipping, total: discounted + shipping });
        const params = {
          mode: "payment", success_url: url.origin + "/?order=" + orderId + "#shop", cancel_url: url.origin + "/#shop",
          "metadata[kind]": "tees", "metadata[order_id]": orderId, "payment_intent_data[metadata][order_id]": orderId,
          "shipping_address_collection[allowed_countries][0]": "GB", "phone_number_collection[enabled]": "false",
          "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
          "shipping_options[0][shipping_rate_data][fixed_amount][amount]": String(shipping),
          "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "gbp",
          "shipping_options[0][shipping_rate_data][display_name]": shipping ? "UK delivery" : "Free UK delivery",
        };
        if (u) { params["metadata[user_id]"] = String(u.id); if (u.customer) params.customer = u.customer; else params.customer_email = u.email; }
        items.forEach((i, n) => {
          params[`line_items[${n}][quantity]`] = String(i.qty);
          params[`line_items[${n}][price_data][currency]`] = "gbp";
          params[`line_items[${n}][price_data][unit_amount]`] = String(unitAfter(i.unit));
          params[`line_items[${n}][price_data][product_data][name]`] = `${i.name} T-shirt (${i.size})${pass ? ", Grey Pass 10% off" : ""}`;
        });
        const sess = await stripe(env, "checkout/sessions", params);
        await db.orderSession(orderId, sess.id);
        return json({ url: sess.url });
      }

      // admin panel (admins only; ADMIN_EMAILS are always admins)
      if (path.startsWith("/api/admin/")) {
        const op = path.slice("/api/admin/".length);
        if (op !== "list" && req.method !== "POST") return json({ error: "Bad request" }, 405);
        const args = op === "list" ? { q: url.searchParams.get("q") || "" } : body;
        const r = await db.admin(token, op, args);
        if (r.error === "forbidden") return json({ error: "Only admins can open this page." }, 403);
        return json(r, r.error ? 400 : 200);
      }

      // orders page for the shop owner (emails listed in the ADMIN_EMAILS setting)
      if (path === "/api/orders" || path === "/api/orders/sent") {
        if (!(await db.isAdmin(token))) return json({ error: "Only the shop owner can see orders." }, 403);
        if (path === "/api/orders/sent" && req.method === "POST") { await db.markSent(String(body.id || ""), !!body.sent); return json({ ok: true }); }
        return json({ orders: await db.orders() });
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
