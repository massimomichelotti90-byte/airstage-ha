const labels = {
  it: {
    auto: "Automatico", cool: "Raffrescamento", dry: "Deumidificazione",
    fan_only: "Ventilazione", heat: "Riscaldamento", off: "OFF",
    idle: "In attesa", unavailable: "Non disponibile", current: "Ambiente",
    target: "Impostata", fan: "Ventola", quiet: "Silenziosa",
    low: "Bassa", medium: "Media", high: "Alta",
    controls: "Apri i controlli del climatizzatore",
  },
  en: {
    auto: "Auto", cool: "Cooling", dry: "Dehumidifying",
    fan_only: "Fan only", heat: "Heating", off: "OFF",
    idle: "Idle", unavailable: "Unavailable", current: "Room",
    target: "Target", fan: "Fan", quiet: "Quiet",
    low: "Low", medium: "Medium", high: "High",
    controls: "Open climate controls",
  },
};

const actionModes = new Map([
  ["cooling", "cool"], ["heating", "heat"], ["drying", "dry"], ["fan", "fan_only"],
]);
const activeModes = new Set(["auto", "cool", "dry", "fan_only", "heat", "heat_cool"]);

class AirstageCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>
        ha-card { overflow: hidden; }
        .card { padding: 18px; --air: var(--primary-color, #039be5); }
        [data-mode="cool"] { --air: #31a9e8; }
        [data-mode="heat"] { --air: #ee8543; }
        [data-mode="dry"] { --air: #a77ce5; }
        [data-mode="fan_only"] { --air: #22b798; }
        header { display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
        h2 { font-size: 1.1rem; margin: 0; overflow-wrap: anywhere; }
        .mode { display: flex; align-items: center; gap: 6px; font-size: .85rem; }
        .mode::before { content: ""; width: 8px; height: 8px; border-radius: 50%;
          background: var(--disabled-text-color, #888); }
        [data-active] .mode::before { background: var(--air); }
        [data-off] .mode { padding: 4px 8px; border: 1px solid var(--divider-color, #888);
          border-radius: 6px; font-weight: 700; }
        .scene { display: grid; justify-items: center; align-content: center; min-height: 124px; margin: 14px 0;
          width: 100%; padding: 0; border: 0; cursor: pointer; border-radius: 14px;
          background: color-mix(in srgb, var(--secondary-text-color) 8%, transparent); }
        .scene:disabled { cursor: default; }
        .scene:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        [data-active] .scene { background: color-mix(in srgb, var(--air) 16%, transparent); }
        .unit { width: min(60%, 170px); height: 38px; box-sizing: border-box; position: relative;
          border-radius: 9px 9px 13px 13px; background: #eef3f7; border: 1px solid #b7c6d1;
          box-shadow: 0 4px 10px #172c4225; }
        .unit::before { content: ""; position: absolute; inset: auto 8% 6px; height: 4px;
          background: #607383; border-radius: 4px; }
        .unit::after { content: ""; position: absolute; right: 12%; top: 9px; width: 5px; height: 5px;
          background: #85929c; border-radius: 50%; }
        [data-active] .unit::after { background: var(--air); }
        .flow { display: flex; width: min(50%, 130px); justify-content: space-around; height: 44px;
          visibility: hidden; }
        [data-active] .flow { visibility: visible; }
        .flow span { width: 16px; height: 26px; border-right: 3px solid var(--air); border-radius: 50%;
          animation: airflow var(--period, 1.6s) linear infinite; animation-delay: var(--delay); }
        [data-fan="quiet"] { --period: 2.6s; }
        [data-fan="low"] { --period: 2.1s; }
        [data-fan="medium"] { --period: 1.5s; }
        [data-fan="high"] { --period: .9s; }
        @keyframes airflow {
          0% { transform: translateY(0) rotate(9deg); opacity: 0; }
          35% { opacity: 1; }
          100% { transform: translateY(16px) rotate(17deg); opacity: 0; }
        }
        .card:not([data-active]) .flow span { animation: none; }
        @media (prefers-reduced-motion: reduce) { .flow span { animation: none; } }
        dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0; }
        dt { color: var(--secondary-text-color); font-size: .8rem; overflow-wrap: anywhere; }
        dd { margin: 4px 0 0; font-size: 1rem; font-weight: 600; overflow-wrap: anywhere; }
      </style>
      <ha-card>
        <div class="card">
          <header><h2></h2><span class="mode"></span></header>
          <button type="button" class="scene" aria-haspopup="dialog" disabled>
            <span class="unit" aria-hidden="true"></span>
            <span class="flow" aria-hidden="true">
              <span style="--delay:-.2s"></span><span style="--delay:-.5s"></span>
              <span style="--delay:-.1s"></span><span style="--delay:-.4s"></span>
            </span>
          </button>
          <dl>
            <div><dt id="current-label"></dt><dd id="current"></dd></div>
            <div><dt id="target-label"></dt><dd id="target"></dd></div>
            <div><dt id="fan-label"></dt><dd id="fan"></dd></div>
          </dl>
        </div>
      </ha-card>
    `;
    this.shadowRoot.querySelector(".scene").addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("hass-action", {
        bubbles: true,
        composed: true,
        detail: {
          action: "tap",
          config: { entity: this.config.entity, tap_action: { action: "more-info" } },
        },
      }));
    });
  }

  static getStubConfig(hass) {
    const entity = Object.keys(hass.states).find(
      (id) => id.startsWith("climate.") && hass.entities?.[id]?.platform === "airstage",
    );
    return { entity: entity ?? "climate.airstage" };
  }

  setConfig(config) {
    if (typeof config.entity !== "string" || !/^climate\.[a-z0-9_]+$/.test(config.entity)) {
      throw new Error("Set entity to a climate entity ID (climate.…).");
    }
    this.config = config;
    this.update();
  }

  set hass(hass) {
    this.homeAssistant = hass;
    this.update();
  }

  getCardSize() {
    return 4;
  }

  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 6 };
  }

  update() {
    if (!this.config || !this.homeAssistant) return;

    const hass = this.homeAssistant;
    const language = hass.locale?.language ?? hass.language ?? "en";
    const copy = language.toLowerCase().startsWith("it") ? labels.it : labels.en;
    const entity = hass.states[this.config.entity];
    const state = entity?.state;
    const attrs = entity?.attributes ?? {};
    const available = state && state !== "unavailable" && state !== "unknown";
    const mode = state === "heat_cool" ? "auto" : state;
    const action = attrs.hvac_action;
    const active = Boolean(available && activeModes.has(state) && action !== "idle" && action !== "off");
    const fan = available ? attrs.airstage_fan_mode ?? attrs.fan_mode : undefined;
    const unit = hass.config?.unit_system?.temperature ?? "";
    const formatTemperature = (value) => available && Number.isFinite(value)
      ? [value.toLocaleString(language, { maximumFractionDigits: 2 }), unit].filter(Boolean).join(" ")
      : "—";

    const root = this.shadowRoot;
    const scene = root.querySelector(".scene");
    scene.disabled = !entity;
    scene.setAttribute("aria-label", copy.controls);
    scene.title = copy.controls;
    const card = root.querySelector(".card");
    card.dataset.mode = active ? actionModes.get(action) ?? mode : "off";
    card.dataset.fan = fan ?? "";
    card.toggleAttribute("data-active", active);
    card.toggleAttribute("data-off", available && (state === "off" || action === "off"));
    const modeLabel = available ? copy[mode] ?? state : copy.unavailable;
    const actionMode = actionModes.get(action);
    let status = modeLabel;
    if (available && action === "off") {
      status = copy.off;
    } else if (available && activeModes.has(state) && action === "idle") {
      status = `${modeLabel} · ${copy.idle}`;
    } else if (active && actionMode && actionMode !== mode) {
      status = `${modeLabel} · ${copy[actionMode]}`;
    }
    root.querySelector("h2").textContent = this.config.name ?? attrs.friendly_name ?? this.config.entity;
    root.querySelector(".mode").textContent = status;
    root.getElementById("current-label").textContent = copy.current;
    root.getElementById("target-label").textContent = copy.target;
    root.getElementById("fan-label").textContent = copy.fan;
    root.getElementById("current").textContent = formatTemperature(attrs.current_temperature);
    root.getElementById("target").textContent = formatTemperature(attrs.temperature);
    const fanLabel = fan === "auto" && copy === labels.it ? "Automatica" : copy[fan] ?? fan;
    root.getElementById("fan").textContent = fanLabel ?? "—";
  }
}

if (!customElements.get("airstage-card")) {
  customElements.define("airstage-card", AirstageCard);
  window.customCards = window.customCards ?? [];
  window.customCards.push({
    type: "airstage-card",
    name: "AIRSTAGE",
    description: "Animated climate status, fan speed and temperatures.",
  });
}
