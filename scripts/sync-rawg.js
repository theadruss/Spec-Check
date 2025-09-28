// scripts/sync-rawg.js
const { createClient } = require("@supabase/supabase-js");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

function validateEnv() {
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "RAWG_API_KEY",
  ];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error("❌ Missing env vars:", missing);
    process.exit(1);
  }
}
validateEnv();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const RAWG_API_KEY = process.env.RAWG_API_KEY;
const RAWG_BASE_URL = "https://api.rawg.io/api/games";

class RAWGSync {
  async syncGames() {
    console.log("🚀 Starting RAWG sync...");
    const genres = ["action", "adventure", "rpg"];
    for (const genre of genres) await this.syncByGenre(genre, 1);
    console.log("✅ Done syncing all genres");
  }

  async syncByGenre(genre, pages = 1) {
    for (let page = 1; page <= pages; page++) {
      console.log(`\n🎮 Fetching ${genre} (page ${page})`);
      try {
        const res = await fetch(
          `${RAWG_BASE_URL}?key=${RAWG_API_KEY}&genres=${genre}&page=${page}&page_size=10`
        );
        if (!res.ok) {
          console.error(`Failed to fetch genre page: HTTP ${res.status}`);
          break;
        }
        const json = await res.json();
        if (!json.results?.length) break;
        for (const g of json.results) await this.processGame(g);
      } catch (err) {
        console.error("❌ Error fetching genre page:", err.message);
      }
    }
  }

  async processGame(game) {
    try {
      const details = await this.getGameDetails(game.id);
      if (!details) {
        console.log(`⚠️ No details for ${game.name} (${game.id})`);
        return;
      }

      const minReq = this.getRequirementsFromDetails(details, "minimum");
      const recReq = this.getRequirementsFromDetails(details, "recommended");

      console.log(
        `📋 ${game.name} — minKeys=${Object.keys(minReq).length}, recKeys=${Object.keys(recReq).length}`
      );

      const appData = {
        rawg_id: game.id,
        name: game.name,
        slug: game.slug || "",
        description: this.cleanText(details.description || ""),
        released: game.released || null,
        background_image: game.background_image || null,
        metacritic: game.metacritic || null,
        platforms: (game.platforms || [])
          .map((p) => p?.platform?.name)
          .filter(Boolean),
        genres: (game.genres || []).map((g) => g?.name).filter(Boolean),
        min_requirements: minReq,
        recommended_requirements: recReq,
        // === FIX: mark synced games as approved so they show up in the UI ===
        is_approved: true,
      };

      const { error } = await supabase
        .from("apps")
        .upsert([appData], { onConflict: "rawg_id" });

      if (error) throw error;

      console.log("✅ Saved:", game.name);
    } catch (err) {
      console.error("❌ Error processing", game.name, err.message);
    }
  }

  async getGameDetails(id) {
    try {
      const res = await fetch(`${RAWG_BASE_URL}/${id}?key=${RAWG_API_KEY}`);
      if (!res.ok) {
        console.error(`Failed to fetch details for id ${id}: HTTP ${res.status}`);
        return null;
      }
      return await res.json();
    } catch (err) {
      console.error("❌ getGameDetails error:", err.message);
      return null;
    }
  }

  /** 🔍 Extract min/recommended requirements from all possible sources */
  getRequirementsFromDetails(details, mode = "minimum") {
    if (!details) return {};

    // 1️⃣ Check platforms[*].requirements (most reliable for RAWG)
    const platformReqs = (details.platforms || [])
      .map((p) => p?.requirements)
      .filter(Boolean); // returns objects like { minimum: "...", recommended: "..." }

    if (platformReqs.length) {
      // Combine available platform requirement strings for chosen mode
      const combined = platformReqs
        .map((r) => {
          if (typeof r === "string") return r;
          if (typeof r === "object") {
            // prefer requested mode, fallback to other
            return mode === "minimum" ? r.minimum || r.recommended || "" : r.recommended || r.minimum || "";
          }
          return "";
        })
        .filter(Boolean)
        .join("\n");
      if (combined.trim()) {
        console.log(`🔎 Using requirements from details.platforms[] (${mode})`);
        return this.extractRequirementsFromText(combined);
      }
    }

    // 2️⃣ RAWG top-level fields: requirements_en (object or string)
    if (details.requirements_en) {
      const r = details.requirements_en;
      if (typeof r === "object") {
        const val = r[mode] || r[`${mode}_system_requirements`] || "";
        if (val) {
          console.log(`🔎 Using details.requirements_en (${mode})`);
          return this.extractRequirementsFromText(val);
        }
      } else if (typeof r === "string") {
        console.log("🔎 Parsing details.requirements_en (string)");
        return this.extractRequirementsFromText(r);
      }
    }

    // 3️⃣ Single combined 'requirements' string
    if (details.requirements && typeof details.requirements === "string") {
      console.log("🔎 Parsing details.requirements (combined)");
      return this.extractRequirementsFromText(details.requirements);
    }

    // 4️⃣ Description fallback
    if (details.description) {
      console.log("🔎 Parsing details.description (fallback)");
      return this.extractRequirementsFromText(details.description);
    }

    return {};
  }

  /** 🧠 Parse a requirements text block into key-value pairs */
  extractRequirementsFromText(text) {
    if (!text || typeof text !== "string") return {};

    const lines = text
      // replace tags with newline to keep structure where possible
      .replace(/<[^>]*>/g, "\n")
      .split(/\r?\n|•|-/)
      .map((l) => l.trim())
      .filter(Boolean);

    const out = {};
    for (const line of lines) {
      const kv = line.match(
        /(OS|Processor|CPU|Memory|RAM|Graphics|GPU|Video|DirectX|Storage|Space)\s*[:\-]\s*(.+)/i
      );
      if (kv) {
        const key = kv[1].toLowerCase();
        const val = kv[2].trim();
        if (key.includes("os")) out.os = val;
        else if (key.includes("processor") || key.includes("cpu")) out.processor = val;
        else if (key.includes("memory") || key.includes("ram")) out.memory = val;
        else if (key.includes("graphics") || key.includes("gpu")) out.graphics = val;
        else if (key.includes("directx")) out.directx = val;
        else if (key.includes("storage") || key.includes("space")) out.storage = val;
      } else {
        // fallback heuristics: if a line contains "GB" or known gpu/cpu keywords, capture them
        const gb = line.match(/(\d+)\s*GB/i);
        if (gb) {
          if (/ram|memory/i.test(line)) out.memory = out.memory || line;
          else if (/vram|video|graphics|gpu/i.test(line)) out.graphics = out.graphics || line;
          else if (/install|space|disk|storage|hard drive|ssd|hdd/i.test(line)) out.storage = out.storage || line;
          else out.memory = out.memory || line;
        } else if (/nvidia|geforce|gtx|rtx|radeon|intel/i.test(line)) {
          out.graphics = out.graphics || line;
        } else if (/intel|amd|ryzen|core/i.test(line) && /cpu|processor|core|i[3579]/i.test(line)) {
          out.processor = out.processor || line;
        }
      }
    }
    return out;
  }

  cleanText(t) {
    return String(t || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
}

if (require.main === module) {
  new RAWGSync().syncGames();
}

module.exports = { RAWGSync };
