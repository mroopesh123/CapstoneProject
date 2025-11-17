import express, { json } from "express";
import { randomBytes, createHash } from "crypto";
import axios from "axios";
import cookieParser from "cookie-parser";
import { stringify } from "qs";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cookieParser());
app.use(json());
app.use(cors({ origin: ["http://localhost:5173", "http://localhost:5174"], credentials: true }));

const REDIRECT_URI = process.env.REDIRECT_URI;
const SN_INSTANCE = process.env.SN_INSTANCE;
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;

if (!REDIRECT_URI || !SN_INSTANCE || !CLIENT_ID || !CLIENT_SECRET) {
  console.error("Missing required environment variables:", { REDIRECT_URI, SN_INSTANCE, CLIENT_ID, CLIENT_SECRET });
  process.exit(1);
}

const authEndpoint = `${SN_INSTANCE}/oauth_auth.do`;
const tokenEndpoint = `${SN_INSTANCE}/oauth_token.do`;

const tokenStore = new Map();

function base64url(buf) {
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function refreshTokenIfNeeded(sid, session, statusCode) {
  if ((statusCode === 401 || statusCode === 403) && session.refresh_token) {
    try {
      const data = { grant_type: "refresh_token", refresh_token: session.refresh_token, client_id: CLIENT_ID, client_secret: CLIENT_SECRET };
      const refresh = await axios.post(tokenEndpoint, stringify(data), { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
      const updated = { ...session, ...refresh.data, obtained_at: Date.now() };
      tokenStore.set(sid, updated);
      return updated;
    } catch (e) {
      console.error("Token refresh failed:", e.response?.data || e.message);
      return null;
    }
  }
  return null;
}


// GET single incident
app.get("/api/incidents/:sys_id", async (req, res) => {
  const sid = req.cookies.sid;
  const session = tokenStore.get(sid);

  if (!session?.access_token) return res.status(401).json({ error: "Not authenticated" });

  const { sys_id } = req.params;

  try {
    const r = await axios.get(
      `${SN_INSTANCE}/api/now/table/incident/${sys_id}?sysparm_display_value=true`,
      { headers: { Authorization: `Bearer ${session.access_token}` } }
    );
    res.json({ result: r.data.result });
  } catch (e) {
    const refreshed = await refreshTokenIfNeeded(sid, session, e.response?.status);
    if (refreshed) {
      const r = await axios.get(
        `${SN_INSTANCE}/api/now/table/incident/${sys_id}?sysparm_display_value=true`,
        { headers: { Authorization: `Bearer ${refreshed.access_token}` } }
      );
      return res.json({ result: r.data.result });
    }

    console.error("Failed to fetch incident:", e.response?.data || e.message);
    res.status(e.response?.status || 500).json({ error: "Failed to load incident" });
  }
});


app.get("/auth/login", (req, res) => {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  const state = base64url(randomBytes(16));
  const sessionId = base64url(randomBytes(24));

  tokenStore.set(sessionId, { code_verifier: verifier, state, expiresAt: Date.now() + 15 * 60 * 1000 });

  res.cookie("sid", sessionId, { httpOnly: true, secure: false, sameSite: "lax", path: "/", maxAge: 15 * 60 * 1000 });

  const params = new URLSearchParams({
    response_type: "code",
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    code_challenge: challenge,
    code_challenge_method: "S256",
    state
  });

  res.redirect(`${authEndpoint}?${params.toString()}`);
});

app.get("/auth/callback", async (req, res) => {
  const { code, state } = req.query;
  const sid = req.cookies.sid;
  const session = tokenStore.get(sid);
  if (!session) return res.status(400).send("Bad session");
  if (session.state !== state) return res.status(400).send("State Mismatch");

  const data = { grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, client_id: CLIENT_ID, code_verifier: session.code_verifier, client_secret: CLIENT_SECRET };
  const resp = await axios.post(tokenEndpoint, stringify(data), { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  tokenStore.set(sid, { ...session, ...resp.data, obtained_at: Date.now() });
  res.redirect("http://localhost:5173/");
});

app.get("/auth/status", (req, res) => {
  const sid = req.cookies.sid;
  const session = tokenStore.get(sid);
  res.json({ authenticated: !!session?.access_token });
});

app.get("/auth/logout", (req, res) => {
  const sid = req.cookies.sid;
  if (sid) { tokenStore.delete(sid); res.clearCookie("sid", { path: "/" }); }
  res.json({ ok: true });
});

// INCIDENT API
app.get("/api/incidents", async (req, res) => {
  const sid = req.cookies.sid;
  const session = tokenStore.get(sid);
  if (!session?.access_token) return res.status(401).send("Not authenticated");

  try {
    const r = await axios.get(`${SN_INSTANCE}/api/now/table/incident?sysparm_display_value=true&sysparm_fields=sys_id,number,state,priority,short_description`, { headers: { Authorization: `Bearer ${session.access_token}` } });
    res.json({ result: r.data.result });
  } catch (e) {
    const refreshed = await refreshTokenIfNeeded(sid, session, e.response?.status);
    if (refreshed) {
      const retry = await axios.get(`${SN_INSTANCE}/api/now/table/incident?sysparm_display_value=true&sysparm_fields=sys_id,number,state,priority,short_description`, { headers: { Authorization: `Bearer ${refreshed.access_token}` } });
      return res.json({ result: retry.data.result });
    }
    res.status(e.response?.status || 500).send("Failed to fetch incidents");
  }
});

app.post("/api/incidents", async (req, res) => {
  const sid = req.cookies.sid;
  let session = tokenStore.get(sid);
  if (!session?.access_token) return res.status(401).json({ error: "Not authenticated" });

  const { impact, urgency, short_description } = req.body;
  if (!impact || !urgency || !short_description) return res.status(400).json({ error: "All fields required" });

  try {
    const r = await axios.post(`${SN_INSTANCE}/api/now/table/incident`, { impact, urgency, short_description }, { headers: { Authorization: `Bearer ${session.access_token}` } });
    res.json({ message: "Incident created successfully", result: r.data.result });
  } catch (e) {
    const refreshed = await refreshTokenIfNeeded(sid, session, e.response?.status);
    if (refreshed) {
      const r = await axios.post(`${SN_INSTANCE}/api/now/table/incident`, { impact, urgency, short_description }, { headers: { Authorization: `Bearer ${refreshed.access_token}` } });
      return res.json({ message: "Incident created successfully", result: r.data.result });
    }
    res.status(e.response?.status || 500).json({ error: e.message || "Failed to create incident" });
  }
});

app.put("/api/incidents/:sys_id", async (req, res) => {
  const sid = req.cookies.sid;
  let session = tokenStore.get(sid);
  if (!session?.access_token) return res.status(401).json({ error: "Not authenticated" });

  const { sys_id } = req.params;
  const { impact, urgency, short_description } = req.body;
  if (!impact || !urgency || !short_description) return res.status(400).json({ error: "All fields required" });

  try {
    const r = await axios.patch(`${SN_INSTANCE}/api/now/table/incident/${sys_id}`, { impact, urgency, short_description }, { headers: { Authorization: `Bearer ${session.access_token}` } });
    res.json({ message: "Incident updated successfully", result: r.data.result });
  } catch (e) {
    const refreshed = await refreshTokenIfNeeded(sid, session, e.response?.status);
    if (refreshed) {
      const r = await axios.patch(`${SN_INSTANCE}/api/now/table/incident/${sys_id}`, { impact, urgency, short_description }, { headers: { Authorization: `Bearer ${refreshed.access_token}` } });
      return res.json({ message: "Incident updated successfully", result: r.data.result });
    }
    res.status(e.response?.status || 500).json({ error: e.message || "Failed to update incident" });
  }
});

app.delete("/api/incidents/:sys_id", async (req, res) => {
  const sid = req.cookies.sid;
  const session = tokenStore.get(sid);
  if (!session?.access_token) return res.status(401).send("Not authenticated");

  const { sys_id } = req.params;
  try {
    const r = await axios.delete(`${SN_INSTANCE}/api/now/table/incident/${sys_id}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
    res.json({ message: "Incident deleted successfully", sys_id, status: r.status });
  } catch (e) {
    res.status(e.response?.status || 500).send(e.message || "Failed to delete incident");
  }
});

app.listen(3001, () => console.log("BFF running on port 3001"));
