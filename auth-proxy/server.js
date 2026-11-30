const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 8787;
const CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET || "";

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    hasSecret: Boolean(CLIENT_SECRET),
  });
});

app.post("/oauth/token", async (req, res) => {
  try {
    if (!CLIENT_SECRET) {
      res.status(500).json({
        message:
          "STRAVA_CLIENT_SECRET is not configured on the auth proxy.",
      });
      return;
    }

    const body = new URLSearchParams();
    const clientId = req.body.client_id;
    if (!clientId) {
      res.status(400).json({ message: "client_id required" });
      return;
    }
    body.set("client_id", String(clientId));
    body.set("client_secret", CLIENT_SECRET);

    if (req.body.grant_type === "refresh_token") {
      body.set("grant_type", "refresh_token");
      body.set("refresh_token", String(req.body.refresh_token || ""));
    } else {
      body.set("grant_type", "authorization_code");
      body.set("code", String(req.body.code || ""));
    }

    const upstream = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const text = await upstream.text();
    res.status(upstream.status).type("json").send(text);
  } catch (e) {
    res.status(500).json({
      message: e instanceof Error ? e.message : String(e),
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Strava auth proxy on :${PORT}`);
});
