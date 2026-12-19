// FROST SURVIVAL ADMIN
// Supabase configuration

const SUPABASE_URL = "https://xnixsavppmmvbzfnybus.supabase.co";
const SUPABASE_KEY = "sb_publishable_tx2KV3IddBr70wmLIrsLzQ_1DSHcUdT";
const ADMIN_UID = "9cd04a06-6937-474a-9b13-ea39b2c3bd35";

const supabaseReady = !!(window.supabase && typeof window.supabase.createClient === "function");
// Persist the admin session securely in this browser so refreshes do not force another login.
const db = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: "frost-admin-console-auth"
  }
}) : null;

const games = [
  "Whiteout Survival V4",
  "Whiteout Survival V5 Europe",
  "Whiteout Survival V5 China",
  "Whiteout Survival UV V6",
  "KingShot V4",
  "Endless Winter"
];

let selectedGame = "";
let giftCodes = [];
let announcements = [];

const $ = id => document.getElementById(id);

function status(message) {
  const node = $("adminStatus");
  if (!node) return;
  node.textContent = String(message ?? "");
  node.hidden = false;
  node.style.display = "block";
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// AUTHENTICATION

async function refreshAuth() {
  if (!db) {
    status("Admin login could not start: the Supabase sign-in library did not load. Reload this page; if it continues, try another network or browser.");
    return;
  }
  const { data, error } = await db.auth.getSession();
  if (error) {
    status("Session check failed: " + error.message);
    return;
  }

  const session = data?.session;
  if (!session) {
    $("loginBox").hidden = false;
    $("adminBox").hidden = true;
    status("No active session. Please sign in.");
    return;
  }

  // Verify the token with Supabase Auth instead of trusting locally decoded session data.
  const { data: verified, error: verifyError } = await db.auth.getUser(session.access_token);
  if (verifyError || !verified?.user) {
    await db.auth.signOut();
    $("loginBox").hidden = false;
    $("adminBox").hidden = true;
    status("Your session could not be verified. Please sign in again.");
    return;
  }

  if (verified.user.id !== ADMIN_UID) {
    $("loginBox").hidden = false;
    $("adminBox").hidden = true;
    status("Access denied. Signed-in account is not the configured administrator.");
    await db.auth.signOut();
    return;
  }

  $("loginBox").hidden = true;
  $("adminBox").hidden = false;
  document.body.classList.add("admin-active");
  status("Admin login successful.");
  showDashboard();
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const email = $("email").value.trim();
  const password = $("password").value;
  if (button) button.disabled = true;
  status("Signing in...");
  const slowLoginNotice = window.setTimeout(() => {
    status("Sign-in is still waiting for the browser auth client. Do not submit repeatedly; check your connection or try the page in Chrome.");
  }, 10000);
  if (!db) {
    status("Sign-in is unavailable because the Supabase library failed to load. Reload the page or switch networks.");
    window.clearTimeout(slowLoginNotice);
    if (button) button.disabled = false;
    return;
  }

  try {
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) {
      status("Login failed: " + error.message);
      return;
    }
    if (!data?.session || !data?.user) {
      status("Sign-in returned no session. Check Supabase Auth settings.");
      return;
    }
    if (data.user.id !== ADMIN_UID) {
      status("Access denied. This email belongs to a different Supabase user ID.");
      await db.auth.signOut();
      return;
    }
    $("loginBox").hidden = true;
    $("adminBox").hidden = false;
    document.body.classList.add("admin-active");
    $("email").value = "";
    $("password").value = "";
    status("Admin login successful.");
    showDashboard();
  } catch (error) {
    console.error("Admin sign-in error:", error);
    status("Login error: " + (error?.message || String(error)));
  } finally {
    window.clearTimeout(slowLoginNotice);
    if (button) button.disabled = false;
  }
});

async function signOut() {
  status("Signing out...");
  const { error } = await db.auth.signOut();

  if (error) {
    status("Sign-out failed: " + error.message);
    return;
  }

  $("loginBox").hidden = false;
  $("adminBox").hidden = true;
  document.body.classList.remove("admin-active");
  $("email").value = "";
  $("password").value = "";
  status("Signed out. Please sign in again.");
}

$("signOutButton").addEventListener("click", () => {
  signOut().catch(error => {
    console.error("Admin sign-out error:", error);
    status("Sign-out error: " + (error?.message || String(error)));
  });
});

// Let the HTML form guard know the JavaScript handler is attached.
window.frostAdminJsReady = true;

// Surface uncaught runtime errors instead of leaving a silent sign-in form.
window.addEventListener("error", event => {
  if (!window.frostAdminJsReady) status("Admin script error: " + (event.message || "Could not start the Admin Console."));
});
window.addEventListener("unhandledrejection", event => {
  const reason = event.reason;
  status("Admin operation failed: " + (reason?.message || String(reason || "Unknown error")));
});

// MAIN DASHBOARD

function showDashboard(skipHistory = false) {
  if (!skipHistory) {
    if (!window.__frostAdminStack || !window.__frostAdminStack.length) {
      window.__frostAdminStack = [{ frostAdminView: "dashboard" }];
    } else {
      window.__frostAdminStack = [{ frostAdminView: "dashboard" }];
    }
    history.replaceState({ frostAdminView: "dashboard" }, "", location.pathname + location.search);
  }
  // Keep the two dashboard shortcuts only in the main quick-card area.
  // This also cleans up older cached HTML that still has duplicate top shortcuts.
  const topActions = document.querySelector("#adminBox > .actions");
  if (topActions) {
    topActions.querySelectorAll("a, button").forEach(control => {
      if (control.id !== "signOutButton" && control.id !== "adminBackButton") control.remove();
    });
  }
  if(window.__frostYoutubeFixerHistory){window.__frostYoutubeFixerHistory=false;history.replaceState(null,"",location.pathname+location.search);}
  selectedGame=""; addAdminStyles();
  const items=[["Whiteout Survival V4","❄️"],["Whiteout Survival V5 Europe","🇪🇺"],["Whiteout Survival V5 China","🇨🇳"],["Whiteout Survival UV V6","🧊"],["KingShot V4","👑"],["Endless Winter","🌨️"]];
  const cards=items.map(([name,icon])=>'<button class="fs-game-card" onclick="openGameByName(\''+safe(name)+'\')"><span>'+icon+'</span><strong>'+safe(name.replace("Whiteout Survival UV V6","Whiteout Survival V6"))+'</strong><b>Manage Game →</b></button>').join("");
  $("adminContent").innerHTML='<section class="fs-admin-hero"><small>❄ RESTRICTED MANAGEMENT AREA</small><h1>Frost Survival Admin Console</h1><p>Manage games, community, growth and content in one place.</p></section>'+
  '<div class="fs-quick-grid"><a class="fs-quick-card fs-discord" href="discord-control/"><span>🎮</span><div><strong>Discord Control Panel</strong><small>Manage server, roles and community</small></div><b>›</b></a><button class="fs-quick-card" onclick="showTab(\'growth\')"><span>📊</span><div><strong>Promotion &amp; Growth Center</strong><small>Analytics and community growth tools</small></div><b>›</b></button></div>'+
  '<section class="fs-dashboard-section"><h2>🎮 Game Management</h2><p>Select a game to manage its information, downloads and updates.</p><div class="fs-games-grid">'+cards+'</div></section>'+
  '<section class="fs-dashboard-section"><h2>▰ Management Tools</h2><p>Core tools for development, support, YouTube and livestreaming.</p><div class="fs-tools-grid">'+
  '<button class="fs-tool-card" onclick="showTab(\'management\')"><span>🛠️</span><strong>Apps, Bug Reports &amp; Developer Dashboard</strong><small>Applications, bug reports and developer tools in one place.</small><b>Open Center →</b></button>'+
  '<button class="fs-tool-card" onclick="showTab(\'youtube-suite\')"><span>▶️</span><strong>YouTube Studio &amp; Link Fixer</strong><small>Manage videos, uploads, editing and channel links.</small><b>Open YouTube →</b></button>'+
  '<button class="fs-tool-card" onclick="showTab(\'agents\')"><span>📡</span><strong>Agent Livestreaming</strong><small>Manage agent panels and livestreaming accounts for all games.</small><b>Open Accounts →</b></button></div></section>';
}
function openGameByName(name){let i=games.indexOf(name);if(i<0){games.push(name);i=games.length-1;}openGame(i);}
function addAdminStyles() {
  if ($("adminExtraStyles")) return;

  const style = document.createElement("style");
  style.id = "adminExtraStyles";

  style.textContent = `
    .admin-game-grid {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
      gap:14px;
      margin:20px 0;
    }
    .admin-game-card {
      padding:22px;
      text-align:left;
      min-height:110px;
      border:1px solid #526477;
      border-radius:12px;
      background:#182534;
      color:white;
      cursor:pointer;
    }
    .admin-game-card strong,
    .admin-game-card span {
      display:block;
      margin-bottom:10px;
    }
    .admin-section {
      margin:18px 0;
      padding:15px;
      border:1px solid #526477;
      border-radius:10px;
    }
    .admin-section input,
    .admin-section textarea,
    .admin-section select {
      width:100%;
      margin:7px 0 14px;
      box-sizing:border-box;
    }
    .agent-link-row { display:flex; gap:8px; align-items:center; }\n    .agent-link-row input { min-width:0; flex:1; }\n    .admin-record {
      padding:14px;
      margin:12px 0;
      border:1px solid #526477;
      border-radius:10px;
      overflow-wrap:anywhere;
    }

    .agent-vault-shell{color:#102b4c}
    .agent-vault-heading{display:flex;align-items:center;gap:14px;padding:18px 20px;margin:18px 0 12px;border-radius:18px;background:linear-gradient(115deg,#063b78,#168ce9);color:#fff}
    .agent-vault-heading>span{font-size:36px}.agent-vault-heading h2{margin:0;color:#fff}.agent-vault-heading p{margin:3px 0 0;color:#e4f3ff}
    .agent-vault-intro{color:#47627f;margin-bottom:18px}
    .agent-game-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:18px 0}
    .agent-game-tile{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:9px;min-height:145px;padding:20px;border:1px solid #9acafa;border-radius:16px;background:linear-gradient(145deg,#fff,#eaf5ff);color:#102b4c;text-align:left;box-shadow:0 5px 16px #145b9720;cursor:pointer}
    .agent-game-icon{font-size:30px}.agent-game-name{font-size:19px;font-weight:850}.agent-game-sub{color:#2563a0;font-size:13px}.agent-game-arrow{position:absolute;right:17px;bottom:13px;font-size:28px;color:#087cf0}
    .agent-game-banner{display:flex;align-items:center;gap:14px;padding:18px;margin:16px 0;border-radius:16px;background:linear-gradient(110deg,#073c78,#168de7);color:white}
    .agent-game-banner>span{font-size:38px}.agent-game-banner h2{margin:0;color:white}.agent-game-banner p{margin:4px 0 0;color:#e5f4ff}
    .agent-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin:16px 0}
    .agent-detail-card{padding:18px;border:1px solid #b9d9f7;border-radius:16px;background:#fff;box-shadow:0 6px 18px #145b971a;min-width:0}
    .agent-card-title{display:flex;align-items:center;gap:10px;margin-bottom:14px}.agent-card-title>span{font-size:27px}.agent-card-title h3{margin:0;color:#123b66}.agent-card-title small{color:#5e7893}
    .agent-detail-card label{display:block;margin:12px 0 5px;color:#345573;font-weight:700}
    .agent-url-line{display:flex;gap:6px;align-items:center}.agent-url-line .input{min-width:0;flex:1;margin:0!important}
    .agent-copy-btn,.agent-link-actions button,.agent-card-actions button{border:0;border-radius:9px;background:#087cf0;color:white;padding:10px 12px;font-weight:750;cursor:pointer;white-space:nowrap}
    .agent-link-actions,.agent-card-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .agent-link-actions .secondary,.agent-card-actions .secondary{background:#e7f2ff;color:#0757a2;border:1px solid #b7d8f6}
    .agent-card-actions button{flex:1}
    @media(max-width:520px){.agent-detail-grid{grid-template-columns:1fr}.agent-url-line{flex-wrap:wrap}.agent-url-line .input{flex-basis:100%}.agent-card-actions button{width:100%}}

    .fs-admin-hero{padding:24px 20px;margin:14px 0 18px;border-radius:20px;background:linear-gradient(110deg,#06366f,#087bd8 65%,#b8e2ff);color:#fff}
    .fs-admin-hero h1{font-size:clamp(26px,5vw,40px);margin:12px 0 6px;color:#fff}.fs-admin-hero p{margin:0;color:#e8f5ff}
    .fs-quick-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0 20px}
    .fs-quick-card{display:flex;align-items:center;gap:12px;text-align:left;padding:15px;border:1px solid #a9d3fb;border-radius:16px;background:linear-gradient(145deg,#fff,#eaf5ff);color:#12365d;text-decoration:none;box-shadow:0 5px 15px #145b971b;cursor:pointer;min-width:0}
    .fs-quick-card>span{font-size:28px}.fs-quick-card div{display:grid;gap:4px}.fs-quick-card small{color:#55718e}.fs-quick-card>b{margin-left:auto;font-size:25px;color:#087cf0}.fs-discord{background:linear-gradient(115deg,#087cf0,#0752b5);color:#fff}.fs-discord small{color:#e3f2ff}
    .fs-dashboard-section{padding:16px;margin:14px 0;border:1px solid #c7def5;border-radius:18px;background:linear-gradient(160deg,#fff,#f2f8ff);box-shadow:0 5px 16px #164d7d12}.fs-dashboard-section h2{color:#112e50}
    .fs-games-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
    .fs-game-card{display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:8px;min-height:150px;padding:13px;border:1px solid #9cccf7;border-radius:16px;background:linear-gradient(145deg,#0755a8,#0d9de8);color:white;text-align:left;box-shadow:0 6px 14px #0867b82b;cursor:pointer;overflow:hidden;grid-column:span 2}
    .fs-game-card>span{font-size:36px}.fs-game-card strong{font-size:15px;line-height:1.2}.fs-game-card b{width:100%;padding:8px 10px;border-radius:9px;background:#fff;color:#064b91;font-size:12px;box-sizing:border-box}
    .fs-game-card:nth-child(2){background:linear-gradient(145deg,#073d83,#2a9fe9);border-radius:26px 12px 26px 12px}.fs-game-card:nth-child(3){background:linear-gradient(145deg,#253b8c,#7957d7);border-radius:12px 26px 12px 26px}.fs-game-card:nth-child(4){background:linear-gradient(145deg,#052b65,#087fbd);clip-path:polygon(0 0,90% 0,100% 14%,100% 100%,10% 100%,0 86%)}.fs-game-card:nth-child(5){background:linear-gradient(145deg,#312d85,#8754d8)}
    .fs-tools-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .fs-tool-card{display:flex;flex-direction:column;align-items:flex-start;gap:9px;padding:16px;border:1px solid #c3dcf6;border-radius:16px;background:#fff;color:#14375c;text-align:left;box-shadow:0 5px 15px #164d7d12;cursor:pointer;min-width:0}
    .fs-tool-card>span{display:grid;place-items:center;width:46px;height:46px;border-radius:13px;background:#e3f1ff;font-size:25px}.fs-tool-card small{color:#5b7692;line-height:1.4}.fs-tool-card>b{margin-top:auto;padding:9px 12px;border-radius:9px;background:#e4f2ff;color:#0757a2;width:100%;box-sizing:border-box;text-align:center}
    .fs-subnav{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.fs-subnav button{border:1px solid #b9d7f4;border-radius:10px;padding:10px 14px;background:#eaf5ff;color:#0757a2;font-weight:750}
    .fs-youtube-frame{width:100%;height:850px;border:1px solid #bdd8f2;border-radius:14px;background:#fff}
    @media(max-width:650px){.fs-quick-grid,.fs-tools-grid{grid-template-columns:1fr}.fs-games-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.fs-game-card{grid-column:span 1;min-height:150px}.fs-game-card:first-child{grid-column:span 2}.fs-dashboard-section{padding:12px}}
  
    body:has(#adminBox:not([hidden])){background:#eef6ff!important;color:#12365d!important}
    body:has(#adminBox:not([hidden])) .form-card{background:transparent!important;border:0!important;box-shadow:none!important}
    body:has(#adminBox:not([hidden])) main.wrap{max-width:1120px}
    body:has(#adminBox:not([hidden])) .status{color:#0757a2}
  `;

  document.head.appendChild(style);
}

// GAME DASHBOARD

async function openGame(index, skipHistory = false) {
  selectedGame = games[index];
  if (!skipHistory) pushAdminView({ frostAdminView: "game", gameIndex: index }, "#game-" + index);

  $("adminContent").innerHTML = `
    

    <h2>${safe(selectedGame)}</h2>

    <div class="actions">
      <button onclick="showGameSection('settings')">Game Settings</button>
      <button onclick="showGameSection('codes')">Gift Codes</button>
      <button onclick="showGameSection('announcements')">News &amp; Announcements</button>
    </div>

    <div id="gameSection"></div>
  `;

  await showGameSection("settings", true);
}

async function showGameSection(section, skipHistory = false) {
  if (!selectedGame) return;
  if (!skipHistory) pushAdminView({ frostAdminView: "game-section", gameIndex: games.indexOf(selectedGame), section }, "#game-" + games.indexOf(selectedGame) + "-" + section);

  if (section === "settings") {
    await loadGameSettings();
  } else if (section === "codes") {
    await loadGameCodes();
  } else if (section === "announcements") {
    await loadGameAnnouncements();
  }
}

// GAME SETTINGS

async function loadGameSettings() {
  const area = $("gameSection");
  area.innerHTML = "Loading game settings...";

  const { data, error } = await db
    .from("game_settings")
    .select("*")
    .eq("game_name", selectedGame)
    .maybeSingle();

  if (error) {
    area.textContent = "Could not load settings: " + error.message;
    return;
  }

  const record = data || {};

  area.innerHTML = `
    <div class="admin-section">
      <h3>Game Information</h3>

      <form id="settingsForm">

        <label>Description</label>
        <textarea name="description" rows="4">${safe(record.description)}</textarea>

        <label class="share-lock-control">
          <input type="checkbox" name="share_enabled" ${record.share_enabled === true ? "checked" : ""}>
          Enable Share Button on this game page
        </label>
        <p class="hint">When enabled, visitors can share this exact game-version page.</p>

        <label class="share-lock-control">
          <input type="checkbox" name="share_lock" ${record.share_lock === true ? "checked" : ""}>
          Enable Share Lock for this game page
        </label>
        <p class="hint">When enabled, only the special link generated by Share This Page opens in focused mode. Normal visits to this page remain unlocked.</p>

        <label>Download URL</label>
        <input name="download_url" value="${safe(record.download_url)}">

        <label>Registration URL</label>
        <input name="registration_url" value="${safe(record.registration_url)}">

        <label>APK URL</label>
        <input name="apk_url" value="${safe(record.apk_url)}">

        <label>iOS URL</label>
        <input name="ios_url" value="${safe(record.ios_url)}">

        <label>Promoter Code</label>
        <input name="promoter_code" value="${safe(record.promoter_code)}">

        <label>Promoter Label</label>
        <input name="promoter_label" value="${safe(record.promoter_label)}">

        <label>Version Information</label>
        <textarea name="version_info" rows="4">${safe(record.version_info)}</textarea>

        <label>Installation Guide (JSON)</label>
        <textarea name="installation_guide" rows="5">${safe(JSON.stringify(record.installation_guide || [], null, 2))}</textarea>

        <label>Extra Links (JSON)</label>
        <textarea name="extra_links" rows="5">${safe(JSON.stringify(record.extra_links || [], null, 2))}</textarea>

        <button type="submit">Save Game Settings</button>
      </form>
    </div>
  `;

  $("settingsForm").onsubmit = saveGameSettings;
}

async function saveGameSettings(event) {
  event.preventDefault();

  const form = new FormData(event.target);

  let installationGuide;
  let extraLinks;

  try {
    installationGuide = JSON.parse(form.get("installation_guide") || "[]");
    extraLinks = JSON.parse(form.get("extra_links") || "[]");

    if (!Array.isArray(installationGuide) || !Array.isArray(extraLinks)) {
      throw new Error("Both JSON fields must contain arrays.");
    }
  } catch (error) {
    status("Invalid JSON: " + error.message);
    return;
  }

  const record = {
    game_name: selectedGame,
    description: form.get("description"),
    share_lock: form.get("share_lock") === "on",
    share_enabled: form.get("share_enabled") === "on",
    download_url: form.get("download_url"),
    registration_url: form.get("registration_url"),
    apk_url: form.get("apk_url"),
    ios_url: form.get("ios_url"),
    promoter_code: form.get("promoter_code"),
    promoter_label: form.get("promoter_label"),
    version_info: form.get("version_info"),
    installation_guide: installationGuide,
    extra_links: extraLinks,
    updated_at: new Date().toISOString()
  };

  status("Saving settings...");

  const { error } = await db
    .from("game_settings")
    .upsert(record, { onConflict: "game_name" });

  status(error ? "Save failed: " + error.message : "Game settings saved.");
}

// GIFT CODES

async function loadGameCodes() {
  const area = $("gameSection");
  area.innerHTML = "Loading gift codes...";

  await db.from("gift_codes").update({ active: false })
    .eq("game_name", selectedGame).eq("active", true)
    .lt("expires_at", new Date().toISOString());

  const { data, error } = await db
    .from("gift_codes")
    .select("*")
    .eq("game_name", selectedGame)
    .order("id", { ascending: false });

  if (error) {
    area.textContent = "Error: " + error.message;
    return;
  }

  giftCodes = data || [];

  area.innerHTML = `
    <div class="admin-section">
      <h3>${safe(selectedGame)} Gift Codes</h3>

      <form id="codeForm">
        <label>Gift Code</label>
        <textarea name="code" rows="3" required></textarea>
        <label>Code validity</label>
        <select name="expiry_days" required>
          <option value="1">1 day</option><option value="2">2 days</option>
          <option value="3" selected>3 days</option><option value="7">7 days</option>
          <option value="30">30 days</option><option value="never">Never expires</option>
        </select>
        <label><input type="checkbox" name="active" checked> Active</label>
        <button type="submit">Add Gift Code</button>
        <p class="hint">Countdown starts when added. Expired codes are deactivated and hidden from public pages.</p>
      </form>
    </div>

    <div id="gameCodeList"></div>
  `;

  $("codeForm").onsubmit = addGameCode;

  renderGameCodes();
}

async function addGameCode(event) {
  event.preventDefault();

  const form = new FormData(event.target);

  const record = {
    game_name: selectedGame,
    code: form.get("code").trim(),
    active: form.get("active") === "on",
    expires_at: form.get("expiry_days") === "never"
      ? null
      : new Date(Date.now() + Number(form.get("expiry_days")) * 86400000).toISOString()
  };

  if (!record.code) return status("Enter a gift code.");

  const { error } = await db.from("gift_codes").insert(record);

  if (error) {
    status("Could not add code: " + error.message);
    return;
  }

  status("Gift code added.");
  await loadGameCodes();
}

function adminCodeCountdown(expiresAt) {
  if (!expiresAt) return "Never expires";
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const days = Math.ceil(ms / 86400000);
  return days === 1 ? "1 day left" : days + " days left";
}

function renderGameCodes() {
  $("gameCodeList").innerHTML = giftCodes.length
    ? giftCodes.map(code => {
      const expired = code.expires_at && new Date(code.expires_at).getTime() <= Date.now();
      const state = expired ? "Expired" : (!code.active ? "Inactive" : "Active");
      return `
      <div class="admin-record">
        <strong>${safe(code.code)}</strong>
        <p>${state}${code.expires_at ? " • " + adminCodeCountdown(code.expires_at) : ""}</p>
        <p>${code.expires_at ? "Expires: " + safe(new Date(code.expires_at).toLocaleString()) : "No expiry"}</p>
        <button onclick="toggleGameCode(${code.id}, ${!code.active})" ${expired ? "disabled" : ""}>${code.active ? "Deactivate" : "Activate"}</button>
        <button class="danger" onclick="deleteGameCode(${code.id})">Delete</button>
      </div>`;
    }).join("")
    : "<p>No gift codes for this game.</p>";
  if (window.adminGiftCodeTimer) clearInterval(window.adminGiftCodeTimer);
  window.adminGiftCodeTimer = setInterval(() => {
    document.querySelectorAll("#gameCodeList .admin-record").forEach((card, i) => {
      const code = giftCodes[i];
      if (!code) return;
      const expired = code.expires_at && new Date(code.expires_at).getTime() <= Date.now();
      const p = card.querySelector("p");
      if (p) p.textContent = (expired ? "Expired" : (!code.active ? "Inactive" : "Active")) +
        (code.expires_at ? " • " + adminCodeCountdown(code.expires_at) : "");
    });
  }, 60000);
}

async function toggleGameCode(id, active) {
  const { error } = await db
    .from("gift_codes")
    .update({ active })
    .eq("id", id);

  if (error) return status(error.message);

  status("Gift code status updated.");
  await loadGameCodes();
}

async function deleteGameCode(id) {
  if (!confirm("Delete this gift code permanently?")) return;

  const { error } = await db
    .from("gift_codes")
    .delete()
    .eq("id", id);

  if (error) return status(error.message);

  status("Gift code deleted.");
  await loadGameCodes();
}

// ANNOUNCEMENTS

async function loadGameAnnouncements() {
  const area = $("gameSection");
  area.innerHTML = "Loading announcements...";

  const { data, error } = await db
    .from("announcements")
    .select("*")
    .eq("game_name", selectedGame)
    .order("id", { ascending: false });

  if (error) {
    area.textContent = "Error: " + error.message;
    return;
  }

  announcements = data || [];

  area.innerHTML = `
    <div class="admin-section">
      <h3>Publish Announcement</h3>

      <form id="announcementForm">
        <label>Title</label>
        <input name="title" required>

        <label>Message</label>
        <textarea name="message" rows="5" required></textarea>

        <button type="submit">Publish</button>
      </form>
    </div>

    <div id="announcementList"></div>
  `;

  $("announcementForm").onsubmit = addAnnouncement;

  $("announcementList").innerHTML = announcements.length
    ? announcements.map(item => `
      <div class="admin-record">
        <h3>${safe(item.title)}</h3>
        <p>${safe(item.message)}</p>
        <button class="danger" onclick="deleteAnnouncement(${item.id})">
          Delete
        </button>
      </div>
    `).join("")
    : "<p>No announcements for this game.</p>";
}

async function addAnnouncement(event) {
  event.preventDefault();

  const form = new FormData(event.target);

  const { error } = await db.from("announcements").insert({
    game_name: selectedGame,
    title: form.get("title"),
    message: form.get("message")
  });

  if (error) {
    status("Publish failed: " + error.message);
    return;
  }

  status("Announcement published.");
  await loadGameAnnouncements();
}

async function deleteAnnouncement(id) {
  if (!confirm("Delete this announcement?")) return;

  const { error } = await db
    .from("announcements")
    .delete()
    .eq("id", id);

  if (error) return status(error.message);

  status("Announcement deleted.");
  await loadGameAnnouncements();
}

// GLOBAL APPLICATIONS AND BUG REPORTS

async function loadTrafficAnalytics(days = 7) {
  const area = $("globalRecords");
  if (!area) return;
  area.innerHTML = '<p class="muted">Loading traffic report…</p>';
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data, error } = await db.from("site_analytics")
    .select("event_type,page_path,device_type,created_at,referrer_host,campaign_source,campaign_medium,campaign_name,target_host")
    .eq("site_key", "frost-survival").gte("created_at", since)
    .order("created_at", { ascending: false }).limit(5000);
  if (error) { area.textContent = "Analytics error: " + error.message; return; }
  const rows = data || [], count = type => rows.filter(r => r.event_type === type).length;
  const views = rows.filter(r => r.event_type === "page_view");
  const group = (items, getKey) => {
    const map = {};
    items.forEach(r => { const k = getKey(r) || "Unknown"; map[k] = (map[k] || 0) + 1; });
    return Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0,10);
  };
  const sources = group(views, r => r.campaign_source
    ? [r.campaign_source,r.campaign_medium,r.campaign_name].filter(Boolean).join(" / ")
    : (r.referrer_host && r.referrer_host !== "sultan641.github.io" ? r.referrer_host : "Direct / untagged"));
  const pages = group(views, r => r.page_path || "/");
  const devices = group(views, r => r.device_type || "Unknown");
  const targets = group(rows.filter(r => r.target_host && ["promotion_click","external_click","discord_click","youtube_click","game_click"].includes(r.event_type)), r => r.target_host);
  const metrics = [
    ["Page views",count("page_view")],["Game clicks",count("game_click")],
    ["Discord clicks",count("discord_click")],["YouTube clicks",count("youtube_click")],
    ["Promotion clicks",count("promotion_click")],["External clicks",count("external_click")],
    ["Shares",count("share_click")],["Gift-code copies",count("gift_code_copy")]
  ];
  const list = (items,label) => items.length
    ? '<div class="traffic-list">'+items.map(([name,total])=>'<div class="traffic-row"><span>'+safe(name)+'</span><strong>'+total+' '+label+'</strong></div>').join("")+'</div>'
    : '<p class="muted">No data recorded yet.</p>';
  area.innerHTML = `
    <style>
      .traffic-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:18px 0}
      .traffic-head p{margin:4px 0;color:#9eb5ca}
      .traffic-head select{min-width:150px}
      .traffic-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0 24px}
      .traffic-stat{padding:17px;border:1px solid #315b78;border-radius:14px;background:linear-gradient(145deg,#102e4a,#0a1c30);box-shadow:0 8px 22px #0002}
      .traffic-stat strong{display:block;font-size:28px;color:#55d8ff;line-height:1.2}
      .traffic-stat span{display:block;color:#b7cce0;font-size:13px;margin-top:6px}
      .traffic-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
      .traffic-panel{padding:16px;border:1px solid #294e6b;border-radius:13px;background:#0b2036;margin:12px 0}
      .traffic-panel h3{margin:0 0 12px}
      .traffic-list{display:grid;gap:8px}
      .traffic-row{display:flex;justify-content:space-between;gap:12px;padding:10px 12px;background:#102b45;border:1px solid #234b69;border-radius:9px;overflow-wrap:anywhere}
      .traffic-row strong{white-space:nowrap;color:#65dfff}
    </style>
    <div class="traffic-head"><div><h2>Website Performance</h2><p>Real recorded visits and engagement from your website.</p></div>
    <label>Report period <select class="input" id="analyticsRange" onchange="loadTrafficAnalytics(Number(this.value))">
      <option value="7" ${days===7?"selected":""}>Last 7 days</option>
      <option value="30" ${days===30?"selected":""}>Last 30 days</option>
      <option value="90" ${days===90?"selected":""}>Last 90 days</option>
    </select></label></div>
    <div class="traffic-grid">${metrics.map(([label,total])=>'<div class="traffic-stat"><strong>'+total.toLocaleString()+'</strong><span>'+label+'</span></div>').join("")}</div>
    <div class="traffic-columns">
      <section class="traffic-panel"><h3>Traffic sources & campaigns</h3>${list(sources,"views")}</section>
      <section class="traffic-panel"><h3>Most visited pages</h3>${list(pages,"views")}</section>
      <section class="traffic-panel"><h3>External destinations</h3>${list(targets,"clicks")}</section>
      <section class="traffic-panel"><h3>Visitor devices</h3>${list(devices,"views")}</section>
    </div>
    <p class="muted">Privacy-friendly event totals. No personal visitor profiles are collected. Maximum 5,000 events per report.</p>
  `;
}

async function showTab(tab, skipHistory = false) {
  if (!skipHistory) pushAdminView({ frostAdminView: "tab", tab }, "#admin-" + tab);
  if(tab==="youtube-links"||tab==="youtube-suite"){showYoutubeSuite("studio", true);return;}
  if(tab==="agents"){await showAgentStreaming(true);return;}
  if(tab==="ai"){showDeveloperAI(true);return;}
  if(tab==="developer"||tab==="apps"||tab==="bugs"||tab==="management"){showManagementCenter(tab==="apps"||tab==="bugs"||tab==="developer"?tab:"apps", true);return;}
  if(tab==="analytics"||tab==="growth"){showGrowthCenter(tab==="analytics"?"analytics":"home", true);return;}
}
function showGrowthCenter(view="home", skipHistory=false) {
  if (!skipHistory) pushAdminView({ frostAdminView:"growth", view }, "#admin-growth-" + view);
  $("adminContent").innerHTML='<div class="fs-admin-hero"><h1>Promotion &amp; Growth Center</h1><p>Analytics and community growth tools in one place.</p></div><div class="fs-subnav"><button onclick="showGrowthCenter(\'analytics\')">Promotion Analytics</button><button onclick="window.location.href=\'growth-center.html\'">Frost Growth Center</button></div><div id="growthCenterPanel"></div>';
  if(view==="analytics"){$("growthCenterPanel").innerHTML='<h2>Promotion Analytics</h2><div id="globalRecords">Loading analytics…</div>';loadTrafficAnalytics(7);}
  else $("growthCenterPanel").innerHTML='<div class="admin-section"><h2>Frost Growth Center</h2><p>Open the growth workspace for promotion planning, campaigns and community growth.</p><a class="btn" href="growth-center.html">Open Frost Growth Center →</a></div><div class="admin-section"><h3>Promotion Analytics</h3><p>Review website traffic, game clicks, campaign links and social engagement.</p><button onclick="showGrowthCenter(\'analytics\')">Open Analytics →</button></div>';
}
async function showManagementCenter(view="apps", skipHistory=false) {
  if (!skipHistory) pushAdminView({ frostAdminView:"management", view }, "#admin-management-" + view);
  $("adminContent").innerHTML='<div class="fs-admin-hero"><h1>Apps, Bug Reports &amp; Developer Dashboard</h1><p>Applications, player issues and developer controls in one place.</p></div><div class="fs-subnav"><button onclick="showManagementCenter(\'apps\')">Applications</button><button onclick="showManagementCenter(\'bugs\')">Bug Reports</button><button onclick="showManagementCenter(\'developer\')">Developer Dashboard</button></div><div id="managementCenterPanel"></div>';
  if(view==="developer"){await showDeveloperDashboard();return;}
  const table=view==="apps"?"team_applications":"bug_reports", title=view==="apps"?"Applications":"Bug Reports";
  $("managementCenterPanel").innerHTML='<h2>'+title+'</h2><div id="managementRecords">Loading…</div>';
  const {data,error}=await db.from(table).select("*").order("id",{ascending:false}).limit(100);
  const area=$("managementRecords");if(error){area.textContent="Error: "+error.message;return;}
  if(!data?.length){area.textContent="No records found.";return;}
  area.innerHTML="";
  for(const record of data){
    const card=document.createElement("div");card.className="admin-record";
    if(view==="apps")card.innerHTML='<h3>'+safe(record.name||"Application")+'</h3><p><strong>Role:</strong> '+safe(record.role)+'</p><p><strong>Discord:</strong> '+safe(record.contact)+'</p><p><strong>Channel:</strong> '+safe(record.social_links)+'</p><p><strong>Experience:</strong> '+safe(record.experience)+'</p><p><strong>Message:</strong><br>'+safe(record.message)+'</p><small>'+safe(record.created_at)+'</small>';
    else {
      card.innerHTML='<h3>'+safe(record.game_name)+' — #'+safe(record.id)+'</h3><p><strong>Player:</strong> '+safe(record.player_name)+'</p><p><strong>Issue:</strong><br>'+safe(record.issue)+'</p><p><strong>Steps:</strong><br>'+safe(record.steps_to_reproduce||"Not provided")+'</p><p><strong>Status:</strong> '+safe(record.status)+'</p><div class="bug-screenshot">Loading screenshot…</div><label>Update status</label><select class="bug-status"><option value="new" '+(record.status==="new"?"selected":"")+'>New</option><option value="reviewing" '+(record.status==="reviewing"?"selected":"")+'>Reviewing</option><option value="resolved" '+(record.status==="resolved"?"selected":"")+'>Resolved</option></select><button type="button" class="save-bug-status">Save Status</button>';
      const shot=card.querySelector(".bug-screenshot");
      if(record.screenshot_path){const {data:signed,error:e}=await db.storage.from("bug-screenshots").createSignedUrl(record.screenshot_path,300);shot.innerHTML=e?"Screenshot unavailable":'<a href="'+safe(signed.signedUrl)+'" target="_blank" rel="noopener">Open private screenshot</a>';}else shot.textContent="No screenshot attached.";
      card.querySelector(".save-bug-status").onclick=async()=>{const {error:e}=await db.from("bug_reports").update({status:card.querySelector(".bug-status").value}).eq("id",record.id);status(e?"Update failed: "+e.message:"Bug report updated.");if(!e)showManagementCenter("bugs");};
    }
    area.appendChild(card);
  }
}
function showYoutubeSuite(view="studio", skipHistory=false) {
  if (!skipHistory) pushAdminView({ frostAdminView:"youtube-suite", view }, "#admin-youtube-" + view);
  $("adminContent").innerHTML='<button class="secondary" onclick="showDashboard()">← Admin Dashboard</button><div class="fs-admin-hero"><h1>YouTube Studio &amp; Link Fixer</h1><p>Manage uploads, AI editing, publishing and channel links in one workspace.</p></div><div class="fs-subnav"><button onclick="showYoutubeSuite(\'studio\')">▶ YouTube Studio</button><button onclick="showYoutubeSuite(\'links\')">🔗 Link Fixer</button></div><div id="youtubeSuitePanel"></div>';
  if(view==="studio")$("youtubeSuitePanel").innerHTML='<p>Private YouTube workspace. Sign in to manage uploads and publishing.</p><iframe class="fs-youtube-frame" src="youtube-studio.html" title="Frost Survival YouTube Studio"></iframe><p><a href="youtube-studio.html" target="_blank" rel="noopener">Open YouTube Studio in a new tab →</a></p>';
  else {$("youtubeSuitePanel").innerHTML='<div id="youtubeLinkFixerContent"></div>';showYoutubeLinkFixerContent();}
}
async function callAgentVault(action, payload = {}) {
  const { data: s } = await db.auth.getSession();
  if (!s?.session?.access_token) throw new Error("Please sign in again.");
  const { data, error } = await db.functions.invoke("agent-streaming-vault", { body: { action, ...payload }, headers: { Authorization: "Bearer " + s.session.access_token } });
  if (error || data?.error) throw new Error(data?.error || error.message);
  return data;
}

// PRIVATE AGENT + LIVESTREAMING VAULT — GAME-BY-GAME UI
const agentGameCatalog = [
  {key:"Whiteout Survival V4", label:"Whiteout Survival V4", panelUrl:"https://daili.cqwzcj.com/index", liveKey:"Livestreaming Account — Whiteout Survival V4", liveUrl:"https://live-landing.hzcomg.com/", icon:"❄"},
  {key:"Whiteout Survival V5 China", label:"Whiteout Survival V5", panelUrl:"https://admin.wjdr2.top/ops-panel.html", liveKey:"Livestreaming Account — Whiteout Survival V5 China", liveUrl:"", icon:"❄"},
  {key:"Whiteout Survival V5 Europe", label:"Whiteout Survival V5 Europe", panelUrl:"https://panel.europeeu1.com/login", panel2Key:"Whiteout Survival V5 Europe — Voz Pakistan Agent Panel", panel2Name:"Voz Pakistan Agent Panel", liveKey:"Livestreaming Account — Whiteout Survival V5 Europe", liveUrl:"https://promo.europeeu1.com", live2Key:"Livestreaming Account — Whiteout Survival V5 Europe — Account 2", live2Url:"https://promo.europeeu1.com", icon:"🇪🇺"},
  {key:"Whiteout Survival UV V6", label:"Whiteout Survival V6", panelUrl:"https://play.whiteoutsurvivalhq.com/seller", liveKey:"Livestreaming Account — Whiteout Survival UV V6", liveUrl:"", icon:"❄"},
  {key:"KingShot V4", label:"KingShot V4", panelUrl:"https://dlcms.bbwgtg.xyz/login", liveKey:"Livestreaming Account — KingShot V4", liveUrl:"", icon:"👑"},
  {key:"Sword Legend Global", label:"Sword Legend Global", panelUrl:"https://pxy.dlzjzty.com/login", liveKey:"Livestreaming Account — Sword Legend Global", liveUrl:"", icon:"⚔️"},
  {key:"Endless Winter", label:"Endless Winter", panelUrl:"https://endlesswinter.online/agents", liveKey:null, liveUrl:"", icon:"🌨️"},
  {key:"Dark War", label:"Dark War", panelUrl:"https://agent.survivalsb.com/", liveKey:"Livestreaming Account — Dark War", liveUrl:"", icon:"⚔️"}
];
let agentVaultRecords = [];
function agentCopy(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const t=document.createElement("textarea"); t.value=text; t.style.position="fixed"; t.style.opacity="0";
  document.body.appendChild(t); t.select(); const ok=document.execCommand("copy"); t.remove();
  if(!ok) throw new Error("Copy is not available in this browser.");
  return Promise.resolve();
}
async function copyAgentField(id) {
  const el=$(id); if(!el) return;
  try { await agentCopy(el.value || ""); status("Copied."); }
  catch(e) { status("Copy failed: "+e.message); }
}
function openAgentUrlInChrome(id) {
  const value=$(id)?.value?.trim()||"";
  if(!value) return status("Link is not added yet.");
  try {
    const u=new URL(value);
    if(u.protocol!=="https:") return status("Only secure HTTPS links are allowed.");
    if(/Android/i.test(navigator.userAgent)) {
      window.location.href="intent://"+u.host+u.pathname+u.search+u.hash+"#Intent;scheme=https;package=com.android.chrome;end";
    } else {
      const w=window.open(u.href,"_blank","noopener");
      if(!w) status("Allow pop-ups or copy the link.");
    }
  } catch(e) { status("Invalid link: "+e.message); }
}
function showAgentGameList(skipHistory = false) {
  if (!skipHistory) pushAdminView({ frostAdminView: "agents-list" }, "#admin-agents");
  const cards=agentGameCatalog.map((g,i)=>'<button class="agent-game-tile" type="button" onclick="openAgentGame('+i+')"><span class="agent-game-icon">'+g.icon+'</span><span class="agent-game-name">'+safe(g.label)+'</span><span class="agent-game-sub">'+(g.liveKey?"Agent Panel + Live Streaming":"Agent Panel — Live Streaming Coming Later")+'</span><span class="agent-game-arrow">›</span></button>').join("");
  $("agentVaultCards").innerHTML='<div class="agent-game-grid">'+cards+'</div>';
}
async function showAgentStreaming(skipHistory = false) {
  if (!skipHistory) pushAdminView({ frostAdminView: "agents-list" }, "#admin-agents");
  addAdminStyles();
  $("adminContent").innerHTML='<div class="agent-vault-shell"><button class="secondary" onclick="showDashboard()">← Admin Dashboard</button><div class="agent-vault-heading"><span>❄</span><div><h2>Frost Survival</h2><p>Live Streaming &amp; Agent Panels</p></div></div><p class="agent-vault-intro">Choose a game to manage its private Agent Panel and Live Streaming account.</p><div id="agentVaultStatus">Loading secure accounts…</div><div id="agentVaultCards"></div></div>';
  try {
    const result=await callAgentVault("list");
    agentVaultRecords=result.accounts||[];
    if ($("agentVaultStatus")) $("agentVaultStatus").textContent="Secure owner-only vault connected.";
    showAgentGameList();
  } catch(e) { if ($("agentVaultStatus")) $("agentVaultStatus").textContent="Secure vault unavailable: "+e.message; }
}
function getAgentRecord(key) { return agentVaultRecords.find(x=>x.game===key)||{}; }
function openAgentGame(index, skipHistory = false) {
  const g=agentGameCatalog[index]; if(!g) return;
  if (!skipHistory) pushAdminView({ frostAdminView: "agent-detail", agentIndex: index }, "#agent-" + index);
  const panel=getAgentRecord(g.key), panel2=g.panel2Key?getAgentRecord(g.panel2Key):null, live=getAgentRecord(g.liveKey), live2=g.live2Key?getAgentRecord(g.live2Key):null;
  // Voz Pakistan credentials: keep Agent ID blank; the supplied ID belongs in Username.
  const panelId="detailPanel", liveId="detailLive";
  const makeCard=(kind,record,id,url,key,title,cardName)=> {
    const isLive=kind==="live", savedUrl=record.url||url||"";
    return '<section class="agent-detail-card '+(isLive?"live":"panel")+'"><div class="agent-card-title"><span>'+(isLive?"🎥":"🛡️")+'</span><div><h3>'+(isLive?"Live Streaming Account":safe(cardName||"Agent Management Panel"))+'</h3><small>'+(isLive?"Content Creator Account":"Agent / Promoter Account")+'</small></div></div>'+
      '<label>'+(isLive?"Livestreaming URL":"Agent Panel URL")+'</label><div class="agent-url-line"><input class="input" id="'+id+'Url" value="'+safe(savedUrl)+'" '+(isLive?'placeholder="Add private livestreaming URL"':'readonly')+'><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'Url\')">Copy</button></div>'+
      '<div class="agent-link-actions"><button type="button" onclick="openAgentUrlInChrome(\''+id+'Url\')">🌐 Open in Chrome</button><button type="button" class="secondary" onclick="openAgentUrlInChrome(\''+id+'Url\')">Open Link</button></div>'+
      (isLive?(cardName=== "European Version — Account 2"?'<label>Showcase APK UID</label><div class="agent-url-line"><input class="input" id="'+id+'AgentId" value="'+safe(record.agent_id||"")+'" maxlength="120" placeholder="Showcase APK UID"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'AgentId\')">Copy</button></div>':''):'<label>Agent ID</label><div class="agent-url-line"><input class="input" id="'+id+'AgentId" value="'+safe(record.agent_id||"")+'" maxlength="120" placeholder="Optional agent ID"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'AgentId\')">Copy</button></div>')+
      '<label>Username</label><div class="agent-url-line"><input class="input" id="'+id+'User" value="'+safe(record.username||"")+'" maxlength="300" autocomplete="off" placeholder="Add username"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'User\')">Copy</button></div>'+
      (isLive?(cardName=== "European Version — Account 2"?'<label>Referral Code</label><div class="agent-url-line"><input class="input" id="'+id+'Referral" value="'+safe(record.referral_code||"")+'" maxlength="100" placeholder="Referral code"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'Referral\')">Copy</button></div>':''):'<label>Referral / Promo Code</label><div class="agent-url-line"><input class="input" id="'+id+'Referral" value="'+safe(record.referral_code||"")+'" maxlength="100" placeholder="Optional"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'Referral\')">Copy</button></div>')+
      '<label>Password</label><div class="agent-url-line"><input class="input" id="'+id+'Pass" type="password" value="'+safe(record.password||"")+'" maxlength="1000" autocomplete="new-password" placeholder="Add password"><button type="button" class="agent-copy-btn" onclick="copyAgentField(\''+id+'Pass\')">Copy</button><button type="button" class="agent-copy-btn" onclick="toggleAgentPassword(\''+id+'Pass\',this)">Show</button></div>'+
      '<div class="agent-card-actions"><button type="button" onclick="saveAgentAccount(\''+id+'\',\''+safe(key)+'\',this,\''+kind+'\')">🔒 Save Account</button><button type="button" class="secondary" onclick="copyAgentAll(\''+id+'\',\''+safe(title)+'\',\''+kind+'\')">▣ Copy All Details</button></div></section>';
  };
  $("agentVaultCards").innerHTML='<div class="agent-game-banner"><span>'+g.icon+'</span><div><h2>'+safe(g.label)+'</h2><p>'+(g.liveKey?"Agent Panels &amp; Live Streaming Accounts":"Agent Panel — Live Streaming Account Will Be Added Later") +'</p></div></div><div class="agent-detail-grid">'+makeCard("panel",panel,panelId,g.panelUrl,g.key,g.label,g.key==="Endless Winter"?"Endless Winter Agent Panel":"Main Europe Agent Panel")+(g.panel2Key?makeCard("panel",panel2,"detailPanel2",g.panelUrl,g.panel2Key,g.label,g.panel2Name):"")+(g.liveKey?makeCard("live",live,liveId,g.liveUrl,g.liveKey,g.label):"")+ (g.live2Key?makeCard("live",live2,"detailLive2",g.live2Url,g.live2Key,g.label,"European Version — Account 2"):"")+'</div>'+(g.key==="Whiteout Survival V5 Europe"?'<section class="agent-detail-card" style="margin-top:16px"><div class="agent-card-title"><span>🔗</span><div><h3>Europe Promo Link Generator</h3><small>Enter your promo code on the official generator to create an invite link</small></div></div><label>Promo generator URL</label><div class="agent-url-line"><input class="input" id="europePromoGeneratorUrl" value="https://promo.europeeu1.com/" readonly><button type="button" class="agent-copy-btn" onclick="copyAgentField(\'europePromoGeneratorUrl\')">Copy</button></div><div class="agent-link-actions"><a class="agent-copy-btn" href="https://promo.europeeu1.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Open Promo Link Generator ↗</a></div></section>':'');
}
async function copyAgentAll(id,title,kind) {
  const url=$(id+"Url")?.value?.trim()||"", agentId=$(id+"AgentId")?.value?.trim()||"", username=$(id+"User")?.value?.trim()||"", password=$(id+"Pass")?.value||"", referral=$(id+"Referral")?.value?.trim()||"";
  const details=["FROST SURVIVAL — PRIVATE ACCOUNT", "Game: "+title, (kind==="live"?"Livestreaming URL: ":"Agent Panel URL: ")+url];
  if(agentId) details.push("Agent ID: "+agentId);
  details.push("Username: "+username, "Password: "+password);
  if(referral) details.push("Referral / Promo Code: "+referral);
  try { await agentCopy(details.join("\\n")); status("All account details copied."); }
  catch(e) { status("Copy failed: "+e.message); }
}

function toggleAgentPassword(id,b) { const f=$(id); if(!f) return; f.type=f.type==="password"?"text":"password"; b.textContent=f.type==="password"?"Show":"Hide"; }
async function saveAgentAccount(id,game,b,kind) {
  if(b) b.disabled=true;
  try {
    await callAgentVault("save",{game,url:$(id+"Url").value.trim(),agent_id:$(id+"AgentId")?.value.trim()||"",username:$(id+"User").value.trim(),password:$(id+"Pass").value,referral_code:$(id+"Referral")?.value.trim()||""});
    status("Saved securely: "+(kind==="live"?"livestreaming account":"agent panel")+".");
    const refreshed=await callAgentVault("list"); agentVaultRecords=refreshed.accounts||[];
  } catch(e) { status("Save failed: "+e.message); }
  finally { if(b) b.disabled=false; }
}
// AUTH SESSION
// Avoid calling Supabase auth methods from inside onAuthStateChange.
// Login submits directly to Supabase, then refreshes the dashboard.
const authBootTimer = window.setTimeout(() => {
  status("Admin auth is taking too long to initialize. Check your connection, then submit once; an error will be shown if the request fails.");
}, 10000);
refreshAuth().catch(error => {
  console.error("Initial authentication check failed:", error);
  status("Could not check login status: " + (error.message || error));
}).finally(() => window.clearTimeout(authBootTimer));


async function callDeveloper(action, payload = {}) {
  const { data: s } = await db.auth.getSession();
  if (!s?.session?.access_token) throw new Error("Please sign in again.");
  const { data, error } = await db.functions.invoke("admin-developer", {
    body: { action, ...payload },
    headers: { Authorization: "Bearer " + s.session.access_token }
  });
  if (error || data?.error) throw new Error(data?.error || error.message);
  return data;
}
async function showDeveloperDashboard(skipHistory=false) {
  if (!skipHistory) pushAdminView({ frostAdminView:"developer-dashboard" }, "#admin-developer-dashboard");  $("adminContent").innerHTML = '<button class="secondary" onclick="showDashboard()">← Admin Dashboard</button><h2>🔒 Private Developer Dashboard</h2><p>Owner-only controls. Customers cannot access these tools.</p><div class="actions"><button onclick="loadDeveloperDashboard()">Refresh</button></div><div id="developerStats">Loading…</div><div class="admin-section"><h3>Activate Free Premium</h3><form id="freePremiumForm"><label>Customer registered email</label><input class="input" type="email" name="email" required placeholder="customer@example.com"><label>Premium period</label><select class="input" name="cycle"><option value="monthly">1 month — $5 value</option><option value="yearly">1 year — $49.99 value</option></select><button type="submit">Activate Free Premium</button></form><p class="hint">No payment is collected. Owner-granted subscription.</p></div><div id="developerCustomers">Loading customers…</div>';
  $("freePremiumForm").onsubmit = activateFreePremium;
  await loadDeveloperDashboard();
}
async function loadDeveloperDashboard() {
  const stats = $("developerStats"), list = $("developerCustomers");
  if (!stats || !list) return;
  stats.textContent = "Loading…"; list.textContent = "Loading customers and websites…";
  try {
    const d = await callDeveloper("list_customers");
    const users = d.customers || [], sites = d.sites || [], subs = d.subscriptions || [];
    stats.innerHTML = '<div class="admin-game-grid"><div class="admin-record"><h3>'+users.length+'</h3><p>Accounts</p></div><div class="admin-record"><h3>'+sites.length+'</h3><p>Websites</p></div><div class="admin-record"><h3>'+subs.filter(x=>x.plan==="premium"&&x.status==="active").length+'</h3><p>Active Premium</p></div></div>';
    list.innerHTML = users.length ? users.map(u => {
      const us = sites.filter(x=>x.owner_id===u.id), sub = subs.find(x=>x.owner_id===u.id);
      let html = '<div class="admin-record"><h3>'+safe(u.email||"No email")+'</h3><p>Account: '+safe(u.id)+'</p><p>Joined: '+safe(u.created_at||"—")+'</p><p>Plan: '+safe(sub?.plan||"free")+' · '+safe(sub?.status||"free")+' · '+safe(sub?.billing_cycle||"—")+'</p><p>Websites: '+us.length+'</p>';
      us.forEach(site => { html += '<div class="admin-section"><strong>'+safe(site.site_name||site.slug)+'</strong><p>Slug: '+safe(site.slug)+' · '+(site.published?"Published":"Draft")+'</p><button onclick="setCustomerSitePublished(\''+site.id+'\','+(!site.published)+')">'+(site.published?"Unpublish":"Publish")+'</button></div>'; });
      html += '<div class="actions"><button onclick="grantCustomerPremium(\''+u.id+'\',\'monthly\')">Grant 1 Month</button><button onclick="grantCustomerPremium(\''+u.id+'\',\'yearly\')">Grant 1 Year</button>';
      if (sub?.status==="active") html += '<button class="secondary" onclick="changeCustomerSubscription(\''+u.id+'\',\'cancelled\')">Cancel Premium</button>';
      return html+'</div></div>';
    }).join("") : "<p>No customer accounts found.</p>";
  } catch(e) { stats.textContent = "Dashboard error: "+e.message; list.textContent = "Could not load customer data."; }
}
async function activateFreePremium(e) {
  e.preventDefault(); const f=new FormData(e.target), b=e.target.querySelector("button[type=submit]");
  b.disabled=true; status("Activating free Premium…");
  try { const d=await callDeveloper("activate_free_premium",{email:String(f.get("email")).trim().toLowerCase(),cycle:f.get("cycle")}); status("Free Premium activated for "+d.email+"."); e.target.reset(); await loadDeveloperDashboard(); }
  catch(x){status("Activation failed: "+x.message);} finally{b.disabled=false;}
}
async function grantCustomerPremium(userId,cycle) {
  if(!confirm("Grant "+cycle+" Premium for free?"))return;
  try{await callDeveloper("grant_free_premium",{userId,cycle});status("Premium granted.");await loadDeveloperDashboard();}catch(e){status(e.message);}
}
async function changeCustomerSubscription(userId,nextStatus) {
  if(!confirm("Cancel this customer's Premium?"))return;
  try{await callDeveloper("set_subscription_status",{userId,nextStatus});status("Subscription updated.");await loadDeveloperDashboard();}catch(e){status(e.message);}
}
async function setCustomerSitePublished(siteId,published) {
  if(!confirm((published?"Publish":"Unpublish")+" this customer website?"))return;
  try{await callDeveloper("set_site_published",{siteId,published});status("Website updated.");await loadDeveloperDashboard();}catch(e){status(e.message);}
}

let developerAIMessages = [];
let developerAIDrafts = [];
let developerAIThreads = [];
let developerAIThreadId = null;
let developerAIImages = [];
let developerAIBusy = false;
const developerAIStorageKey = "frost-developer-ai-threads-v2-9cd04a06";
let developerAISyncTimer=null;
function saveDeveloperAIThreads() {
  const existing = developerAIThreads.find(t=>t.id===developerAIThreadId);
  if (existing) {
    existing.messages=developerAIMessages;
    existing.drafts=developerAIDrafts;
    existing.updated=Date.now();
    existing.title=(developerAIMessages.find(m=>m.role==="user")?.content||"New chat").slice(0,48);
  }
  try { localStorage.setItem(developerAIStorageKey,JSON.stringify(developerAIThreads.slice(0,12))); }
  catch(e) { status("Local chat backup is full. Cloud save will still be attempted."); }
  if(developerAISyncTimer)clearTimeout(developerAISyncTimer);
  developerAISyncTimer=setTimeout(()=>syncDeveloperAIThread().catch(e=>status("Cloud chat sync failed: "+e.message)),700);
}
async function syncDeveloperAIThread() {
  const t=developerAIThreads.find(x=>x.id===developerAIThreadId);
  if(!t)return;
  const {data:s}=await db.auth.getSession();
  if(!s?.session?.user?.id)throw new Error("Please sign in again.");
  const {error}=await db.from("developer_ai_chats").upsert({
    id:t.id,owner_id:s.session.user.id,title:t.title||"New chat",
    messages:t.messages||[],drafts:t.drafts||[],
    updated_at:new Date(t.updated||Date.now()).toISOString()
  },{onConflict:"owner_id,id"});
  if(error)throw error;
}
async function loadDeveloperAICloudThreads() {
  const {data,error}=await db.from("developer_ai_chats").select("id,title,messages,drafts,updated_at").order("updated_at",{ascending:false}).limit(40);
  if(error)throw error;
  const merged=new Map(developerAIThreads.map(t=>[t.id,t]));
  (data||[]).forEach(row=>{
    const local=merged.get(row.id), cloud={id:row.id,title:row.title,updated:new Date(row.updated_at).getTime(),messages:row.messages||[],drafts:row.drafts||[]};
    if(!local||cloud.updated>Number(local.updated||0))merged.set(row.id,cloud);
  });
  developerAIThreads=[...merged.values()].sort((a,b)=>(b.updated||0)-(a.updated||0)).slice(0,40);
  try{localStorage.setItem(developerAIStorageKey,JSON.stringify(developerAIThreads.slice(0,12)));}catch(_){}
}
function loadDeveloperAIThreads() {
  try {
    const data=JSON.parse(localStorage.getItem(developerAIStorageKey)||"[]");
    developerAIThreads=Array.isArray(data)?data.filter(t=>t&&Array.isArray(t.messages)).slice(0,40):[];
  } catch(e) { developerAIThreads=[]; }
}
function newDeveloperAIChat() {
  if(developerAIBusy)return;
  saveDeveloperAIThreads();
  developerAIThreadId="chat-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
  developerAIMessages=[];developerAIDrafts=[];developerAIImages=[];
  developerAIThreads.unshift({id:developerAIThreadId,title:"New chat",updated:Date.now(),messages:[],drafts:[]});
  saveDeveloperAIThreads();renderDeveloperAI();
}
function openDeveloperAIChat(id) {
  if(developerAIBusy)return;
  saveDeveloperAIThreads();
  const thread=developerAIThreads.find(t=>t.id===id);
  if(!thread)return;
  developerAIThreadId=id;developerAIMessages=thread.messages||[];developerAIDrafts=thread.drafts||[];developerAIImages=[];
  renderDeveloperAI();
}
function deleteDeveloperAIChat() {
  if(developerAIBusy||!confirm("Delete this saved chat from your devices and cloud history?"))return;
  const deletedId=developerAIThreadId;
  developerAIThreads=developerAIThreads.filter(t=>t.id!==deletedId);
  developerAIThreadId=null;developerAIMessages=[];developerAIDrafts=[];
  try{localStorage.setItem(developerAIStorageKey,JSON.stringify(developerAIThreads.slice(0,12)));}catch(e){}
  db.from("developer_ai_chats").delete().eq("id",deletedId).then(({error})=>{if(error)status("Cloud delete failed: "+error.message);});
  if(developerAIThreads.length)openDeveloperAIChat(developerAIThreads[0].id);else newDeveloperAIChat();
}
function renameDeveloperAIChat() {
  const thread=developerAIThreads.find(t=>t.id===developerAIThreadId);if(!thread)return;
  const title=prompt("Name this conversation:",thread.title||"New chat");
  if(title===null)return;
  thread.title=title.trim().slice(0,80)||"New chat";thread.updated=Date.now();
  saveDeveloperAIThreads();renderDeveloperAI();
}
function exportDeveloperAIChat() {
  const blob=new Blob([JSON.stringify({messages:developerAIMessages,drafts:developerAIDrafts},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="developer-ai-chat.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function callDeveloperAI(action,payload={}) {
  const {data:sessionData}=await db.auth.getSession();
  const token=sessionData?.session?.access_token;
  if(!token)throw new Error("Please sign in again.");
  const {data,error}=await db.functions.invoke("admin-ai",{body:{action,...payload},headers:{Authorization:"Bearer "+token}});
  if(error||data?.error)throw new Error(data?.error||error.message);
  return data;
}
async function showDeveloperAI(skipHistory=false) {
  if (!skipHistory) pushAdminView({ frostAdminView:"developer-ai" }, "#admin-developer-ai");  loadDeveloperAIThreads();
  try { await loadDeveloperAICloudThreads(); }
  catch(e) { status("Cloud chat history unavailable; showing local backup. "+e.message); }
  if(developerAIThreads.length){
    const thread=developerAIThreads[0];developerAIThreadId=thread.id;
    developerAIMessages=thread.messages||[];developerAIDrafts=thread.drafts||[];
  }else{
    developerAIThreadId="chat-"+Date.now();
    developerAIMessages=[];developerAIDrafts=[];
    developerAIThreads=[{id:developerAIThreadId,title:"New chat",updated:Date.now(),messages:[],drafts:[]}];
  }
  developerAIImages=[];developerAIBusy=false;
  $("adminContent").innerHTML=`
    <style>
    .frost-ai-layout{display:grid;grid-template-columns:220px minmax(0,1fr);gap:12px;margin-top:12px}
    .frost-ai-history{background:#101c30;border:1px solid #30445e;border-radius:14px;padding:12px;max-height:70vh;overflow:auto}
    .frost-ai-history button{display:block;width:100%;margin:5px 0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .frost-ai-main{min-width:0;background:#101c30;border:1px solid #30445e;border-radius:14px;padding:12px}
    .frost-ai-chat{height:48vh;min-height:290px;overflow:auto;display:flex;flex-direction:column;gap:15px;padding:10px}
    .frost-ai-message{max-width:92%;line-height:1.55;overflow-wrap:anywhere}
    .frost-ai-message.user{align-self:flex-end;background:#263d59;border-radius:16px 16px 3px 16px;padding:10px 14px}
    .frost-ai-message.assistant{align-self:flex-start;padding:10px 4px}
    .frost-ai-message pre{background:#081424;border:1px solid #33465b;border-radius:9px;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere}
    .frost-ai-message .frost-ai-body{white-space:pre-wrap}
    .frost-ai-message button{font-size:12px;padding:5px 9px;margin-top:6px}
    .frost-ai-composer{display:flex;align-items:flex-end;gap:8px}
    .frost-ai-composer textarea{flex:1;min-width:0;resize:vertical;border-radius:12px}
    .frost-ai-attachments{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
    .frost-ai-attachments img,.frost-ai-message img{max-width:130px;max-height:110px;object-fit:contain;border-radius:8px;margin:5px}
    .frost-ai-toolbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between}
    @media(max-width:650px){.frost-ai-layout{grid-template-columns:minmax(0,1fr)}.frost-ai-history{max-height:140px}.frost-ai-chat{height:48vh}.frost-ai-message{max-width:98%}}
    </style>
    <button class="secondary" onclick="showDashboard()">← Admin Dashboard</button>
    <h2>🤖 Developer AI</h2>
    <div class="frost-ai-layout">
      <aside class="frost-ai-history"><button onclick="newDeveloperAIChat()">＋ New chat</button><strong>Chat history</strong><div id="developerAIHistory"></div></aside>
      <section class="frost-ai-main">
        <div class="frost-ai-toolbar"><strong>Frost Developer AI</strong><span><button class="secondary" type="button" onclick="toggleDeveloperThumbnailStudio()">🎨 Thumbnail Studio</button> <button class="secondary" onclick="renameDeveloperAIChat()">✎ Rename</button> <button class="secondary" onclick="exportDeveloperAIChat()">⬇ Save chat</button> <button class="secondary" onclick="deleteDeveloperAIChat()">🗑 Delete</button></span></div>
        <section id="developerThumbnailStudio" class="admin-section" hidden style="margin:12px 0;border-color:#347bd2;background:linear-gradient(145deg,#10213a,#0b1729)">
          <h3>🎨 Private AI Thumbnail Studio</h3>
          <p class="hint">Owner-only image creation for Frost Survival. Creates YouTube-ready 16:9 gaming thumbnails.</p>
          <label for="devThumbGame">Game</label>
          <select class="input" id="devThumbGame"><option>Whiteout Survival V4</option><option>Whiteout Survival V5 China</option><option>Whiteout Survival V5 Europe</option><option>KingShot V4</option><option>Universal 4X</option></select>
          <label for="devThumbTitle">Thumbnail headline</label>
          <input class="input" id="devThumbTitle" maxlength="90" placeholder="e.g. 140K FREE FROST STARS">
          <label for="devThumbPrompt">Describe the thumbnail</label>
          <textarea class="input" id="devThumbPrompt" rows="3" maxlength="1800" placeholder="Describe character, rewards, background, colours, lighting and composition…"></textarea>
          <label for="devThumbStyle">Design style</label>
          <select class="input" id="devThumbStyle"><option value="cinematic">Cinematic 3D gaming poster</option><option value="frost">Frost Survival blue neon style</option><option value="rewards">Bright rewards / giveaway thumbnail</option><option value="arena">Competitive arena / ranking poster</option><option value="minimal">Clean professional gaming design</option><option value="custom">Follow my description</option></select>
          <label for="devThumbReference">Optional reference image</label>
          <input class="input" id="devThumbReference" type="file" accept="image/png,image/jpeg,image/webp">
          <div class="actions"><button id="devThumbGenerate" type="button" onclick="generateDeveloperThumbnail()">✨ Generate Thumbnail</button></div>
          <p id="devThumbStatus" class="hint" aria-live="polite"></p>
          <div id="devThumbResult"></div>
        </section>
        <div id="developerAIChat" class="frost-ai-chat" role="log" aria-live="polite"></div>
        <div id="developerAIDrafts"></div>
        <div id="developerAIPreview" class="frost-ai-attachments"></div>
        <form id="developerAIForm" class="frost-ai-composer">
          <label for="developerAIFile" style="cursor:pointer" title="Upload pictures">📎</label>
          <input id="developerAIFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple style="display:none">
          <textarea id="developerAIInput" rows="2" maxlength="4000" placeholder="Message Developer AI…" aria-label="Message Developer AI"></textarea>
          <button id="developerAISend" type="submit">➤ Send</button>
        </form>
        <p class="hint">Chats sync privately to your admin account and keep a local backup. Replies appear after the model finishes; live token streaming is not enabled yet.</p>
      </section>
    </div>`;
  $("developerAIForm").onsubmit=sendDeveloperAI;
  $("developerAIFile").onchange=addDeveloperAIImages;
  $("devThumbReference").onchange=async e=>{
    const file=e.target.files?.[0];developerThumbnailReference=null;
    if(!file)return;
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>5000000){e.target.value="";status("Reference image must be PNG, JPG or WebP under 5 MB.");return;}
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(file);});
    developerThumbnailReference={data,mime_type:file.type};
  };
  $("developerAIInput").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("developerAIForm").requestSubmit();}};
  renderDeveloperAI();
}
let developerThumbnailReference=null;
function toggleDeveloperThumbnailStudio(){
  const panel=$("developerThumbnailStudio");
  if(!panel)return;
  panel.hidden=!panel.hidden;
  if(!panel.hidden)panel.scrollIntoView({behavior:"smooth",block:"start"});
}
async function generateDeveloperThumbnail(){
  const button=$("devThumbGenerate"),statusBox=$("devThumbStatus"),resultBox=$("devThumbResult");
  const title=$("devThumbTitle").value.trim(),description=$("devThumbPrompt").value.trim();
  if(!title&&!description){statusBox.textContent="Add a headline or describe the thumbnail first.";return;}
  button.disabled=true;statusBox.textContent="Generating your private thumbnail… This may take a little time.";resultBox.innerHTML="";
  try{
    const data=await callDeveloperAI("generate_thumbnail",{
      game:$("devThumbGame").value,title,description,style:$("devThumbStyle").value,
      reference:developerThumbnailReference
    });
    if(!data.image)throw new Error("The image model returned no image. Please try again.");
    const src="data:"+(data.mime_type||"image/png")+";base64,"+data.image;
    resultBox.innerHTML='<div class="admin-section"><img src="'+src+'" alt="Generated Frost Survival thumbnail" style="display:block;width:100%;max-width:760px;height:auto;border-radius:12px"><div class="actions"><a class="btn" download="frost-survival-thumbnail.png" href="'+src+'" style="display:inline-block;text-decoration:none;padding:10px 14px">⬇ Download PNG</a></div></div>';
    statusBox.textContent="Thumbnail generated. Download it to your device.";
  }catch(e){statusBox.textContent="Generation failed: "+e.message;}
  finally{button.disabled=false;}
}
function renderDeveloperAI() {
  const history=$("developerAIHistory");
  if(history)history.innerHTML=developerAIThreads.map(t=>'<button type="button" class="secondary" '+(t.id===developerAIThreadId?'style="border-color:#7aa9ff"':'')+' onclick="openDeveloperAIChat(\''+safe(t.id)+'\')">'+safe(t.title||"New chat")+'</button>').join("");
  const chat=$("developerAIChat");
  if(!chat)return;
  chat.innerHTML=(developerAIMessages.length?"":'<p class="hint">Ask me about your website, games, bugs or announcements.</p>')+
    developerAIMessages.map((m,i)=>{
      const body=safe(m.content||"").replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g,(all,lang,src)=>'<pre><code>'+src+'</code></pre><button type="button" class="secondary" onclick="copyDeveloperAICode('+i+',this)">📋 Copy code</button>');
      return '<div class="frost-ai-message '+(m.role==="user"?"user":"assistant")+'"><strong>'+(m.role==="user"?"You":"✦ Developer AI")+'</strong><div class="frost-ai-body">'+body+'</div>'+
      (Array.isArray(m.images)?m.images.map(src=>'<img src="'+safe(src)+'" alt="Uploaded image">').join(""):"")+
      (m.role==="assistant"?'<button type="button" class="secondary" onclick="copyDeveloperAIMessage('+i+')">📋 Copy message</button>':'')+'</div>';
    }).join("")+
    (developerAIBusy?'<div class="frost-ai-message assistant" role="status">✦ Developer AI is thinking… <span aria-hidden="true">● ● ●</span></div>':"");
  chat.scrollTop=chat.scrollHeight;
  const preview=$("developerAIPreview");
  if(preview)preview.innerHTML=developerAIImages.map((src,i)=>'<div><img src="'+safe(src)+'" alt="Selected image"><button type="button" class="secondary" onclick="removeDeveloperAIImage('+i+')">✕</button></div>').join("");
  const drafts=$("developerAIDrafts");
  if(drafts)drafts.innerHTML=developerAIDrafts.map((d,i)=>'<div class="admin-section"><h3>Announcement draft — '+safe(d.game_name)+'</h3><strong>'+safe(d.title)+'</strong><p style="white-space:pre-wrap">'+safe(d.message)+'</p><p class="hint">Not published yet.</p><button onclick="approveDeveloperAnnouncement('+i+')">Approve & Publish</button><button class="secondary" onclick="discardDeveloperAnnouncement('+i+')">Discard</button></div>').join("");
}
async function addDeveloperAIImages(e) {
  for(const file of Array.from(e.target.files||[]).slice(0,4-developerAIImages.length)){
    if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>4000000){status("Use PNG, JPG, WebP or GIF under 4 MB.");continue;}
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>{
        const img=new Image();img.onload=()=>{
          const scale=Math.min(1,1400/Math.max(img.width,img.height));
          const canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
          canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL("image/jpeg",0.76));
        };img.onerror=reject;img.src=reader.result;
      };reader.onerror=reject;reader.readAsDataURL(file);
    });
    developerAIImages.push(data);
  }
  e.target.value="";renderDeveloperAI();
}
function removeDeveloperAIImage(i){developerAIImages.splice(i,1);renderDeveloperAI();}
async function copyDeveloperAICode(index,button) {
  const content=developerAIMessages[index]?.content||"";
  const blocks=[...content.matchAll(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g)];
  const code=blocks[Number(button?.dataset?.block||0)]?.[1]||blocks[0]?.[1]||"";
  if(!code)return status("No code block found.");
  try{await navigator.clipboard.writeText(code);status("Code copied.");}
  catch(e){const f=document.createElement("textarea");f.value=code;document.body.appendChild(f);f.select();document.execCommand("copy");f.remove();status("Code copied.");}
}
async function copyDeveloperAIMessage(index) {
  const message=developerAIMessages[index];if(!message)return;
  try{await navigator.clipboard.writeText(message.content||"");status("Message copied.");}
  catch(e){const f=document.createElement("textarea");f.value=message.content||"";document.body.appendChild(f);f.select();document.execCommand("copy");f.remove();status("Message copied.");}
}
async function sendDeveloperAI(event) {
  event.preventDefault();if(developerAIBusy)return;
  const input=$("developerAIInput"),button=$("developerAISend");
  const message=input.value.trim(),images=developerAIImages.slice();
  if(!message&&!images.length)return;
  developerAIMessages.push({role:"user",content:message||"Please analyze these pictures.",...(images.length?{images}:{})});
  input.value="";developerAIImages=[];developerAIBusy=true;button.disabled=true;
  saveDeveloperAIThreads();renderDeveloperAI();
  try{
    const result=await callDeveloperAI("chat",{messages:developerAIMessages});
    developerAIMessages.push({role:"assistant",content:result.reply||"No response received."});
    developerAIDrafts.push(...(result.pending_actions||[]));
  }catch(error){developerAIMessages.push({role:"assistant",content:"I couldn't connect: "+error.message});}
  finally{developerAIBusy=false;button.disabled=false;saveDeveloperAIThreads();renderDeveloperAI();}
}
async function approveDeveloperAnnouncement(index) {
  const draft=developerAIDrafts[index];
  if(!draft) return;
  if(!confirm("Publish this announcement to "+draft.game_name+"?")) return;
  try {
    await callDeveloperAI("publish_announcement",draft);
    developerAIDrafts.splice(index,1);
    developerAIMessages.push({role:"assistant",content:"Announcement published successfully to "+draft.game_name+"."});
    saveDeveloperAIThreads();
    renderDeveloperAI();
    status("Announcement published.");
  } catch(error) { status("Publish failed: "+error.message); }
}
function discardDeveloperAnnouncement(index) {
  developerAIDrafts.splice(index,1);
  renderDeveloperAI();
}

let youtubeLinkScan = null;
let youtubeRetryJob = null;
let youtubeLinkBatchJob = null;
let youtubeVideoSelection = new Set();
let youtubeVisibleVideoCount = 254;
function showYoutubeLinkFixerContent() {
  youtubeLinkScan = null;
  if (!window.__frostYoutubeFixerHistory) {
    history.pushState({ frostAdminView: "youtube-links" }, "", "#youtube-links");
    window.__frostYoutubeFixerHistory = true;
  }
  $("youtubeLinkFixerContent").innerHTML = `
    <button class="secondary" onclick="showYoutubeSuite('studio')">← YouTube Studio & Link Fixer</button>
    <h2>🔗 YouTube Video & Description Manager</h2>
    <p>Scan every uploaded video, inspect its complete description and links, replace only selected links, or edit a complete description.</p>
    <div class="admin-section">
      <div class="actions">
        <a class="btn" id="youtubeConnectAction" href="youtube-studio.html" style="display:none">Connect YouTube</a>
        <button id="youtubeScanBtn" onclick="scanYoutubeOldLinks()">Load All Channel Videos</button>
      </div>
      <p class="hint" id="youtubeConnectionHint">Checking YouTube connection…</p>
    </div>
    <div id="youtubeLinkResults"></div>
  `;
  refreshYoutubeManagerConnection();
}
async function refreshYoutubeManagerConnection() {
  const action = $("youtubeConnectAction");
  const hint = $("youtubeConnectionHint");
  if (!action || !hint) return;
  action.style.display = "none";
  try {
    const { data: sessionData } = await db.auth.getSession();
    const session = sessionData?.session;
    if (!session || session.user.id !== ADMIN_UID) {
      hint.textContent = "Admin session unavailable. Sign in again to manage YouTube videos.";
      action.style.display = "inline-block";
      return;
    }
    const response = await fetch(SUPABASE_URL + "/functions/v1/youtube-oauth-status", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + session.access_token,
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json"
      },
      body: "{}"
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Connection status check failed");
    if (data.connected) {
      action.style.display = "none";
      hint.textContent = "YouTube is connected. Videos are loaded from your connected channel.";
    } else {
      action.style.display = "inline-block";
      hint.textContent = "YouTube is disconnected. Connect YouTube to load and manage channel videos.";
    }
  } catch (error) {
    action.hidden = false;
    hint.textContent = "Could not verify YouTube connection. Reconnect YouTube if video loading fails.";
  }
}
function renderAdminHistoryState(state) {
  const view = state && state.frostAdminView;
  if (view === "dashboard") { showDashboard(true); return; }
  if (view === "game") { openGame(Number(state.gameIndex), true); return; }
  if (view === "game-section") {
    const index = Number(state.gameIndex);
    if (Number.isInteger(index) && games[index]) {
      selectedGame = games[index];
      openGame(index, true).then(() => showGameSection(state.section || "settings", true));
    }
    return;
  }
  if (view === "tab") { showTab(state.tab, true); return; }
  if (view === "management") { showManagementCenter(state.view || "apps", true); return; }
  if (view === "youtube-suite") { showYoutubeSuite(state.view || "studio", true); return; }
  if (view === "growth") { showGrowthCenter(state.view || "home", true); return; }
  if (view === "developer-dashboard") { showDeveloperDashboard(true); return; }
  if (view === "developer-ai") { showDeveloperAI(true); return; }
  if (view === "agents-list") { showAgentStreaming(true); return; }
  if (view === "agent-detail") { openAgentGame(Number(state.agentIndex), true); return; }
}
function pushAdminView(state, hash) {
  if (!window.__frostAdminStack || !window.__frostAdminStack.length) {
    window.__frostAdminStack = [{ frostAdminView: "dashboard" }];
  }
  // Keep URL history and the internal stack in sync for every admin sub-page.
  window.__frostAdminStack.push(state);
  history.pushState(state, "", hash);
}
function adminGoBack() {
  const backControl = $("adminBackButton");
  if (backControl) backControl.style.display = "inline-flex";
  const stack = window.__frostAdminStack || [];
  if (stack.length > 1) {
    stack.pop();
    const previous = stack[stack.length - 1];
    history.replaceState(previous, "", location.pathname + location.search + (previous.frostAdminView === "dashboard" ? "" : "#admin-back"));
    renderAdminHistoryState(previous);
  } else {
    // Stay inside Admin Console; never jump directly to the public homepage.
    showDashboard(true);
  }
}
const adminBackControl = $("adminBackButton");
if (adminBackControl) {
  // Keep exactly one Back control visible above every admin page.
  document.body.appendChild(adminBackControl);
  adminBackControl.type = "button";
  adminBackControl.textContent = "← Back";
  adminBackControl.style.cssText = "position:fixed!important;left:16px!important;bottom:calc(18px + env(safe-area-inset-bottom))!important;z-index:2147483000!important;display:inline-flex!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;padding:12px 20px!important;border-radius:999px!important;background:#087fc4!important;color:#fff!important;border:2px solid #39bfe9!important;box-shadow:0 4px 18px #0005!important;font-weight:800!important;";
  adminBackControl.addEventListener("click", adminGoBack);
} else {
  console.error("Admin Back button element is missing from admin.html");
}
window.addEventListener("popstate", event => {
  // Browser/device Back also follows the same in-admin navigation stack.
  const stack = window.__frostAdminStack || [];
  if (stack.length > 1) {
    stack.pop();
    renderAdminHistoryState(stack[stack.length - 1]);
  } else {
    showDashboard(true);
  }
});
async function youtubeLinkRequest(action, payload = {}) {
  const { data: sessionData } = await db.auth.getSession();
  const access = sessionData?.session?.access_token;
  if (!access) throw new Error("Please sign in again.");
  const { data, error } = await db.functions.invoke("youtube-link-replacer", {
    body: { action, ...payload }, headers: { Authorization: "Bearer " + access }
  });
  if (error) {
    let detail = "";
    const response = error.context;
    if (response) {
      try {
        let raw = "";
        if (typeof response.clone === "function") raw = await response.clone().text();
        else if (typeof response.text === "function") raw = await response.text();
        if (raw) {
          try { const body = JSON.parse(raw); detail = body?.error || body?.message || raw; }
          catch (_) { detail = raw; }
        }
      } catch (readError) { detail = "Could not read server error response: " + String(readError?.message || readError); }
    }
    const statusCode = response?.status;
    const base = error.message || "Request failed";
    throw new Error(base + (statusCode ? " (HTTP " + statusCode + ")" : "") + (detail ? ": " + detail : ""));
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
async function scanYoutubeOldLinks() {
  const btn = $("youtubeScanBtn"), area = $("youtubeLinkResults");
  if (btn) btn.disabled = true;
  area.textContent = "Starting full channel link audit…";
  try {
    const allVideos = [];
    let pageToken = "";
    let pageNumber = 0;
    do {
      const page = await youtubeLinkRequest("scan", pageToken ? { pageToken } : {});
      allVideos.push(...(page.videos || []));
      pageToken = page.nextPageToken || "";
      pageNumber++;
      area.textContent = "Scanning all channel videos… " + allVideos.length + " videos checked (" + pageNumber + " batches).";
    } while (pageToken);
    const uniqueLinks = Array.from(new Set(allVideos.flatMap(v => v.links || [])));
    const oldLinks = uniqueLinks.filter(link => !link.includes("discord.gg/ghTQ9FeM6W") && !link.includes("discord.gg/NvVr9JpE4h"));
    const oldOccurrences = allVideos.reduce((n, v) => n + Number(v.occurrences || 0), 0);
    youtubeLinkScan = { totalVideos: allVideos.length, matchedVideos: allVideos.filter(v => v.occurrences > 0).length,
      totalOccurrences: oldOccurrences, videos: allVideos, uniqueLinks, oldLinks };
    renderYoutubeLinkMatches();
  } catch (e) {
    area.innerHTML = '<div class="admin-record"><strong>Could not complete channel scan</strong><p>' + safe(e.message) + '</p><p>Try again. Each batch now scans up to 50 videos to avoid long request timeouts.</p></div>';
  } finally { if (btn) btn.disabled = false; }
}
function renderYoutubeLinkMatches() {
  const area = $("youtubeLinkResults"), scan = youtubeLinkScan;
  if (!area || !scan) return;
  const videos = scan.videos || [];
  area.innerHTML = `
    <style>
      .ytm{display:grid;gap:14px;margin-top:14px}.ytm-card{background:var(--card,rgba(20,30,48,.72));border:1px solid var(--line,rgba(150,170,200,.2));border-radius:14px;padding:14px}
      .ytm-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.ytm-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .ytm-stat{padding:12px;border-radius:10px;background:rgba(120,150,190,.10);text-align:center}.ytm-stat strong{display:block;font-size:21px}.ytm-search{width:100%;box-sizing:border-box;padding:13px;border-radius:10px;border:1px solid var(--line,rgba(150,170,200,.3));background:var(--input,rgba(0,0,0,.15));color:inherit;font-size:16px}
      .ytm-video{padding:12px 0;border-top:1px solid var(--line,rgba(150,170,200,.18))}.ytm-video:first-child{border-top:0}.ytm-video label{display:flex;gap:10px;align-items:flex-start}.ytm-video input[type=checkbox]{width:auto;margin-top:4px}.ytm-muted{opacity:.75;font-size:13px}.ytm details summary{cursor:pointer;font-weight:600;padding:8px 0}.ytm textarea{width:100%;box-sizing:border-box}.ytm-actions{display:flex;gap:8px;flex-wrap:wrap}
      @media(max-width:520px){.ytm-stats{grid-template-columns:repeat(3,minmax(0,1fr))}.ytm-stat{padding:9px 4px}.ytm-stat strong{font-size:18px}}
    </style>
    <div class="ytm">
      <section class="ytm-card">
        <div class="ytm-top"><strong>Channel overview</strong><span class="ytm-muted">Connected channel</span></div>
        <div class="ytm-stats">
          <div class="ytm-stat"><strong>${videos.length}</strong><span class="ytm-muted">Videos loaded</span></div>
          <div class="ytm-stat"><strong>${Number(scan.uniqueLinks?.length || 0)}</strong><span class="ytm-muted">Unique links</span></div>
          <div class="ytm-stat"><strong>${Number(scan.totalOccurrences || 0)}</strong><span class="ytm-muted">Old invites</span></div>
        </div>
        <div class="ytm-actions" style="margin-top:12px">
          <button type="button" onclick="selectAllYoutubeMatches(true)">Select all videos</button>
          <button type="button" class="secondary" onclick="selectAllYoutubeMatches(false)">Clear selection</button>
        </div>
        <p class="ytm-muted" style="margin-bottom:0">Choose videos below, then use the actions when needed.</p>
      </section>

      <section class="ytm-card">
        <strong>Post your Frost Survival comment</strong>
        <p class="ytm-muted">Post to selected videos, or choose all videos. Review the text before posting.</p>
        <details style="margin-top:8px"><summary>View / edit promotional comment</summary>
          <textarea id="youtubeBulkComment" rows="10" placeholder="Write the comment to post on selected videos">❄️ Join the Frost Survival Community!

🎮 Join our Discord for updates, support, gift codes and community events:
https://discord.gg/ghTQ9FeM6W

🌐 Official Website:
https://frostsurvival.com/

Subscribe and stay connected with Frost Survival! ❤️</textarea>
        </details>
        <div class="ytm-actions" style="margin-top:10px">
          <button id="youtubePostCommentBtn" onclick="postYoutubeComments()">Post to selected</button>
          <button type="button" class="secondary" onclick="postYoutubeCommentsToAll()">Post to all videos</button>
        </div>
        <div id="youtubePostCommentProgress" class="admin-record" aria-live="polite" style="margin-top:10px;display:none"></div>
        <div id="youtubeBatchResults" class="admin-section" aria-live="polite"></div>
      </section>

      <section class="ytm-card" id="youtubeCommentManager">
        <strong>💬 Discord Link Replacer — YouTube Comments</strong>
        <p class="ytm-muted">Scan once, review old comments, set the new invite, then replace. Progress is saved on this device so you can resume after quota resets.</p>
        <div class="ytm-actions"><button id="youtubeScanCommentsBtn" type="button" onclick="scanYoutubeDiscordComments(false)">1. Scan / continue scan</button></div>
        <div id="youtubeCommentResults" style="margin-top:12px"></div>
        <div id="youtubeCommentReplaceControls" hidden style="margin-top:14px">
          <label for="youtubeCommentNewLink"><strong>2. New Discord invite</strong></label>
          <input id="youtubeCommentNewLink" type="url" value="https://discord.gg/ghTQ9FeM6W" placeholder="https://discord.gg/your-invite">
          <div class="ytm-actions" style="margin-top:10px">
            <button id="youtubeReplaceAllCommentsBtn" type="button" onclick="replaceAllYoutubeDiscordComments(false)">3. Replace all remaining links</button>
            <button id="youtubeResumeCommentsBtn" type="button" onclick="replaceAllYoutubeDiscordComments(true)">Resume unfinished replacements</button>
          </div>
        </div>
        <div id="youtubeCommentEditProgress" class="admin-record" aria-live="polite" style="margin-top:10px;display:none"></div>
        <details id="youtubeCommentHistoryPanel" style="margin-top:16px" open>
          <summary><strong>📚 Comment History — previous tasks, results & remaining work</strong></summary>
          <p class="ytm-muted">Open an old task to review its comments, change its replacement invite, and retry unfinished comments.</p>
          <div id="youtubeCommentHistory"></div>
        </details>
      </section>

      <section class="ytm-card">
        <strong>Find a video</strong>
        <p class="ytm-muted">Search by any part of the title. Approximate matches are shown first.</p>
        <input id="youtubeVideoSearch" class="ytm-search" type="search" placeholder="Search videos by title…" oninput="filterYoutubeVideos(this.value)">
        <div class="ytm-actions" style="margin-top:10px">
          <button type="button" class="secondary" onclick="scanYoutubeOldLinks()">Refresh video list</button>
          <button type="button" class="secondary" onclick="selectAllYoutubeMatches(true)">Select all</button>
          <button type="button" class="secondary" onclick="selectAllYoutubeMatches(false)">Select none</button>
        </div>
        <div id="youtubeMatchList" style="margin-top:12px">
          ${videos.slice(0, youtubeVisibleVideoCount).map(v => renderYoutubeVideoRow(v)).join("")}
        </div>
        ${videos.length > youtubeVisibleVideoCount ? '<button type="button" class="secondary" onclick="showMoreYoutubeVideos()">Show 10 more videos (' + (videos.length - youtubeVisibleVideoCount) + ' remaining)</button>' : ''}
        <p class="ytm-muted" id="youtubeVideoCount" style="margin-bottom:0">Showing ${Math.min(videos.length, youtubeVisibleVideoCount)} of ${videos.length} videos. Select all includes every video.</p>
      </section>

      <section class="ytm-card" id="youtubeDescriptionManager">
        <strong>📝 Description Link Replacer</strong>
        <p class="ytm-muted">Scan channel descriptions, enter old links and their replacements (one per line), preview, then update all matching descriptions. Existing text is preserved.</p>
        <div class="ytm-actions"><button type="button" onclick="scanYoutubeDescriptionLinks()">1. Scan descriptions for old links</button></div>
        <div id="youtubeDescriptionScanSummary" class="admin-record">Run Load All Channel Videos first.</div>
        <label>Old links to find (one per line)</label><textarea id="youtubeDescriptionOldLinks" rows="3" placeholder="https://discord.gg/oldInvite"></textarea>
        <label>Replacement links (same order, one per line)</label><textarea id="youtubeDescriptionNewLinks" rows="3" placeholder="https://discord.gg/ghTQ9FeM6W"></textarea>
        <p class="ytm-muted">Each old link is replaced by the new link on the same line. Leave old links empty to append the new links to descriptions.</p>
        <div class="ytm-actions"><button type="button" onclick="previewYoutubeDescriptionChanges()">2. Preview changes</button><button type="button" onclick="startYoutubeDescriptionReplacement()">3. Replace links in matching descriptions</button><button type="button" class="secondary" onclick="resumeYoutubeDescriptionReplacement()">Resume remaining</button></div>
        <div id="youtubeDescriptionPreview"></div><div id="youtubeDescriptionTaskProgress" class="admin-record" aria-live="polite"></div>
      </section>
      <section class="ytm-card" id="youtubeOverallHistory"><strong>📚 Overall YouTube History</strong><p class="ytm-muted">Description edits, comment link replacements, promotional comments and link-fixer tasks with completed, failed and remaining counts.</p><div id="youtubeOverallHistoryList"></div></section>
      <details class="ytm-card">
        <summary><strong>Advanced tools — descriptions & link audit</strong></summary>
        <p class="ytm-muted">Replace old Discord invites without changing other description text.</p>
        <label>New Discord invite</label><input id="youtubeNewLink" value="https://discord.gg/ghTQ9FeM6W" placeholder="New Discord invite">
        <button id="youtubeApplyBtn" onclick="applyYoutubeLinkFix()">Replace invites in selected videos</button>
        <div id="youtubeLinkProgress" class="admin-record" aria-live="polite" style="margin-top:10px;display:none"></div>
        <hr>
        <label>Detected links</label>
        <select id="youtubeDetectedLink"><option value="">Choose a link to inspect</option>${(scan.uniqueLinks || []).map(link => '<option value="' + safe(link) + '">' + safe(link) + '</option>').join("")}</select>
        <hr>
        <p class="ytm-muted">Comment editing is available in the YouTube Comments Manager above.</p>
        <hr>
        <label>Replace entire description (use carefully)</label>
        <textarea id="youtubeBulkDescription" rows="5" placeholder="Enter the complete description"></textarea>
        <button class="danger" id="youtubeBulkDescriptionBtn" onclick="applyYoutubeBulkDescription()">Replace full descriptions of selected videos</button>
        <div id="youtubeDescriptionProgress" class="admin-record" aria-live="polite" style="margin-top:10px;display:none"></div>
      </details>
    </div>
  `;
}
function renderYoutubeVideoRow(v) {
  return `<div class="ytm-video" data-youtube-video-row="${safe(v.id)}">
    <label><input type="checkbox" class="youtube-link-choice" value="${safe(v.id)}" ${youtubeVideoSelection.has(v.id) ? "checked" : ""} onchange="toggleYoutubeVideoSelection(this)">
      <span><strong>${safe(v.title)}</strong><br><span class="ytm-muted">${Number(v.occurrences || 0)} old invite(s) in description</span></span>
    </label>
    <div class="ytm-actions" style="margin:7px 0 0 26px"><a href="${safe(v.url)}" target="_blank" rel="noopener">Open video</a></div>
    <details style="margin-left:26px"><summary>View / edit description & links</summary>
      <p class="ytm-muted">${v.links?.length ? v.links.map(link => '<code>' + safe(link) + '</code>').join(' · ') : 'No links detected'}</p>
      <textarea id="youtube-description-${safe(v.id)}" rows="6">${safe(v.description)}</textarea>
      <button onclick="saveYoutubeVideoDescription('${safe(v.id)}')">Save description</button>
    </details>
  </div>`;
}
function filterYoutubeVideos(query) {
  const list = $("youtubeMatchList");
  if (!list || !youtubeLinkScan) return;
  const q = String(query || "").toLowerCase().trim();
  const videos = youtubeLinkScan.videos || [];
  const scored = videos.map(v => {
    const title = String(v.title || "").toLowerCase();
    let score = 0;
    if (!q) score = 1;
    else if (title.includes(q)) score = 100 + q.length;
    else {
      const words = q.split(/\\s+/).filter(Boolean);
      score = words.reduce((n, word) => n + (title.includes(word) ? 12 : 0), 0);
      if (title.split(/\\s+/).some(word => word.startsWith(q))) score += 8;
      if (score && title.length) score -= Math.min(5, Math.abs(title.length - q.length) / 20);
    }
    return { video:v, score };
  }).filter(x => !q || x.score > 0).sort((a,b) => b.score-a.score);
  const matches = scored.map(x=>x.video);
  list.innerHTML = matches.length ? matches.map(v=>renderYoutubeVideoRow(v)).join("") : '<p class="ytm-muted">No close title matches found.</p>';
  const count = $("youtubeVideoCount");
  if (count) count.textContent = q ? matches.length + " closest matches from " + videos.length + " videos." : "Showing all " + matches.length + " videos.";
}

function selectAllYoutubeMatches(checked) {
  youtubeVideoSelection = new Set(checked ? (youtubeLinkScan?.videos || []).map(v => v.id) : []);
  document.querySelectorAll(".youtube-link-choice").forEach(el => { el.checked = checked; });
}
function toggleYoutubeVideoSelection(input) {
  if (input.checked) youtubeVideoSelection.add(input.value);
  else youtubeVideoSelection.delete(input.value);
}
function showMoreYoutubeVideos() {
  youtubeVisibleVideoCount += 10;
  renderYoutubeLinkMatches();
}
function selectedYoutubeIds() {
  return Array.from(youtubeVideoSelection);
}

function renderYoutubeBatchResults(result, operation) {
  const area = $("youtubeBatchResults");
  if (!area) return;
  const done = result.succeeded || [];
  const failed = result.failed || [];
  area.innerHTML = `
    <h3>${operation} — results</h3>
    <p><strong>Done:</strong> ${done.length} · <strong>Not done:</strong> ${failed.length} · <strong>Attempted:</strong> ${result.attempted || done.length + failed.length}</p>
    <div class="admin-record"><h4>Completed successfully (${done.length})</h4>
      ${done.length ? done.map(v => '<p>✓ ' + safe(v.title) + ' — <a href="https://www.youtube.com/watch?v=' + safe(v.id) + '" target="_blank" rel="noopener">Open video</a></p>').join("") : '<p>None yet.</p>'}
    </div>
    <div class="admin-record"><h4>Not completed (${failed.length})</h4>
      ${failed.length ? failed.map(v => '<p>✕ ' + safe(v.title) + ' — ' + safe(v.error) + '</p>').join("") : '<p>All selected videos completed.</p>'}
    </div>
    ${failed.length ? '<button onclick="retryFailedYoutubeBatch()">Retry failed videos (' + failed.length + ')</button>' : ''}
  `;
}
async function runYoutubeBatch(action, payload, label) {
  const result = await youtubeLinkRequest(action, payload);
  youtubeRetryJob = result.failed?.length ? { action, payload: { ...payload, videoIds: result.failed.map(v => v.id) }, label } : null;
  renderYoutubeBatchResults(result, label);
  await scanYoutubeOldLinks();
  renderYoutubeBatchResults(result, label);
  return result;
}
async function retryFailedYoutubeBatch() {
  if (!youtubeRetryJob) return;
  const job = youtubeRetryJob;
  const area = $("youtubeBatchResults");
  if (area) area.textContent = "Retrying videos that were not completed…";
  try { await runYoutubeBatch(job.action, job.payload, job.label + " — retry"); }
  catch (e) { if (area) area.textContent = "Retry failed: " + e.message; }
}
function renderYoutubeLinkProgress() {
  const area = $("youtubeLinkProgress"), job = youtubeLinkBatchJob;
  if (!area || !job) return;
  area.style.display = "block";
  const remaining = Math.max(0, job.total - job.processed);
  const percent = job.total ? Math.round(job.processed / job.total * 100) : 100;
  const batchSize = 50;
  const batchNumber = Math.min(Math.ceil(job.processed / batchSize), Math.ceil(job.total / batchSize));
  area.innerHTML =
    '<h4>Discord invite replacement progress</h4>' +
    '<p><strong>Completed:</strong> ' + job.succeeded.length +
    ' · <strong>Failed:</strong> ' + job.failed.length +
    ' · <strong>Remaining:</strong> ' + remaining + ' of ' + job.total + ' videos</p>' +
    '<div style="height:12px;background:#18334d;border-radius:8px;overflow:hidden"><div style="height:100%;width:' + percent + '%;background:#1685ff"></div></div>' +
    '<p>' + percent + '% complete · Batch ' + batchNumber + ' of ' + Math.ceil(job.total / batchSize) +
    (job.processing ? ' · Working automatically…' : '') + '</p>' +
    (job.processing ? '<p>Keep this page open while the automatic batches run. You can switch tabs, but closing this page stops the run.</p>' :
      (remaining ? '<button type="button" onclick="processNextYoutubeLinkBatch()">Resume remaining videos (' + remaining + ')</button>' :
        '<p><strong>All selected videos processed.</strong></p>')) +
    (job.failed.length ? '<button type="button" class="secondary" onclick="retryFailedYoutubeLinks()">Retry failed videos (' + job.failed.length + ')</button>' : '') +
    (job.failed.length ? '<div class="admin-section" style="border-color:#b45353"><h4>Failed videos (' + job.failed.length + ')</h4><p>Here are the errors returned for the failed videos. Send me a screenshot of the first few lines.</p>' +
      job.failed.slice(0, 20).map((v, i) => '<div class="admin-record"><strong>' + (i + 1) + '. ' + safe(v.title || v.id) + '</strong><p><strong>Error:</strong> ' + safe(v.error || 'No error details returned.') + '</p><small>Video ID: ' + safe(v.id || '') + '</small></div>').join('') +
      (job.failed.length > 20 ? '<p>Showing first 20 of ' + job.failed.length + ' failed videos.</p>' : '') + '</div>' : '');
}
async function processNextYoutubeLinkBatch() {
  const job = youtubeLinkBatchJob;
  if (!job || job.processing || job.processed >= job.total) return;
  job.processing = true;
  const button = $("youtubeApplyBtn");
  if (button) button.disabled = true;
  renderYoutubeLinkProgress();

  try {
    // Automatically continue through every 50-video batch; no manual click is needed.
    while (job.processed < job.total) {
      const batch = job.videoIds.slice(job.processed, job.processed + 50);
      const batchNo = Math.floor(job.processed / 50) + 1;
      renderYoutubeLinkProgress();
      status('Updating batch ' + batchNo + ' of ' + Math.ceil(job.total / 50) +
        ' (' + batch.length + ' videos). ' + job.processed + ' of ' + job.total + ' processed…');
      try {
        const result = await youtubeLinkRequest("apply-links", {
          videoIds: batch,
          replacements: job.replacements
        });
        const succeeded = result.succeeded || [];
        const failed = result.failed || [];
        job.succeeded.push(...succeeded);
        job.failed.push(...failed);
        const accounted = succeeded.length + failed.length;
        if (accounted < batch.length) {
          job.failed.push(...batch.slice(accounted).map(id => ({
            id, title: id, error: "No result returned by YouTube."
          })));
        }
      } catch (error) {
        // A failed batch is recorded and the following batch still proceeds.
        job.failed.push(...batch.map(id => ({
          id, title: id, error: error.message || "Batch request failed."
        })));
      }
      job.processed += batch.length;
      renderYoutubeLinkProgress();
      status('Automatic update: ' + job.succeeded.length + ' completed, ' +
        job.failed.length + ' failed, ' + (job.total - job.processed) + ' remaining.');
    }

    youtubeRetryJob = job.failed.length ? {
      action: "apply-links",
      payload: { videoIds: job.failed.map(v => v.id), replacements: job.replacements },
      label: "Discord invite replacement"
    } : null;

    status('All batches finished: ' + job.succeeded.length + ' completed, ' +
      job.failed.length + ' failed.');
    renderYoutubeLinkProgress();
    await scanYoutubeOldLinks();
    renderYoutubeLinkProgress();
  } finally {
    job.processing = false;
    if (button) button.disabled = false;
    renderYoutubeLinkProgress();
  }
}
async function retryFailedYoutubeLinks() {
  const current = youtubeLinkBatchJob;
  if (!current || !current.failed.length || current.processing) return;
  const failedIds = Array.from(new Set(current.failed.map(v => v.id).filter(Boolean)));
  if (!failedIds.length) return status("There are no retryable failed video IDs.");
  if (!confirm("Retry " + failedIds.length + " failed videos? They will run automatically in batches of 50.")) return;
  youtubeLinkBatchJob = {
    videoIds: failedIds,
    replacements: current.replacements,
    total: failedIds.length,
    processed: 0,
    succeeded: [],
    failed: [],
    processing: false
  };
  await processNextYoutubeLinkBatch();
}
async function applyYoutubeLinkFix() {
  const ids = selectedYoutubeIds();
  const newLink = $("youtubeNewLink")?.value.trim();
  if (!ids.length) return status("Select at least one video.");
  if (!newLink) return status("Enter the new Discord invite link.");
  const replacements = [];
  if (!confirm("Replace EVERY Discord server invite link, regardless of invite code, with the new link in " + ids.length + " selected descriptions? All videos will run automatically in batches of 50.")) return;
  youtubeLinkBatchJob = { videoIds: ids, replacements, total: ids.length, processed: 0, succeeded: [], failed: [], processing: false };
  await processNextYoutubeLinkBatch();
}

// Description replacement jobs and a shared activity history.
const YT_DESCRIPTION_JOB_KEY="frost_youtube_description_job_v1";
const YT_OVERALL_HISTORY_KEY="frost_youtube_overall_history_v1";
let youtubeDescriptionJob=(()=>{try{return JSON.parse(localStorage.getItem(YT_DESCRIPTION_JOB_KEY)||"null")}catch(_){return null}})();
let youtubeOverallHistory=(()=>{try{return JSON.parse(localStorage.getItem(YT_OVERALL_HISTORY_KEY)||"[]")}catch(_){return []}})();
let youtubeDescriptionMatches=[];
function persistYoutubeOverallHistory(){try{localStorage.setItem(YT_OVERALL_HISTORY_KEY,JSON.stringify(youtubeOverallHistory.slice(0,30)))}catch(_){}}
function upsertYoutubeOverallHistory(item){const record={...item,updatedAt:new Date().toISOString()};const i=youtubeOverallHistory.findIndex(x=>x.id===record.id);if(i>=0)youtubeOverallHistory[i]=record;else youtubeOverallHistory.unshift(record);youtubeOverallHistory=youtubeOverallHistory.slice(0,30);persistYoutubeOverallHistory();renderYoutubeOverallHistory()}
function renderYoutubeOverallHistory(){
 const area=$("youtubeOverallHistoryList");if(!area)return;
 const comments=(youtubeCommentHistory||[]).map(h=>({id:"comment-"+h.jobId,type:"Comment link replacement",updatedAt:h.updatedAt||h.createdAt,status:h.status,scanned:h.scanned,completed:h.updated,failed:h.failed,remaining:h.remaining,detail:"New invite: "+(h.newLink||"not set"),action:'<button type="button" onclick="loadYoutubeCommentHistoryTask('+JSON.stringify(h.jobId)+')">Open / edit / resume</button>'}));
 const entries=[...youtubeOverallHistory,...comments].sort((a,b)=>new Date(b.updatedAt||0)-new Date(a.updatedAt||0)).slice(0,30);
 area.innerHTML=entries.length?entries.map(h=>'<div class="admin-record"><strong>'+safe(h.type)+'</strong><p>'+safe(new Date(h.updatedAt).toLocaleString())+' · '+safe(h.status||"Saved")+'</p><p>Scanned: '+Number(h.scanned||0)+' · Completed: '+Number(h.completed||0)+' · Failed: '+Number(h.failed||0)+' · Remaining: '+Number(h.remaining||0)+'</p><p>'+safe(h.detail||"")+'</p>'+(h.action||"")+'</div>').join(""):'<p class="ytm-muted">No previous YouTube tasks yet.</p>';
}
function saveYoutubeDescriptionJob(){const j=youtubeDescriptionJob;if(!j)return;try{localStorage.setItem(YT_DESCRIPTION_JOB_KEY,JSON.stringify(j))}catch(_){}upsertYoutubeOverallHistory({id:j.id,type:"Description link replacement",status:j.status,scanned:j.items.length,completed:j.completed.length,failed:j.failed.length,remaining:j.pending.length,detail:"Old: "+j.oldLinks.join(", ")+" · New: "+j.newLinks.join(", ")})}
function getYoutubeDescriptionPlan(){
 const oldLinks=($("youtubeDescriptionOldLinks")?.value||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const newLinks=($("youtubeDescriptionNewLinks")?.value||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!newLinks.length)throw new Error("Enter at least one replacement link.");
 if(oldLinks.length&&oldLinks.length!==newLinks.length)throw new Error("Enter the same number of old and new links in matching order.");
 if([...oldLinks,...newLinks].some(x=>!/^https?:\/\//i.test(x)))throw new Error("Every link must start with http:// or https://.");
 return {oldLinks,newLinks};
}
function buildYoutubeDescriptionReplacement(desc,plan){let out=String(desc||"");if(plan.oldLinks.length)plan.oldLinks.forEach((old,i)=>out=out.split(old).join(plan.newLinks[i]));else{const add=plan.newLinks.filter(x=>!out.includes(x));if(add.length)out=out.trimEnd()+"\n\n"+add.join("\n")}return out}
function scanYoutubeDescriptionLinks(){
 const videos=youtubeLinkScan?.videos||[];if(!videos.length)return status("First run Load All Channel Videos.");
 const old=($("youtubeDescriptionOldLinks")?.value||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 youtubeDescriptionMatches=videos.filter(v=>String(v.description||"").trim()&&(!old.length||old.some(x=>String(v.description).includes(x))));
 const box=$("youtubeDescriptionScanSummary");if(box)box.textContent="Scanned "+videos.length+" descriptions · "+youtubeDescriptionMatches.length+" matches found.";return youtubeDescriptionMatches;
}
function previewYoutubeDescriptionChanges(){
 try{const plan=getYoutubeDescriptionPlan();const videos=youtubeLinkScan?.videos||[];if(!videos.length)throw new Error("Load all channel videos first.");
 const matches=videos.filter(v=>plan.oldLinks.length?plan.oldLinks.some(x=>String(v.description||"").includes(x)):plan.newLinks.some(x=>!String(v.description||"").includes(x)));
 youtubeDescriptionMatches=matches;const box=$("youtubeDescriptionPreview");if(box)box.innerHTML='<strong>'+matches.length+' descriptions will change.</strong>'+matches.slice(0,4).map(v=>'<div class="admin-record"><strong>'+safe(v.title)+'</strong><p>Before</p><pre style="white-space:pre-wrap">'+safe(v.description||"")+'</pre><p>After</p><pre style="white-space:pre-wrap">'+safe(buildYoutubeDescriptionReplacement(v.description,plan))+'</pre></div>').join("");return matches;
 }catch(e){status(e.message);return []}
}
async function startYoutubeDescriptionReplacement(){
 let plan;try{plan=getYoutubeDescriptionPlan()}catch(e){return status(e.message)}
 const matches=previewYoutubeDescriptionChanges();if(!matches.length)return status("No descriptions need updating.");
 if(!confirm("Update "+matches.length+" descriptions? Other description text will be preserved."))return;
 youtubeDescriptionJob={id:"description-"+Date.now(),status:"In progress",oldLinks:plan.oldLinks,newLinks:plan.newLinks,items:matches.map(v=>({id:v.id,title:v.title,description:buildYoutubeDescriptionReplacement(v.description,plan)})),pending:[],completed:[],failed:[]};
 youtubeDescriptionJob.pending=[...youtubeDescriptionJob.items];saveYoutubeDescriptionJob();await processYoutubeDescriptionJob();
}
async function processYoutubeDescriptionJob(){
 const j=youtubeDescriptionJob;if(!j||j.processing||!j.pending.length)return;j.processing=true;
 const controls=document.querySelectorAll("#youtubeDescriptionManager button");controls.forEach(b=>b.disabled=true);
 const area=$("youtubeDescriptionTaskProgress");
 try{while(j.pending.length){
  const item=j.pending[0];
  try{const result=await youtubeLinkRequest("update-description",{videoId:item.id,description:item.description});if(result.failed?.length)throw new Error(result.failed[0].error||"Update not confirmed.");
   j.completed.push({id:item.id,title:item.title});j.pending.shift();j.failed=j.failed.filter(x=>x.id!==item.id);
  }catch(e){j.failed.push({id:item.id,title:item.title,error:e.message||String(e)});j.pending.shift();if(/quotaExceeded|quota.*exceed|HTTP 403|403/i.test(e.message||"")){j.pending.unshift(item);j.status="Paused — YouTube quota/error";saveYoutubeDescriptionJob();break}}
  saveYoutubeDescriptionJob();if(area)area.textContent="Completed: "+j.completed.length+" · Failed: "+j.failed.length+" · Remaining: "+j.pending.length;
 }
 if(j.pending.length)j.status=j.status.startsWith("Paused")?j.status:"Paused — remaining work saved";else j.status=j.failed.length?"Finished — failures need review":"Completed";
 saveYoutubeDescriptionJob();if(area)area.innerHTML='<strong>'+safe(j.status)+'</strong><p>Completed: '+j.completed.length+' · Failed: '+j.failed.length+' · Remaining: '+j.pending.length+'</p>'+(j.failed.length?'<details open><summary>Failed descriptions</summary>'+j.failed.map(x=>'<p>'+safe(x.title)+' — '+safe(x.error)+'</p>').join("")+'</details>':"");
 }finally{j.processing=false;controls.forEach(b=>b.disabled=false);saveYoutubeDescriptionJob()}
}
async function resumeYoutubeDescriptionReplacement(){if(!youtubeDescriptionJob)return status("No saved description task.");if(!youtubeDescriptionJob.pending.length)return status("No remaining descriptions to update.");youtubeDescriptionJob.status="Resuming";youtubeDescriptionJob.failed=[];saveYoutubeDescriptionJob();await processYoutubeDescriptionJob()}

const YT_COMMENT_CHECKPOINT_KEY = "frost_youtube_comment_replace_v2";
const YT_COMMENT_HISTORY_KEY = "frost_youtube_comment_history_v1";
let youtubeCommentMatches = [];
let youtubeCommentCheckpoint = (() => { try { return JSON.parse(localStorage.getItem(YT_COMMENT_CHECKPOINT_KEY) || "null"); } catch (_) { return null; } })();
let youtubeCommentHistory = (() => { try { return JSON.parse(localStorage.getItem(YT_COMMENT_HISTORY_KEY) || "[]"); } catch (_) { return []; } })();
function persistYoutubeCommentHistory() {
  try { localStorage.setItem(YT_COMMENT_HISTORY_KEY, JSON.stringify(youtubeCommentHistory.slice(0, 12))); }
  catch (_) { try { localStorage.setItem(YT_COMMENT_HISTORY_KEY, JSON.stringify(youtubeCommentHistory.slice(0, 3))); } catch (_) {} }
}
function snapshotYoutubeCommentJob(cp) {
  if (!cp) return;
  const record = {
    jobId: cp.jobId, createdAt: cp.createdAt, updatedAt: new Date().toISOString(),
    status: !cp.scanComplete ? "Scan incomplete" : (cp.pending?.length || cp.failed?.length ? "Needs attention" : "Completed"),
    newLink: cp.newLink || "", scanned: cp.scanComments?.length || 0,
    updated: cp.succeeded?.length || 0, failed: cp.failed?.length || 0,
    remaining: cp.pending?.length || 0, scanComplete: !!cp.scanComplete,
    scanPageToken: cp.scanPageToken || "", scanComments: cp.scanComments || [],
    pending: cp.pending || [], succeeded: cp.succeeded || [], failures: cp.failed || []
  };
  const idx = youtubeCommentHistory.findIndex(x => x.jobId === record.jobId);
  if (idx >= 0) youtubeCommentHistory[idx] = record;
  else youtubeCommentHistory.unshift(record);
  youtubeCommentHistory = youtubeCommentHistory.slice(0, 12);
  persistYoutubeCommentHistory();
}
function renderYoutubeCommentHistory() {
  const area = $("youtubeCommentHistory");
  if (!area) return;
  if (!youtubeCommentHistory.length) {
    area.innerHTML = '<p class="ytm-muted">No previous tasks yet. Your scans and replacements will appear here.</p>';
    return;
  }
  renderYoutubeOverallHistory();
  area.innerHTML = youtubeCommentHistory.map((h, i) =>
    '<div class="admin-record" style="margin:8px 0"><strong>Task ' + (i + 1) + ' · ' + safe(new Date(h.updatedAt || h.createdAt).toLocaleString()) + '</strong>' +
    '<p>Scanned: ' + (h.scanned || 0) + ' · Updated: ' + (h.updated || 0) + ' · Failed: ' + (h.failed || 0) + ' · Remaining: ' + (h.remaining || 0) + '</p>' +
    '<p>Replacement invite: ' + safe(h.newLink || "Not set") + ' · ' + safe(h.status || "Saved") + '</p>' +
    '<button type="button" onclick="loadYoutubeCommentHistoryTask(' + JSON.stringify(h.jobId) + ')">Open / edit / resume</button></div>'
  ).join("");
}
function saveYoutubeCommentCheckpoint() {
  try { localStorage.setItem(YT_COMMENT_CHECKPOINT_KEY, JSON.stringify(youtubeCommentCheckpoint)); } catch (_) {}
  snapshotYoutubeCommentJob(youtubeCommentCheckpoint);
  renderYoutubeCommentHistory();
}
function loadYoutubeCommentHistoryTask(jobId) {
  const h = youtubeCommentHistory.find(x => x.jobId === jobId);
  if (!h) return status("This history task is unavailable on this device.");
  youtubeCommentCheckpoint = {
    jobId: h.jobId, createdAt: h.createdAt, scanComments: h.scanComments || [],
    scanPageToken: h.scanPageToken || "", scanComplete: !!h.scanComplete,
    pending: h.pending || [], succeeded: h.succeeded || [], failed: h.failures || [],
    newLink: h.newLink || ""
  };
  youtubeCommentMatches = youtubeCommentCheckpoint.scanComments;
  try { localStorage.setItem(YT_COMMENT_CHECKPOINT_KEY, JSON.stringify(youtubeCommentCheckpoint)); } catch (_) {}
  const input = $("youtubeCommentNewLink");
  if (input) input.value = youtubeCommentCheckpoint.newLink;
  renderYoutubeDiscordComments();
  const controls = $("youtubeCommentReplaceControls");
  if (controls) controls.hidden = !youtubeCommentCheckpoint.scanComments.length;
  showYoutubeCommentProgress("History task opened. Updated: " + youtubeCommentCheckpoint.succeeded.length + " · Failed: " + youtubeCommentCheckpoint.failed.length + " · Remaining: " + youtubeCommentCheckpoint.pending.length + ". Edit the invite above and press Resume to retry remaining comments.");
  $("youtubeCommentManager")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function renderYoutubeDiscordComments() {
  const area = $("youtubeCommentResults"), controls = $("youtubeCommentReplaceControls");
  if (!area) return;
  const list = youtubeCommentMatches;
  area.innerHTML = '<div class="ytm-stat"><strong>' + list.length + '</strong><span class="ytm-muted">Editable comments with Discord links found</span></div>' +
    (list.length ? '<details><summary>Preview found comments (' + list.length + ')</summary>' +
    list.map(c => '<div class="admin-record"><strong>' + safe(c.videoId || "Channel comment") + '</strong><p style="white-space:pre-wrap;overflow-wrap:anywhere">' + safe(c.text) + '</p></div>').join("") + '</details>' : '<p>No matching comments saved yet.</p>');
  if (controls) controls.hidden = !list.length;
}
async function scanYoutubeDiscordComments(resume = false) {
  const button = $("youtubeScanCommentsBtn"), area = $("youtubeCommentResults");
  if (button) button.disabled = true;
  if (!resume) {
    youtubeCommentCheckpoint = {
      jobId: "job-" + Date.now(), createdAt: new Date().toISOString(),
      scanComments: [], scanPageToken: "", scanComplete: false,
      pending: [], succeeded: [], failed: [],
      newLink: $("youtubeCommentNewLink")?.value.trim() || "https://discord.gg/ghTQ9FeM6W"
    };
    youtubeCommentMatches = [];
    saveYoutubeCommentCheckpoint();
  } else if (!youtubeCommentCheckpoint || youtubeCommentCheckpoint.scanComplete) {
    if (button) button.disabled = false;
    return status("No unfinished scan to continue. Start a new scan or open a task from History.");
  }
  const cp = youtubeCommentCheckpoint;
  if (area) area.textContent = "Scanning comments… " + cp.scanComments.length + " matches saved.";
  try {
    while (!cp.scanComplete) {
      const page = await youtubeLinkRequest("scan-comments", cp.scanPageToken ? { pageToken: cp.scanPageToken } : {});
      cp.scanComments.push(...(page.comments || []));
      cp.scanPageToken = page.nextPageToken || "";
      cp.scanComplete = !cp.scanPageToken;
      saveYoutubeCommentCheckpoint();
      if (area) area.textContent = "Scan progress: " + cp.scanComments.length + " matching comments saved.";
    }
    youtubeCommentMatches = cp.scanComments;
    cp.pending = cp.scanComments.filter(c => !cp.succeeded.some(x => x.id === c.id));
    saveYoutubeCommentCheckpoint();
    renderYoutubeDiscordComments();
    if (area) area.insertAdjacentHTML("beforeend", '<p><strong>Scan complete.</strong> ' + cp.scanComments.length + ' editable comments contain Discord links.</p>');
  } catch (e) {
    youtubeCommentMatches = cp.scanComments;
    renderYoutubeDiscordComments();
    if (area) area.insertAdjacentHTML("beforeend", '<p><strong>Scan paused:</strong> ' + safe(e.message) + '<br>Saved ' + cp.scanComments.length + ' matches. Open History or continue the scan after the issue clears.</p>');
  } finally { if (button) button.disabled = false; }
}
function showYoutubeCommentProgress(message) {
  const area = $("youtubeCommentEditProgress");
  if (!area) return;
  area.style.display = "block";
  area.textContent = message;
}
async function replaceAllYoutubeDiscordComments(resume = false) {
  const cp = youtubeCommentCheckpoint;
  const newLink = $("youtubeCommentNewLink")?.value.trim();
  if (!/^https:\/\/discord\.gg\/[A-Za-z0-9_-]+$/i.test(newLink || "")) return status("Enter a valid Discord invite URL.");
  if (!cp || !cp.scanComplete || !cp.scanComments?.length) return status("Complete the comment scan first.");
  cp.newLink = newLink;
  if (!resume) {
    cp.pending = cp.scanComments.filter(c => !cp.succeeded.some(x => x.id === c.id));
    cp.failed = [];
    saveYoutubeCommentCheckpoint();
    if (!confirm("Replace Discord links in " + cp.pending.length + " remaining editable comments with " + newLink + "?")) return;
  } else {
    const failedIds = new Set((cp.failed || []).map(x => x.id));
    if (!cp.pending?.length) cp.pending = cp.scanComments.filter(c => failedIds.has(c.id));
    cp.failed = [];
    saveYoutubeCommentCheckpoint();
  }
  const button = $("youtubeReplaceAllCommentsBtn"), resumeButton = $("youtubeResumeCommentsBtn");
  if (button) button.disabled = true;
  if (resumeButton) resumeButton.disabled = true;
  let quotaPaused = false;
  while (cp.pending.length) {
    const batch = cp.pending.slice(0, 10);
    showYoutubeCommentProgress("Updated: " + cp.succeeded.length + " · Failed: " + cp.failed.length + " · Remaining: " + cp.pending.length + " · Processing…");
    try {
      const result = await youtubeLinkRequest("replace-comments", { comments: batch, newLink: cp.newLink });
      const successIds = new Set((result.succeeded || []).map(x => x.id));
      cp.succeeded.push(...(result.succeeded || []));
      const failures = result.failed || [];
      cp.failed.push(...failures);
      cp.pending = cp.pending.filter(c => !successIds.has(c.id) && !failures.some(f => f.id === c.id));
      const quotaFailure = failures.some(f => /quotaExceeded|quota.*exceed|dailyLimitExceeded/i.test(f.error || ""));
      saveYoutubeCommentCheckpoint();
      if (quotaFailure) { quotaPaused = true; break; }
    } catch (e) {
      saveYoutubeCommentCheckpoint();
      if (/quotaExceeded|quota.*exceed|HTTP 403|403/i.test(e.message)) quotaPaused = true;
      break;
    }
  }
  saveYoutubeCommentCheckpoint();
  showYoutubeCommentProgress((quotaPaused ? "PAUSED — YouTube API quota reached. " : cp.pending.length || cp.failed.length ? "PAUSED — Some comments need retry. " : "FINISHED. ") +
    "Updated: " + cp.succeeded.length + " · Failed: " + cp.failed.length + " · Remaining: " + cp.pending.length + " · Scanned: " + cp.scanComments.length +
    (quotaPaused ? ". Progress saved. Edit the invite if needed, then press Resume after quota resets." : ""));
  if (button) button.disabled = false;
  if (resumeButton) resumeButton.disabled = false;
}
if (youtubeCommentCheckpoint) {
  youtubeCommentMatches = youtubeCommentCheckpoint.scanComments || [];
  setTimeout(() => {
    renderYoutubeDiscordComments();
    renderYoutubeCommentHistory();
    if (youtubeCommentCheckpoint?.pending?.length || youtubeCommentCheckpoint?.failed?.length) showYoutubeCommentProgress("Saved task restored. Updated: " + (youtubeCommentCheckpoint.succeeded?.length || 0) + " · Failed: " + (youtubeCommentCheckpoint.failed?.length || 0) + " · Remaining: " + (youtubeCommentCheckpoint.pending?.length || 0) + ". Open History to edit or resume.");
  }, 0);
} else {
  setTimeout(renderYoutubeCommentHistory, 0);
}
setTimeout(()=>{renderYoutubeOverallHistory();if(youtubeDescriptionJob&&$("youtubeDescriptionTaskProgress"))$("youtubeDescriptionTaskProgress").textContent="Saved description task restored · Completed: "+youtubeDescriptionJob.completed.length+" · Failed: "+youtubeDescriptionJob.failed.length+" · Remaining: "+youtubeDescriptionJob.pending.length;},0);
const youtubeGenericJobs = {};
function startYoutubeGenericJob(key,label,items,progressId,buttonId,runBatch){
  youtubeGenericJobs[key]={key,label,items,total:items.length,processed:0,succeeded:[],failed:[],progressId,buttonId,runBatch,processing:false};
  const button=$(buttonId);if(button)button.disabled=true;
  processYoutubeGenericJob(key);
}
async function processYoutubeGenericJob(key){
  const job=youtubeGenericJobs[key];
  if(!job||job.processing||job.processed>=job.total)return;
  job.processing=true;
  const area=$(job.progressId),button=$(job.buttonId);
  if(button)button.disabled=true;
  const render=()=>{
    const remaining=job.total-job.processed,percent=job.total?Math.round(job.processed/job.total*100):100;
    if(!area)return;
    area.style.display="block";
    area.innerHTML='<h4>'+safe(job.label)+' progress</h4><p><strong>Completed:</strong> '+job.succeeded.length+' · <strong>Failed:</strong> '+job.failed.length+' · <strong>Remaining:</strong> '+remaining+' of '+job.total+'</p><div style="height:12px;background:#18334d;border-radius:8px;overflow:hidden"><div style="height:100%;width:'+percent+'%;background:#1685ff"></div></div><p>'+percent+'% complete · Batch '+Math.min(Math.ceil(job.processed/10),Math.ceil(job.total/10))+' of '+Math.ceil(job.total/10)+(job.processing?' · Working automatically…':'')+'</p>'+(remaining?(job.processing?'<p>Keep this page open while batches run.</p>':'<button type="button" onclick="processYoutubeGenericJob(\''+key+'\')">Resume next '+Math.min(10,remaining)+' videos</button>'):'<p><strong>All selected videos processed.</strong></p>')+(job.failed.length?'<details open><summary>Failed items ('+job.failed.length+')</summary>'+job.failed.map(v=>'<p>'+safe(v.title||v.id)+' — '+safe(v.error)+'</p>').join('')+'</details>':'');
  };
  try{
    while(job.processed<job.total){
      const batch=job.items.slice(job.processed,job.processed+10);
      render();
      status(job.label+': processing batch '+(Math.floor(job.processed/10)+1)+' of '+Math.ceil(job.total/10)+'…');
      try{
        const result=await job.runBatch(batch);
        job.succeeded.push(...(result.succeeded||[]));
        job.failed.push(...(result.failed||[]));
        const accounted=(result.succeeded?.length||0)+(result.failed?.length||0);
        if(accounted<batch.length)job.failed.push(...batch.slice(accounted).map(id=>({id,title:id,error:"No result returned by YouTube."})));
      }catch(error){
        job.failed.push(...batch.map(id=>({id,title:id,error:error.message||"Batch request failed."})));
      }
      job.processed+=batch.length;
      render();
      status(job.label+': '+job.succeeded.length+' completed, '+job.failed.length+' failed, '+(job.total-job.processed)+' remaining.');
    }
    status(job.label+' finished: '+job.succeeded.length+' completed, '+job.failed.length+' failed.');
  }finally{
    job.processing=false;
    if(button)button.disabled=false;
    render();
  }
}
async function postYoutubeCommentsToAll() {
  const videos=youtubeLinkScan?.videos||[];
  if(!videos.length)return status("Scan all channel videos first.");
  youtubeVideoSelection=new Set(videos.map(v=>v.id));
  await postYoutubeComments();
}
async function postYoutubeComments() {
  const ids=selectedYoutubeIds(),comment=$("youtubeBulkComment")?.value.trim();
  if(!ids.length)return status("Select at least one video.");
  if(!comment)return status("Write the comment first.");
  if(!confirm("Post this public comment under "+ids.length+" selected videos?"))return;
  startYoutubeGenericJob("post-comments","Post comment on videos",ids,"youtubePostCommentProgress","youtubePostCommentBtn",batch=>youtubeLinkRequest("post-comment",{videoIds:batch,comment}));
}
async function saveYoutubeVideoDescription(videoId) {
  const field = $("youtube-description-" + videoId);
  if (!field) return;
  if (!confirm("Replace the entire description for this video?")) return;
  status("Saving complete video description…");
  try {
    const result = await runYoutubeBatch("update-description", { videoId, description: field.value }, "Full description update");
    status("Description update finished: " + result.succeeded.length + " done, " + result.failed.length + " not done.");
  } catch (e) { status("Description update failed: " + e.message); }
}
async function applyYoutubeBulkDescription() {
  const ids=selectedYoutubeIds(),description=$("youtubeBulkDescription")?.value;
  if(!ids.length)return status("Select at least one video.");
  if(!description?.trim())return status("Enter the complete description first.");
  if(!confirm("WARNING: This replaces the ENTIRE description on "+ids.length+" selected videos. Continue?"))return;
  startYoutubeGenericJob("bulk-description","Complete description replacement",ids,"youtubeDescriptionProgress","youtubeBulkDescriptionBtn",batch=>youtubeLinkRequest("bulk-description",{videoIds:batch,description}));
}
