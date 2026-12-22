(() => {
  "use strict";

  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const typing = (el) => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);

  function watch(el, enter, leave, threshold = 0.35) {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { enter(); return; }
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? enter() : leave && leave()));
    }, { threshold }).observe(el);
  }

  watch($(".sec-price"), () => $(".sec-price").classList.add("live"), () => $(".sec-price").classList.remove("live"), 0.2);

  // ─── springs ───

  class Spring {
    constructor(value, response = 0.45, damping = 0.85) {
      this.x = value; this.v = 0; this.target = value;
      this.tune(response, damping);
    }
    tune(response, damping) {
      this.k = Math.pow((2 * Math.PI) / response, 2);
      this.c = (4 * Math.PI * damping) / response;
      return this;
    }
    to(target, velocity) {
      this.target = target;
      if (velocity !== undefined) this.v = velocity;
      return this;
    }
    jump(value) { this.x = this.target = value; this.v = 0; return this; }
    step(dt) {
      const a = -this.k * (this.x - this.target) - this.c * this.v;
      this.v += a * dt;
      this.x += this.v * dt;
    }
    get settled() { return Math.abs(this.x - this.target) < 0.01 && Math.abs(this.v) < 0.05; }
  }

  const tasks = new Set();
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.064, (now - last) / 1000 || 0.016);
    last = now;
    tasks.forEach((task) => {
      const steps = Math.ceil(dt / (1 / 240));
      for (let i = 0; i < steps; i++) task.springs.forEach((s) => s.step(dt / steps));
      task.render();
      if (task.springs.every((s) => s.settled)) {
        task.springs.forEach((s) => s.jump(s.target));
        task.render();
        tasks.delete(task);
      }
    });
    if (tasks.size) requestAnimationFrame(frame);
  }
  function run(task) {
    if (!tasks.size) { last = performance.now(); requestAnimationFrame(frame); }
    tasks.add(task);
  }

  // ─── palettes, mirrored from PounceTheme.swift ───

  const DARK = { text: "#FFFFFF", text2: "#C9C9D8", text3: "rgb(255 255 255 / 0.58)", chip: "rgb(255 255 255 / 0.08)", rule: "rgb(255 255 255 / 0.06)", border: "rgb(255 255 255 / 0.12)" };
  const EMBER = { text: "#F5F3F2", text2: "rgb(245 243 242 / 0.62)", text3: "rgb(245 243 242 / 0.42)", chip: "rgb(255 255 255 / 0.08)", rule: "rgb(245 243 242 / 0.09)", border: "rgb(245 243 242 / 0.10)" };
  const LIGHT = { text: "#0F1115", text2: "#3A3F4A", text3: "#6B7180", chip: "rgb(0 0 0 / 0.06)", rule: "rgb(0 0 0 / 0.06)", border: "rgb(0 0 0 / 0.12)" };
  const T = (id, label, base, accent, stops, fg = DARK) => ({ id, label, base, accent, stops, fg });
  const THEMES = [
    T("aurora", "Aurora", "#070A1C", "#FF3D88", [["#FF3D88", 0.26], ["#5B3BFF", 0.20], ["#061238", 0.74]]),
    T("hibiscus", "Hibiscus", "#130408", "#FF2D55", [["#FF2D55", 0.42], ["#8B0000", 0.24], ["#000000", 0.72]]),
    T("eclipse", "Eclipse", "#07050F", "#9D4EDD", [["#9D4EDD", 0.28], ["#4B0082", 0.16], ["#06040F", 0.65]]),
    T("neon", "Neon", "#030D0A", "#00F0B5", [["#00F0B5", 0.22], ["#0070FF", 0.12], ["#020A08", 0.65]]),
    T("wildfire", "Wildfire", "#120500", "#FF4D00", [["#FF4D00", 0.42], ["#FF8C00", 0.24], ["#0F0200", 0.72]]),
    T("ember", "Ember", "#0B0A0C", "#FF7A59", [["#FF7A59", 0.07], null, ["#070609", 0.55]], EMBER),
    T("hutch", "Hutch", "#100B1C", "#FF7A59", [["#2A1B45", 0.55], ["#150E22", 0.50], ["#0E0918", 0.82]]),
    T("coral", "Coral", "#150E22", "#FF7A59", [["#FF7A59", 0.16], null, ["#0E0918", 0.6]]),
    T("midnight", "Midnight", "#0B1325", "#5AAEFF", [["#5AAEFF", 0.18], null, ["#050814", 0.65]]),
    T("forest", "Forest", "#0D1A14", "#3FD485", [["#3FD485", 0.14], null, ["#050D08", 0.6]]),
    T("sunset", "Sunset", "#1F0F14", "#FFB347", [["#FF7A3D", 0.18], ["#C13B7A", 0.08], ["#0F0608", 0.6]]),
    T("mono", "Mono", "#141416", "#E0E0E0", [["#FFFFFF", 0.06], null, ["#000000", 0.55]]),
    T("candy", "Candy", "#1A0E1C", "#FF6BB5", [["#FF6BB5", 0.18], ["#52C5FF", 0.08], ["#0E0612", 0.6]]),
    T("paper", "Paper", "#FAFAFA", "#4287F5", [["#000000", 0.02], null, ["#000000", 0.04]], LIGHT),
    T("graphite", "Graphite", "#1C1C1E", "#4287F5", [["#FFFFFF", 0.02], null, ["#000000", 0.25]])
  ];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgba = (stop) => (stop ? `rgb(${rgb(stop[0]).join(" ")} / ${stop[1]})` : "transparent");
  const lum = (hex) => {
    const c = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const onAccent = (hex) => (1.05 / (lum(hex) + 0.05) >= (lum(hex) + 0.05) / 0.0533 ? "#FFFFFF" : "#0B0A0C");

  const look = { theme: THEMES[2], mat: "ledger" };
  const PAL_VARS = ["--pal-base", "--pal-accent", "--pal-second", "--pal-s1", "--pal-s2", "--pal-s3", "--pal-text", "--pal-text2", "--pal-text3", "--pal-chip", "--pal-rule", "--pal-border", "--on-accent"];

  function applyLook() {
    const t = look.theme;
    const vars = {
      "--pal-base": t.base,
      "--pal-accent": t.accent,
      "--pal-second": (t.stops[1] || t.stops[0])[0],
      "--pal-s1": rgba(t.stops[0]), "--pal-s2": rgba(t.stops[1]), "--pal-s3": rgba(t.stops[2]),
      "--pal-text": t.fg.text, "--pal-text2": t.fg.text2, "--pal-text3": t.fg.text3,
      "--pal-chip": t.fg.chip, "--pal-rule": t.fg.rule, "--pal-border": t.fg.border,
      "--on-accent": onAccent(t.accent)
    };
    if (t.id === "mono" || t.id === "graphite") vars["--pal-second"] = t.id === "mono" ? "#3a3a40" : "#24324a";
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    $$(".pp:not(.ghost)").forEach((p) => {
      p.dataset.mat = look.mat;
      p.toggleAttribute("data-light", t.id === "paper");
    });
    document.dispatchEvent(new Event("pp:look"));
  }
  applyLook();

  // ─── app list and result rows ───

  const G = {
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" fill="currentColor"/>',
    mail: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="m4 7 8 6 8-6"/>',
    notes: '<path d="M7 4.5h10v15H7z"/><path d="M9.5 9h5M9.5 12h5M9.5 15h3"/>',
    music: '<path d="M10 17V6.5l9-2V15"/><circle cx="7.5" cy="17" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M4 9.5h16M8.5 3.5v3M15.5 3.5v3"/>',
    bubble: '<path d="M12 5c4.7 0 8 2.9 8 6.4s-3.3 6.4-8 6.4c-.9 0-1.8-.1-2.6-.3L5.5 19l1-3.2C5 14.6 4 13.1 4 11.4 4 7.9 7.3 5 12 5z"/>',
    pin: '<path d="M12 20s6-5.4 6-10a6 6 0 0 0-12 0c0 4.6 6 10 6 10z"/><circle cx="12" cy="10" r="2.2"/>',
    photos: '<circle cx="12" cy="7.5" r="3"/><circle cx="16.5" cy="12" r="3"/><circle cx="12" cy="16.5" r="3"/><circle cx="7.5" cy="12" r="3"/>',
    finder: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 4c-1.5 3-2 5.5-1.6 9H13M8.5 9v1.5M15.5 9v1.5M8 15.5c2.4 1.6 5.6 1.6 8 0"/>',
    terminal: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="m7.5 10 2.5 2-2.5 2M12 15h4.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M6 18l1.8-1.8M16.2 7.8 18 6"/>',
    store: '<path d="M8.5 16.5 12.8 9M15.5 16.5 11.2 9M6.5 14h11"/>',
    list: '<circle cx="7" cy="8" r="1.3" fill="currentColor"/><circle cx="7" cy="12" r="1.3" fill="currentColor"/><circle cx="7" cy="16" r="1.3" fill="currentColor"/><path d="M10.5 8H18M10.5 12H18M10.5 16H18"/>',
    camera: '<rect x="3.5" y="7" width="11" height="10" rx="2.5"/><path d="m14.5 11 5-3v8l-5-3"/>',
    preview: '<rect x="4.5" y="4" width="15" height="16" rx="2"/><circle cx="10" cy="10" r="2"/><path d="m5 18 5-4 3 2 3-3 3.5 3"/>',
    hammer: '<path d="m13 5 6 6-2 2-6-6zM12 8 5 15l2 2 7-7"/>',
    figma: '<path d="M9 3.5h3v5H9a2.5 2.5 0 0 1 0-5zM12 3.5h3a2.5 2.5 0 0 1 0 5h-3zM9 8.5h3v5H9a2.5 2.5 0 0 1 0-5zM14.5 8.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM9 13.5h3V16a2.5 2.5 0 1 1-3-2.5z"/>',
    hash: '<path d="M9.5 4.5 8 19.5M16 4.5l-1.5 15M5 9h14.5M4.5 15H19"/>',
    podcast: '<circle cx="12" cy="10" r="2.5"/><path d="M12 13v7M7.8 14.5a6 6 0 1 1 8.4 0"/>',
    calc: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'
  };
  const SYS = "/System/Applications", APPDIR = "/Applications";
  const A = (name, glyph, a, b, fg = "#fff", dir = SYS, running = false) => ({ name, glyph, bg: `linear-gradient(${a}, ${b})`, fg, dir, running });
  const APPS = [
    A("Safari", "compass", "#46B2FF", "#1A6FE0", "#fff", APPDIR, true),
    A("Safari Technology Preview", "compass", "#9B6BFF", "#5B2BD1", "#fff", APPDIR),
    A("Mail", "mail", "#55C6FF", "#1677F2", "#fff", SYS, true),
    A("Messages", "bubble", "#64F383", "#1DBE3D"),
    A("Maps", "pin", "#72E38A", "#2D9CDB"),
    A("Music", "music", "#FF6A85", "#F5264D"),
    A("Notes", "notes", "#FFE66B", "#F6C21B", "#5C4600", SYS, true),
    A("Calendar", "calendar", "#FFFFFF", "#E7E7EC", "#E8453C"),
    A("Reminders", "list", "#FFFFFF", "#E7E7EC", "#2F7CF6"),
    A("Photos", "photos", "#FFFFFF", "#E7E7EC", "#F28C28"),
    A("FaceTime", "camera", "#64F383", "#1DBE3D"),
    A("Finder", "finder", "#6BC4FF", "#2B7DE9", "#fff", "/System/Library/CoreServices", true),
    A("Preview", "preview", "#70CDFF", "#2D86E6"),
    A("Podcasts", "podcast", "#D884FF", "#8D3BEB"),
    A("App Store", "store", "#45B8FF", "#1471F0"),
    A("System Settings", "gear", "#A8A8B0", "#6B6B74"),
    A("Terminal", "terminal", "#4D4D52", "#1E1E21", "#fff", "/System/Applications/Utilities", true),
    A("Xcode", "hammer", "#55C6FF", "#1A6EE8", "#fff", APPDIR, true),
    A("Figma", "figma", "#2E2E31", "#19191B", "#fff", APPDIR),
    A("Slack", "hash", "#8A4597", "#4A154B", "#fff", APPDIR, true)
  ];
  const OTHER = {
    "Google Chrome": A("Google Chrome", "globe", "#FDFDFE", "#DCDCE2", "#3B7BEF", APPDIR, true),
    Spotify: A("Spotify", "music", "#3A3A3F", "#151517", "#4ADE80", APPDIR, true),
    "Docker Desktop": A("Docker Desktop", "box", "#5BB4FF", "#1D63ED", "#fff", APPDIR, true),
    Keynote: A("Keynote", "podium", "#5AB0FF", "#1C6CF0", "#fff", APPDIR, true)
  };
  const appNamed = (name) => APPS.find((a) => a.name === name) || OTHER[name];
  const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${G[name]}</svg>`;
  Object.assign(G, {
    ruler: '<path d="M4 15.5 15.5 4l4.5 4.5L8.5 20z"/><path d="m8 12 2 2M10.5 9.5l1.5 1.5M13 7l2 2"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.5-.9-1.5-1.4-2.6-1.4-1.5 0-2.6.8-2.6 2 0 2.8 5.4 1.4 5.4 4.2 0 1.2-1.2 2-2.8 2-1.2 0-2.3-.5-2.8-1.4M12 6.2v1.7M12 16.1v1.7"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
    trash: '<path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    restart: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    power: '<path d="M12 3.5v8M7 6.5a7.5 7.5 0 1 0 10 0"/>',
    halfmoon: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2.5M11.5 3.5v2.5"/>',
    desktop: '<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',
    sun: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
    half: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><rect x="5.5" y="7" width="5.5" height="10" rx="1" fill="currentColor" stroke="none"/>',
    full: '<path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5"/>',
    clip: '<rect x="5.5" y="5" width="13" height="16" rx="2.5"/><path d="M9 5V3.5h6V5M9 11h6M9 15h4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    text: '<path d="M5 6.5h14M5 11h14M5 15.5h9"/>',
    doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 13h5M9.5 16.5h5"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    sparkles: '<path d="M11 4.5 12.6 9 17 10.5 12.6 12 11 16.5 9.4 12 5 10.5 9.4 9z"/><path d="M18 15v4M16 17h4"/>',
    octagon: '<path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3z"/><path d="m9.5 9.5 5 5M14.5 9.5l-5 5"/>',
    port: '<path d="M9 3.5v4M15 3.5v4M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4M4 4l16 16"/>',
    grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.5"/>',
    windows: '<rect x="3.5" y="8" width="13" height="10" rx="2"/><path d="M7.5 8V6a1.5 1.5 0 0 1 1.5-1.5h10A1.5 1.5 0 0 1 20.5 6v8a1.5 1.5 0 0 1-1.5 1.5h-2.5"/>',
    toggle: '<rect x="3.5" y="7.5" width="17" height="9" rx="4.5"/><circle cx="15.5" cy="12" r="2.3" fill="currentColor"/>',
    bolt: '<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z"/>',
    command: '<path d="M9 9h6v6H9zM9 9H7a2 2 0 1 1 2-2zM15 9V7a2 2 0 1 1 2 2zM15 15h2a2 2 0 1 1-2 2zM9 15v2a2 2 0 1 1-2-2z"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 6h2"/>'
  });

  Object.assign(G, {
    alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.3 1.6M5 4.5 3 6.5M19 4.5l2 2"/>',
    repeat: '<path d="M17 3.5 20 6.5l-3 3"/><path d="M4 11.5v-1a4 4 0 0 1 4-4h12M7 20.5 4 17.5l3-3"/><path d="M20 12.5v1a4 4 0 0 1-4 4H4"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5s1.1-6.1 3.5-8.5z"/>',
    box: '<path d="m12 3.5 8 4.2v8.6l-8 4.2-8-4.2V7.7z"/><path d="m4 7.7 8 4.3 8-4.3M12 12v8.5"/>',
    podium: '<path d="M5 7.5h14l-2 6H7z"/><path d="M12 13.5v6M8.5 19.5h7M12 4v3.5"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1.8 2 5.2 2 7 0M9.3 9.6h.01M14.7 9.6h.01"/>',
    fx: '<path d="M13.5 4.5c-2 0-2.8 1-3.2 3L8.5 19.5c-.3 1.5-1 2-2 2"/><path d="M7.5 9.5h6M13.5 12.5l5 6M18.5 12.5l-5 6"/>',
    scroll: '<path d="M8 4.5h10a2 2 0 0 1 0 4h-2v9a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 17.5V17h9.5"/><path d="M8 4.5A2 2 0 0 0 6 6.5V17M10 9.5h3M10 13h3"/>',
    stack: '<path d="m12 4 8 4-8 4-8-4z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>'
  });

  const DOCS = { pdf: "#EF4B3F", numbers: "#2FB55A", key: "#2E86F5", png: "#8E6CF0", txt: "#8A8A94" };
  const docArt = (title) => {
    const ext = (/\.([a-z0-9]+)$/i.exec(title) || [0, "txt"])[1].toLowerCase();
    const c = DOCS[ext] || DOCS.txt;
    return `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M5.2 1.5h8.3l4.3 4.3v13.4a1.3 1.3 0 0 1-1.3 1.3H5.2a1.3 1.3 0 0 1-1.3-1.3V2.8a1.3 1.3 0 0 1 1.3-1.3z" fill="#FBFBFD" stroke="rgb(0 0 0 / 0.18)" stroke-width="0.5"/><path d="M13.5 1.5v3a1.3 1.3 0 0 0 1.3 1.3h3" fill="#E1E1E7" stroke="rgb(0 0 0 / 0.14)" stroke-width="0.5"/><rect x="3.9" y="12" width="13.9" height="4.6" fill="${c}"/><path d="M6.5 8.3h6M6.5 10h8" stroke="#C9C9D1" stroke-width="0.9" stroke-linecap="round"/></svg>`;
  };
  function artHTML(r) {
    if (r.app) return `<span class="pp-art app" style="background:${r.app.bg};color:${r.app.fg}">${svg(r.app.glyph)}</span>`;
    if (r.doc) return `<span class="pp-art pp-file">${docArt(r.title)}</span>`;
    return `<span class="pp-art sym" style="--tint:${r.tint || "var(--pal-accent)"}">${svg(r.glyph)}</span>`;
  }

  const KIND = {
    app: ["Application", "Launch"], toggle: ["Toggle", "Toggle"], action: ["Command", "Run"],
    file: ["File", "Open"], web: ["Web Search", "Search"], calculator: ["Calculator", "Copy"], reminder: ["Reminder", "Remind"]
  };
  const primaryHint = (r) => (!r ? "Open" : r.pk === "app" && r.app.running ? "Switch" : KIND[r.pk][1]);

  function rowEl(r) {
    const li = document.createElement("li");
    li.className = "pp-row";
    li.setAttribute("role", "option");
    li.innerHTML = '<span class="pp-ico"></span><span class="pp-tx"><span class="pp-t"></span><span class="pp-s"></span></span><span class="pp-tag">Licence</span><span class="pp-run" title="Running"></span><span class="pp-kind"></span><span class="pp-ret"></span><span class="pp-act"><b>⌘K</b>Actions</span>';
    fill(li, r);
    return li;
  }
  function fill(li, r) {
    const ico = $(".pp-ico", li);
    const face = r.app ? "app:" + r.app.name : r.doc ? "doc:" + r.title : r.glyph + (r.tint || "");
    if (ico.dataset.face !== face) {
      ico.dataset.face = face;
      ico.innerHTML = artHTML(r);
    }
    $(".pp-t", li).textContent = r.title;
    $(".pp-s", li).textContent = r.sub || "";
    $(".pp-kind", li).textContent = KIND[r.pk][0];
    $(".pp-ret", li).textContent = r.ret;
    li.classList.toggle("lic", !!r.paid);
    li.classList.toggle("running", !!(r.app && r.app.running && r.pk === "app"));
    li.classList.toggle("acts", !!r.actions);
  }

  const plural = (n, one) => `${n} ${n === 1 ? one : one + "s"}`;
  const BADGE = [["app", "app"], ["toggle", "toggle"], ["action", "action"], ["file", "file"], ["calculator", "calculation"], ["web", "web result"]];
  const badge = (rows) => BADGE.map(([k, one]) => [rows.filter((r) => r.pk === k).length, one]).filter(([n]) => n).map(([n, one]) => plural(n, one)).join(" · ");

  function hintsFor(r) {
    const h = [["↩", primaryHint(r)]];
    if (r && r.cmd) h.push(["⌘↩", r.cmd]);
    if (r && r.opt) h.push(["⌥↩", r.opt]);
    h.push(["↑↓", "Navigate"], ["Esc", "Dismiss"]);
    if (r && r.actions) h.push(["⌘K", "Actions"]);
    return h;
  }
  function paintFoot(panel, rows, r) {
    const hints = $(".pp-hints", panel);
    hints.textContent = "";
    hintsFor(r).forEach(([k, t]) => {
      const s = document.createElement("span");
      s.className = "pp-hint";
      const b = document.createElement("b");
      b.textContent = k;
      s.append(b, document.createTextNode(t));
      hints.appendChild(s);
    });
    $(".pp-badge", panel).textContent = badge(rows);
    const cp = $(".pp-cbtn.primary", panel), ca = $(".pp-cbtn.act", panel);
    $("span", cp).textContent = r && r.pk === "app" ? (r.app.running ? "Switch to Application" : "Open Application") : primaryHint(r);
    cp.hidden = !rows.length;
    ca.hidden = !(r && r.actions);
  }

  // ─── a small arithmetic parser; no eval ───

  function evaluate(src) {
    const s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/(\d)\s*x\s*(?=[\d(.])/gi, "$1*").replace(/,/g, "");
    if (!/\d/.test(s) || !/[-+*/^%()]/.test(s.replace(/^\s*-/, ""))) return null;
    let i = 0;
    const peek = () => { while (s[i] === " ") i++; return s[i]; };
    const fail = () => { throw 0; };
    function number() {
      peek();
      const m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(s.slice(i));
      if (!m) fail();
      i += m[0].length;
      return parseFloat(m[0]);
    }
    function primary() {
      const c = peek();
      if (c === "(") { i++; const v = expr(); if (peek() !== ")") fail(); i++; return v; }
      return number();
    }
    function postfix() {
      let v = primary();
      while (peek() === "%") { i++; v /= 100; }
      return v;
    }
    function unary() {
      const c = peek();
      if (c === "-") { i++; return -unary(); }
      if (c === "+") { i++; return unary(); }
      return power();
    }
    function power() {
      const b = postfix();
      if (peek() === "^") { i++; return Math.pow(b, unary()); }
      return b;
    }
    function term() {
      let v = unary();
      for (let c = peek(); c === "*" || c === "/"; c = peek()) {
        i++;
        const r = unary();
        if (c === "/" && r === 0) fail();
        v = c === "*" ? v * r : v / r;
      }
      return v;
    }
    function expr() {
      let v = term();
      for (let c = peek(); c === "+" || c === "-"; c = peek()) { i++; v = c === "+" ? v + term() : v - term(); }
      return v;
    }
    try {
      const v = expr();
      if (peek() !== undefined || !isFinite(v)) return null;
      return v;
    } catch (e) { return null; }
  }
  const fmt = (v) => parseFloat(v.toPrecision(12)).toLocaleString("en-US", { maximumFractionDigits: 10 });

  function score(q, name) {
    const n = name.toLowerCase();
    if (n.startsWith(q)) return 300 - n.length;
    if (n.split(/\s+/).some((w) => w.startsWith(q))) return 200 - n.length;
    if (n.includes(q)) return 150 - n.length;
    let at = -1, gaps = 0;
    for (const ch of q) {
      const next = n.indexOf(ch, at + 1);
      if (next < 0) return null;
      gaps += next - at - 1;
      at = next;
    }
    return 100 - gaps - n.length * 0.1;
  }
  const best = (q, names, fuzzy) => {
    let top = null;
    names.forEach((n) => {
      const s = score(q, n);
      if (s !== null && (fuzzy || s >= 150 - n.length) && (top === null || s > top)) top = s;
    });
    return top;
  };

  const TINT = { teal: "#2ECC71", green: "#30D158", pink: "#FF5188", purple: "#9B59B6", blue: "#3A9EFF", amber: "#F39C12", red: "#E74C3C", indigo: "#5E5CE6", cyan: "#32ADE6", mint: "#00C7BE", orange: "#FF9F0A", sys: "#FF453A" };

  const SCOPES = [
    ["app:", "apps:", "Apps", "grid", TINT.purple, "Search apps…"],
    ["file:", "files:", "Files", "folder", TINT.blue, "Search files…"],
    ["clip:", "clipboard:", "Clipboard", "clip", TINT.pink, "Search clipboard…", true],
    ["win:", "windows:", "Windows", "windows", TINT.teal, "Switch to window…"],
    ["toggle:", "toggles:", "Toggles", "toggle", TINT.amber, "Search toggles…"],
    [">", ">", "Actions", "bolt", null, "Run an action…"],
    ["sc:", "shortcuts:", "Shortcuts", "command", TINT.cyan, "Run a shortcut…", true],
    ["script:", "scripts:", "Scripts", "terminal", TINT.mint, "Run a script…", true],
    ["sim:", "simulators:", "Simulators", "phone", TINT.indigo, "Boot a simulator…", true]
  ].map(([prefix, canon, name, glyph, tint, placeholder, paid]) => ({ prefix, canon, name, glyph, tint, placeholder, paid }));
  const ALIASES = { "apps:": "app:", "a:": "app:", "files:": "file:", "f:": "file:", "clipboard:": "clip:", "clips:": "clip:", "c:": "clip:", "windows:": "win:", "toggles:": "toggle:", "t:": "toggle:", "actions:": ">", "action:": ">", "do:": ">", "shortcuts:": "sc:", "shortcut:": "sc:", "scripts:": "script:", "simulators:": "sim:" };

  const SYSTEM = [
    ["Lock Screen", "Lock and require password", "lock", ["lock"], TINT.sys],
    ["Sleep", "Put the Mac to sleep", "moon", [], TINT.indigo],
    ["Display Sleep", "Put the display to sleep", "desktop", [], TINT.indigo],
    ["Restart…", "Confirm before restarting", "restart", ["reboot"], TINT.orange],
    ["Shut Down…", "Confirm before powering off", "power", ["shutdown", "power off"], TINT.sys],
    ["Empty Trash", "Permanently remove items in Trash", "trash", ["trash"], TINT.sys]
  ];
  const TOGGLES = [
    { name: "Dark Mode", sub: "Switch system appearance", glyph: "halfmoon", tint: TINT.indigo, on: false, keys: ["dark", "appearance"] },
    { name: "Caffeinate", sub: "Keep the Mac awake", onSub: "Active indefinitely", glyph: "cup", tint: TINT.orange, on: false, keys: ["keep awake", "awake", "no sleep"] },
    { name: "Hide Desktop Icons", sub: "Clean look while presenting or recording", glyph: "desktop", tint: TINT.blue, on: false, keys: ["hide desktop", "desktop"] },
    { name: "Night Shift", sub: "Warmer colours after dark", glyph: "moon", tint: TINT.amber, on: true, keys: [] },
    { name: "True Tone", sub: "Match the display to the room", glyph: "sun", tint: TINT.amber, on: true, keys: [] }
  ];
  const SNAPS = [["Left Half", "half"], ["Right Half", "half"], ["Top Half", "half"], ["Fullscreen", "full"], ["Center", "full"], ["Left Third", "half"], ["Next Screen", "windows"]];
  const CLIPS = [
    { title: "https://hutch.coursion.studio/pricing", sub: "2 min. ago" },
    { title: "#FF7A59", sub: "14 min. ago" },
    { title: "Moved to Thursday 3pm, same room. I'll bring the deck.", sub: "1 hr. ago" },
    { title: "git commit -m \"Ship the pricing page\"", sub: "yesterday" }
  ];
  const FILES = [
    ["Invoice-2026-10.pdf", "~/Documents"],
    ["Q4 budget.numbers", "~/Documents/Finance"],
    ["Launch deck.key", "~/Desktop"],
    ["Screenshot 2026-10-14 at 09.41.png", "~/Desktop"],
    ["trip-itinerary.pdf", "~/Downloads"]
  ];
  const WINDOWS = [["Inbox", "Mail"], ["hutch-release", "Terminal"], ["Launch deck.key", "Keynote"], ["Pricing · Hutch", "Safari"]];
  const PROCS = [["Google Chrome", 812, "com.google.Chrome"], ["Slack", 1043, "com.tinyspeck.slackmacgap"], ["Xcode", 2210, "com.apple.dt.Xcode"], ["Spotify", 1388, "com.spotify.client"], ["Docker Desktop", 977, "com.docker.docker"]];
  const PORTS = [[3000, "node", 4127], [5173, "vite", 4380], [8000, "python3", 5012], [5432, "postgres", 611]];
  const EMOJI = [["🔥", "Fire", "lit hot fire"], ["🥳", "Partying Face", "party celebrate"], ["🎉", "Party Popper", "celebrate party tada"], ["🎊", "Confetti Ball", "celebrate party"], ["🎈", "Balloon", "party birthday"], ["🚀", "Rocket", "launch ship fast"], ["✨", "Sparkles", "shine magic ai"], ["👍", "Thumbs Up", "yes good approve lgtm"], ["❤️", "Red Heart", "love heart"]];
  const SHORTCUTS = [["Morning routine", "Shortcut"], ["Resize images", "Shortcut"], ["Log water", "Shortcut"]];
  const SCRIPTS = [["Rename screenshots", "AppleScript"], ["Mute all tabs", "AppleScript"]];
  const SIMS = [["iPhone 16 Pro", "iOS 18.2 · Shut down"], ["iPad Air 13-inch", "iPadOS 18.2 · Shut down"], ["Apple Watch Series 10", "watchOS 11.2 · Shut down"]];

  const FX = { usd: 1, eur: 0.92, gbp: 0.79, jpy: 152, chf: 0.91, cad: 1.37, aud: 1.52, cny: 7.24, inr: 83.5, try: 32.5, sek: 10.5, nok: 10.8, pln: 4.05 };
  const FX_ALIAS = { $: "usd", dollar: "usd", dollars: "usd", "€": "eur", euro: "eur", euros: "eur", "£": "gbp", pound: "gbp", pounds: "gbp", quid: "gbp", yen: "jpy", tl: "try", lira: "try" };
  const UNITS = {
    m: ["len", 1], meter: ["len", 1], meters: ["len", 1], km: ["len", 1000], cm: ["len", 0.01], mm: ["len", 0.001], in: ["len", 0.0254], inch: ["len", 0.0254], inches: ["len", 0.0254], ft: ["len", 0.3048], feet: ["len", 0.3048], foot: ["len", 0.3048], yd: ["len", 0.9144], mi: ["len", 1609.344], mile: ["len", 1609.344],
    kg: ["mass", 1], g: ["mass", 0.001], lb: ["mass", 0.453592], lbs: ["mass", 0.453592], oz: ["mass", 0.0283495],
    c: ["temp", 1], celsius: ["temp", 1], f: ["temp", 2], fahrenheit: ["temp", 2], k: ["temp", 3], kelvin: ["temp", 3],
    l: ["vol", 1], liter: ["vol", 1], liters: ["vol", 1], ml: ["vol", 0.001], gal: ["vol", 3.78541], qt: ["vol", 0.946353], cup: ["vol", 0.24],
    s: ["time", 1], sec: ["time", 1], min: ["time", 60], h: ["time", 3600], hr: ["time", 3600], hour: ["time", 3600], d: ["time", 86400], day: ["time", 86400]
  };
  const num = (v, d) => v.toLocaleString("en-US", { maximumFractionDigits: d });

  function convert(q) {
    const t = q.toLowerCase().replace(/,/g, ".").split(/\s+/).filter(Boolean);
    if (t.length < 4 || (t[2] !== "to" && t[2] !== "in")) return null;
    const v = Number(t[0]);
    if (!isFinite(v) || t[0] === "") return null;
    const cf = FX[t[1]] ? t[1] : FX_ALIAS[t[1]], ct = FX[t[3]] ? t[3] : FX_ALIAS[t[3]];
    if (cf && ct) {
      const out = num((v / FX[cf]) * FX[ct], 2) + " " + ct.toUpperCase();
      return { id: "fx", title: out, raw: out, sub: `${q.trim()} · example rate, live in the app`, glyph: "coin", tint: TINT.green, ret: "Copy", pk: "calculator", kind: "copy", paid: true };
    }
    const a = UNITS[t[1]], b = UNITS[t[3]];
    if (!a || !b || a[0] !== b[0]) return null;
    let out;
    if (a[0] === "temp") {
      const c = a[1] === 1 ? v : a[1] === 2 ? (v - 32) * 5 / 9 : v - 273.15;
      out = b[1] === 1 ? c : b[1] === 2 ? c * 9 / 5 + 32 : c + 273.15;
    } else out = (v * a[1]) / b[1];
    const text = `${num(out, 4)} ${t[3]}`;
    return { id: "convert", title: text, raw: text, sub: q.trim(), glyph: "ruler", tint: TINT.mint, ret: "Copy", pk: "calculator", kind: "copy", paid: true };
  }

  const R = {
    app: (app) => ({ id: "app:" + app.name, title: app.name, sub: app.running ? `${app.dir} · Running` : app.dir, app, ret: "Launch", pk: "app", kind: "app", actions: true, cmd: app.running ? "Quit" : null, opt: "Reveal in Finder" }),
    system: ([title, sub, glyph, , tint]) => ({ id: "sys:" + title, title, sub, glyph, tint, ret: "Run", pk: "action", kind: "system" }),
    toggle: (t) => ({ id: "tg:" + t.name, title: t.name, sub: t.on && t.onSub ? t.onSub : t.sub, glyph: t.glyph, tint: t.tint, ret: t.on ? "Off" : "On", pk: "toggle", kind: "toggle", ref: t }),
    snap: ([label, glyph]) => ({ id: "snap:" + label, title: "Snap to " + label, sub: "Window Manager", glyph, tint: TINT.purple, ret: "Snap", pk: "action", kind: "snap" }),
    clip: (c, n) => ({ id: "clip:" + n, title: c.title, sub: c.sub, glyph: "clip", tint: TINT.purple, ret: "Paste", pk: "action", kind: "clip", paid: true }),
    file: ([title, sub]) => ({ id: "file:" + title, title, sub, doc: true, ret: "Open", pk: "file", kind: "file" }),
    win: ([title, app]) => ({ id: "win:" + title, title, sub: app, app: appNamed(app), ret: "Switch", pk: "action", kind: "win" }),
    emoji: ([char, name, keys]) => ({ id: "emo:" + name, title: `${char}  ${name}`, raw: char, sub: keys.split(" ").slice(0, 4).join(" · "), glyph: "smile", tint: "#FFB347", ret: "Copy", pk: "action", kind: "copy", cmd: "Paste into focused app", opt: "Copy character only" }),
    proc: ([name, pid, bundle]) => ({ id: "kill:" + pid, title: name, sub: `PID ${pid} · ${bundle}`, app: appNamed(name), ret: "Run", pk: "action", kind: "kill", paid: true, actions: true, cmd: "Force Quit" }),
    port: ([port, cmd, pid]) => ({ id: "port:" + port, title: `Kill port ${port} — ${cmd}`, sub: `PID ${pid} · listening on 127.0.0.1:${port}`, glyph: "port", tint: TINT.red, ret: "Run", pk: "action", kind: "port", paid: true, actions: true }),
    scope: (s) => ({ id: "scope:" + s.name, title: s.name, sub: `Type "${s.canon}" · press ↩ to activate`, glyph: s.glyph, tint: s.tint, ret: "Run", pk: "action", kind: "scope", scope: s, paid: s.paid }),
    plain: (kind, glyph, tint, paid, actions) => ([title, sub]) => ({ id: kind + ":" + title, title, sub, glyph, tint, ret: "Run", pk: "action", kind, paid, actions })
  };

  function rank(q, items, names, make, limit, fuzzy) {
    return items
      .map((it) => ({ it, s: q ? best(q, names(it), fuzzy) : 0 }))
      .filter((m) => m.s !== null)
      .sort((a, b) => b.s - a.s)
      .slice(0, limit)
      .map((m, n) => make(m.it, n));
  }

  function scoped(prefix, rest, limit) {
    const q = rest.trim().toLowerCase();
    const one = (n) => [n.toLowerCase()];
    switch (prefix) {
      case "app:": return rank(q, APPS, (a) => one(a.name), R.app, limit, true);
      case "file:": return rank(q, FILES, (f) => one(f[0]), R.file, limit, true);
      case "clip:": return rank(q, CLIPS, (c) => one(c.title), R.clip, limit, false);
      case "win:": return rank(q, WINDOWS, (w) => [w[0].toLowerCase(), w[1].toLowerCase()], R.win, limit, true);
      case "toggle:": return rank(q, TOGGLES, (t) => [t.name.toLowerCase(), ...t.keys], R.toggle, limit, true);
      case ">": return [...rank(q, SYSTEM, (s) => [s[0].toLowerCase(), ...s[3]], R.system, limit, false), ...rank(q, SNAPS, (s) => ["snap to " + s[0].toLowerCase()], R.snap, limit, false)].slice(0, limit);
      case "sc:": return rank(q, SHORTCUTS, (s) => one(s[0]), R.plain("shortcut", "stack", TINT.purple, true, true), limit, true);
      case "script:": return rank(q, SCRIPTS, (s) => one(s[0]), R.plain("script", "scroll", TINT.amber, true, true), limit, true);
      case "sim:": return rank(q, SIMS, (s) => one(s[0]), R.plain("sim", "phone", TINT.blue, true, true), limit, true);
    }
    return [];
  }

  function scopeOf(query) {
    const lq = query.toLowerCase();
    const keys = [...SCOPES.map((s) => s.prefix), ...Object.keys(ALIASES)].sort((a, b) => b.length - a.length);
    const hit = keys.find((k) => lq.startsWith(k));
    if (!hit) return null;
    const prefix = ALIASES[hit] || hit;
    return { scope: SCOPES.find((s) => s.prefix === prefix), rest: query.slice(hit.length) };
  }

  const webRow = (q) => ({ id: "web", title: `Search the web for "${q}"`, sub: "Routed through Browser Picker", glyph: "search", tint: TINT.teal, ret: "Search", pk: "web", kind: "web" });
  const RECENT = ["Safari", "Mail", "Notes", "Terminal", "Xcode", "Calendar", "Music"].map((n) => R.app(appNamed(n)));

  function results(query, limit = 3) {
    const q = query.trim();
    if (!q) return [];
    const lq = q.toLowerCase();
    if (lq === ":") return SCOPES.map(R.scope);
    const sc = scopeOf(q);
    if (sc) return scoped(sc.scope.prefix, sc.rest, limit).map((r) => Object.assign(r, { paid: false }));

    const emo = /^emoji(\s+(.*))?$/.exec(lq) || (/^:\S/.test(lq) ? [0, 0, lq.slice(1)] : null);
    if (emo) {
      const n = (emo[2] || "").trim();
      return EMOJI.filter(([, name, keys]) => !n || name.toLowerCase().split(" ").concat(keys.split(" ")).some((w) => w.startsWith(n))).slice(0, limit).map(R.emoji);
    }
    const ai = /^ai\s+(.+)/.exec(q);
    if (ai) {
      const p = ai[1].length > 54 ? ai[1].slice(0, 54) + "…" : ai[1];
      return [
        { id: "ai", title: `Ask AI: ${p}`, sub: "Uses your own API key · Anthropic or OpenAI-compatible", glyph: "sparkles", ret: "Run", pk: "action", kind: "ai", paid: true },
        webRow(q)
      ];
    }
    const rem = /^(?:remind(?:\s+me)?(?:\s+in)?\s+)(\d+)\s*([smh])\w*\s*(.*)$/.exec(lq) || /^every\s+(\d+)\s*([smh])\w*\s*(.*)$/.exec(lq);
    if (rem || /^remind\b/.test(lq) || /^every\b/.test(lq)) {
      const every = /^every/.test(lq);
      if (!rem) return [{ id: "rem:hint", title: every ? "Every 30 min: stretch" : "Remind me in 45 min: stretch", sub: every ? "Type a gap and a name, like every 30m stretch" : "Type a time and a name, like remind 45m stretch", glyph: every ? "repeat" : "alarm", tint: "#FF9F0A", ret: "Remind", pk: "reminder", kind: "remind", cmd: "Create and edit" }];
      const n = +rem[1], u = rem[2], label = rem[3].trim() || "Reminder";
      const mins = u === "h" ? n * 60 : u === "m" ? n : Math.max(1, Math.round(n / 60));
      const spoken = u === "h" ? (n === 1 ? "hour" : n + " hours") : u === "s" ? n + " sec" : n + " min";
      const now = new Date(), at = now.getHours() * 60 + now.getMinutes() + mins, hh = String(Math.floor(at / 60) % 24).padStart(2, "0"), mm = String(at % 60).padStart(2, "0");
      return [{ id: "rem:" + (every ? "e" : "o"), title: every ? `Every ${spoken}: ${label}` : `Remind me in ${spoken}: ${label}`, label, mins, sub: every ? `Repeats · first at ${hh}:${mm}` : `Once · fires at ${hh}:${mm}`, glyph: every ? "repeat" : "alarm", tint: "#FF9F0A", ret: "Remind", pk: "reminder", kind: "remind", cmd: "Create and edit" }];
    }
    const kill = /^(?:kill|quit)(?:\s+(.*))?$/.exec(lq);
    if (kill && !/^kill port/.test(lq)) return rank((kill[1] || "").trim(), PROCS, (p) => [p[0].toLowerCase(), p[2]], R.proc, limit, false);
    const port = /^(?:kill\s+)?ports?(?:\s+(\d*))?$/.exec(lq);
    if (port) return PORTS.filter((p) => !port[1] || String(p[0]).startsWith(port[1])).slice(0, limit).map(R.port);

    const rows = [];
    const conv = convert(q);
    if (conv) rows.push(conv);
    const v = conv ? null : evaluate(q);
    if (v !== null) rows.push({ id: "calc", title: fmt(v), raw: String(parseFloat(v.toPrecision(12))), sub: q, glyph: "fx", tint: TINT.pink, ret: "Copy", pk: "calculator", kind: "copy" });
    const pool = [];
    const add = (s, w, row) => { if (s !== null) pool.push({ s: s + w, row }); };
    APPS.forEach((a) => add(score(lq, a.name), 40, R.app(a)));
    if (lq.length > 1) {
      TOGGLES.forEach((t) => add(best(lq, [t.name.toLowerCase(), ...t.keys], false), 22, R.toggle(t)));
      SYSTEM.forEach((s) => add(best(lq, [s[0].toLowerCase(), ...s[3]], false), 18, R.system(s)));
      SNAPS.forEach((s) => add(best(lq, [s[0].toLowerCase(), "snap to " + s[0].toLowerCase()], false), 18, R.snap(s)));
      FILES.forEach((f) => add(best(lq, [f[0].toLowerCase()], false), 8, R.file(f)));
    }
    pool.sort((a, b) => b.s - a.s).forEach((p) => rows.push(p.row));
    rows.push(webRow(q));
    return rows.slice(0, limit);
  }

  // ─── Pounce, rising from the keys ───

  (() => {
    const stage = $(".js-pk");
    if (!stage) return;
    const sec = stage.closest(".pk");
    const kbwrap = $(".pk-kbwrap", stage);
    const kb = $(".kb", stage);
    const panel = $(".pk-panel", stage);
    const input = $("input", panel);
    const list = $("ul", panel);
    const box = $(".pp-results", panel);
    const chip = $(".pp-scope", panel);
    const out = $(".pk-out", stage);
    const nudge = $(".pk-nudge", stage);
    const pointer = $(".pk-pointer", stage);
    const ring = $(".pk-ring", stage);
    const count = $(".js-try-count", sec);
    const chips = $$(".chip-q", sec);
    const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
    function springAt(t, response = 0.45, damping = 0.85) {
      if (t <= 0) return 0;
      const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
    }
    const params = new URLSearchParams(location.search);
    const touch = params.has("touch") || matchMedia("(hover: none)").matches;
    const reduced = () => still.matches;
    const narrow = () => innerWidth <= 560;
    if (touch) { $(".pk-verb", sec).textContent = "tap the keys"; sec.classList.add("is-touch"); }
    const go = $(".js-pk-go", sec);
    const HOT = ["commandL", "space"];
    const PLACEHOLDER = input.placeholder;

    const K = (id, label, w = 1, sm = false) => ({ id, label, w, sm });
    const letters = (s) => [...s].map((c) => K(c, c.toUpperCase()));
    const ROWS = [
      [K("`", "`"), ...letters("1234567890-="), K("delete", "⌫", 1.5, true)],
      [K("tab", "⇥", 1.5, true), ...letters("qwertyuiop[]\\")],
      [K("caps", "⇪", 1.75, true), ...letters("asdfghjkl;'"), K("return", "⏎", 1.75, true)],
      [K("shiftL", "⇧", 2.25, true), ...letters("zxcvbnm,./"), K("shiftR", "⇧", 2.25, true)],
      [K("fn", "fn", 1, true), K("controlL", "⌃"), K("optionL", "⌥"), K("commandL", "⌘", 1.25), K("space", "", 5), K("commandR", "⌘", 1.25), K("optionR", "⌥"), K("leftArrow", "←", 1, true), K("vertical", "", 1, true), K("rightArrow", "→", 1, true)]
    ];
    const caps = new Map();
    ROWS.forEach((row) => {
      const r = document.createElement("div");
      r.className = "kb-row";
      row.forEach((k) => {
        const key = document.createElement("div");
        key.className = "key";
        key.style.setProperty("--w", k.w);
        const cap = (id, label, sm) => {
          const c = document.createElement("div");
          c.className = "cap" + (sm ? " sm" : "");
          c.innerHTML = "<span></span>";
          c.firstChild.textContent = label;
          caps.set(id, c);
          return c;
        };
        if (k.id === "vertical") { key.classList.add("stack"); key.append(cap("upArrow", "↑", true), cap("downArrow", "↓", true)); }
        else key.append(cap(k.id, k.label, k.sm));
        r.appendChild(key);
      });
      kb.appendChild(r);
    });

    const SHIFTED = { "+": "=", "*": "8", ":": ";", "?": "/", "!": "1", "@": "2", "(": "9", ")": "0", "_": "-", '"': "'", "<": ",", ">": "." };
    function idsForChar(ch) {
      if (ch === " ") return ["space"];
      const lc = ch.toLowerCase();
      if (SHIFTED[ch]) return ["shiftL", SHIFTED[ch]];
      if (/[a-z0-9`\-=[\]\\;',./]/.test(lc)) return ch !== lc ? ["shiftL", lc] : [lc];
      return [];
    }
    const CODE = {
      Backquote: "`", Minus: "-", Equal: "=", Backspace: "delete", Tab: "tab", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
      CapsLock: "caps", Semicolon: ";", Quote: "'", Enter: "return", NumpadEnter: "return", ShiftLeft: "shiftL", ShiftRight: "shiftR",
      Comma: ",", Period: ".", Slash: "/", ControlLeft: "controlL", ControlRight: "controlL", AltLeft: "optionL", AltRight: "optionR",
      MetaLeft: "commandL", MetaRight: "commandR", OSLeft: "commandL", OSRight: "commandR", Space: "space",
      ArrowLeft: "leftArrow", ArrowRight: "rightArrow", ArrowUp: "upArrow", ArrowDown: "downArrow", IntlBackslash: "`"
    };
    const toId = (code) => CODE[code] || (/^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : /^Digit\d$/.test(code) ? code[5] : null);

    const t0 = performance.now();
    const clock = () => (performance.now() - t0) / 1000;
    const fresh = () => ({ open: false, pFrom: 0, tToggle: -99, scope: null, sel: 0, rows: [], down: new Map(), out: null, nudge: null, hFrom: 0, hTo: 0, hAt: -99, ptr: [], clickAt: [] });
    let st = fresh();
    let els = new Map();

    function openP(now) {
      const t = now - st.tToggle;
      return st.open ? lerp(st.pFrom, 1, springAt(t)) : lerp(st.pFrom, 0, easeOut(t / 0.12));
    }
    function fadeP(now) {
      const t = clamp((now - st.tToggle) / 0.2);
      return st.open ? lerp(st.pFrom, 1, t) : lerp(st.pFrom, 0, t);
    }
    function setOpen(on, now) {
      if (st.open === on) return;
      st.pFrom = clamp(reduced() ? fadeP(now) : openP(now));
      st.open = on;
      st.tToggle = now;
      sec.classList.toggle("is-open", on);
      panel.setAttribute("aria-hidden", on ? "false" : "true");
      input.tabIndex = on ? 0 : -1;
      kbwrap.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { st.sel = 0; render(now, true); }
      else if (document.activeElement === input) {
        if (touch) input.blur();
        else { kbwrap.classList.add("quiet"); kbwrap.focus({ preventScroll: true }); }
      }
      wake();
    }

    const full = () => (st.scope ? st.scope.prefix : "") + input.value;
    const norm = (text) => { const sc = scopeOf(text); return sc ? sc.scope.prefix + sc.rest.replace(/^\s+/, "") : text; };
    function showScope() {
      chip.hidden = !st.scope;
      if (st.scope) {
        $(".pp-scope-ico", chip).innerHTML = svg(st.scope.glyph);
        $("b", chip).textContent = st.scope.name;
        chip.setAttribute("aria-label", `Remove the ${st.scope.name} scope`);
      }
      input.placeholder = st.scope ? st.scope.placeholder : PLACEHOLDER;
    }
    function setQuery(text) {
      const sc = scopeOf(text);
      st.scope = sc ? sc.scope : null;
      input.value = sc ? sc.rest.replace(/^\s+/, "") : text;
      showScope();
    }
    const metric = (n) => parseFloat(getComputedStyle(panel).getPropertyValue(n)) || 0;
    const visibleRows = () => (narrow() ? 4 : 5);
    function heightAt(now) {
      if (reduced()) return st.hTo;
      return lerp(st.hFrom, st.hTo, springAt(now - st.hAt, 0.34, 0.86));
    }
    let countTimer = 0;
    function render(now, fromZero) {
      const q = full();
      st.rows = q.trim() || st.scope ? results(q, 8) : RECENT.slice(0, 5);
      st.sel = Math.min(st.sel, Math.max(0, st.rows.length - 1));
      const next = new Map();
      st.rows.forEach((r) => {
        let li = els.get(r.id);
        if (li) fill(li, r);
        else {
          li = rowEl(r);
          li.id = "try-" + r.id.replace(/[^a-z0-9]/gi, "-");
          li.addEventListener("mousedown", (e) => e.preventDefault());
          li.addEventListener("click", () => {
            interact();
            if (!st.open) return;
            st.sel = st.rows.findIndex((x) => x.id === li.dataset.rid);
            mark();
            activate(clock());
          });
        }
        li.dataset.rid = r.id;
        next.set(r.id, li);
        list.appendChild(li);
      });
      els.forEach((li, id) => { if (!next.has(id)) li.remove(); });
      els = next;
      box.classList.toggle("empty", !st.rows.length);
      const row = metric("--row"), gap = metric("--gap"), pad = metric("--pad-t") + metric("--pad-b");
      const n = Math.min(st.rows.length, visibleRows());
      st.hFrom = fromZero ? 0 : heightAt(now);
      st.hTo = n ? pad + n * row + (n - 1) * gap : metric("--empty-h");
      st.hAt = now;
      chips.forEach((c) => c.classList.toggle("on", st.open && norm(c.dataset.q) === q));
      clearTimeout(countTimer);
      if (touched) countTimer = setTimeout(() => { if (count) count.textContent = q.trim() ? `${st.rows.length} result${st.rows.length === 1 ? "" : "s"}` : ""; }, 400);
      mark();
      wake();
    }
    function mark() {
      box.style.setProperty("--sel", st.sel);
      st.rows.forEach((r, n) => {
        const li = els.get(r.id);
        li.classList.toggle("sel", n === st.sel);
        li.setAttribute("aria-selected", n === st.sel ? "true" : "false");
      });
      const r = st.rows[st.sel];
      paintFoot(panel, st.rows, r);
      if (r) input.setAttribute("aria-activedescendant", els.get(r.id).id);
      else input.removeAttribute("aria-activedescendant");
      const step = metric("--row") + metric("--gap");
      box.scrollTop = Math.max(0, (st.sel - visibleRows() + 1) * step);
    }

    function press(ids, now, hold = 0.12) { ids.forEach((id) => st.down.set(id, now + hold)); wake(); }
    function typeChar(ch, now) {
      setQuery(full() + ch);
      st.sel = 0;
      render(now);
      press(idsForChar(ch), now);
    }
    function copy(text, real) {
      if (real && touched && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    }

    const appArt = (r) => `<span class="pp-art app" style="background:${r.app.bg};color:${r.app.fg}">${svg(r.app.glyph)}</span>`;
    const remArt = (r) => `<span class="pp-art sym" style="--tint:#FF9F0A">${svg(r.glyph)}</span>`;
    function outcome(r, cmd, real) {
      if (cmd && r.kind === "app" && r.app.running) return [appArt(r), `${r.title} quits`, "⌘↩ quits a running app"];
      if (cmd && r.kind === "remind") return [remArt(r), r.label || "Reminder", "Created · open to edit"];
      switch (r.kind) {
        case "copy":
          copy(r.raw, real);
          return r.pk === "calculator" ? [`<span>${r.title}</span>`, `Copied ${r.raw}`, r.sub] : [`<span>${r.raw}</span>`, `Copied ${r.title.replace(/^\S+\s+/, "")}`, "Paste it anywhere"];
        case "app": return [appArt(r), r.app.running ? `${r.title} comes forward` : `${r.title} opens`, "On your Mac"];
        case "file": return [svg("doc"), `${r.title} opens`, "In Preview, on your Mac"];
        case "remind": return [remArt(r), r.label || "Reminder", r.title.startsWith("Every") ? r.sub : "Once · Reminders"];
        case "web": return [svg("globe"), "Opens in your browser", "Routed by Browser Picker"];
        case "toggle": r.ref.on = !r.ref.on; return [svg(r.glyph), `${r.title} ${r.ref.on ? "on" : "off"}`, "On your Mac"];
        case "system": return [svg(r.glyph), /…$/.test(r.title) ? `${r.title.slice(0, -1)} asks first` : r.title, "On your Mac"];
        case "snap": return [svg(r.glyph), "Your last window snaps", "Window Manager"];
        case "clip": return [svg("clip"), "Pastes into your last app", "Clipboard history"];
        case "win": return [appArt(r), `Switches to ${r.sub}`, r.title];
        case "ai": return [svg("sparkles"), "Answers stream into a window", "Uses your own API key"];
        case "kill": return [appArt(r), `${r.title} quits gracefully`, "Force Quit is one more key"];
        case "port": return [svg("port"), "Sends SIGTERM to the listener", r.sub];
      }
      return [`<span class="pp-art sym" style="--tint:${r.tint || "var(--pal-accent)"}">${svg(r.glyph || "bolt")}</span>`, r.title, "Runs on your Mac"];
    }
    function activate(now, cmd, real) {
      const r = st.rows[st.sel];
      if (!r) return;
      press(cmd ? ["commandL", "return"] : ["return"], now, 0.16);
      if (r.kind === "scope") { setQuery(r.scope.prefix); st.sel = 0; render(now); return; }
      const o = outcome(r, cmd, real);
      st.out = { kind: r.kind === "remind" && !cmd ? "remind" : "plain", mins: r.mins || 10, t: now };
      $(".pk-out-art", out).innerHTML = o[0];
      $(".pk-out-tx b", out).textContent = o[1];
      $(".pk-out-tx small", out).textContent = o[2];
      $(".pk-out-key", out).innerHTML = st.out.kind === "remind" ? "" : cmd ? "<kbd>⌘</kbd><kbd>↩</kbd>" : "<kbd>↩</kbd>";
      if (count && touched) count.textContent = o[1];
      setOpen(false, now);
    }
    function escape(now) {
      press(["esc"], now);
      if (st.scope) { setQuery(""); st.sel = 0; render(now); return; }
      setOpen(false, now);
    }
    function moveSel(d, now) {
      if (!st.rows.length) return;
      st.sel = (st.sel + d + st.rows.length) % st.rows.length;
      mark();
      press([d > 0 ? "downArrow" : "upArrow"], now);
    }
    function openFresh(now, seed) {
      if (!st.out || st.out.kind !== "remind" || !touched) st.out = null;
      setQuery(seed || "");
      st.sel = 0;
      if (st.open) render(now);
      else setOpen(true, now);
    }
    function showNudge(html, now) { st.nudge = { t: now }; nudge.innerHTML = html; wake(); }

    let space = null, pFace = -1;
    function measure() {
      const prev = [kbwrap.style.transform, panel.style.transform, stage.style.transform];
      kbwrap.style.transform = "none"; panel.style.transform = "none";
      const sr = stage.getBoundingClientRect();
      const c = caps.get("space").getBoundingClientRect();
      const f = $(".pp-field", panel).getBoundingClientRect();
      space = { x: c.left + c.width / 2 - sr.left, y: c.top + c.height / 2 - sr.top, fy: f.top + f.height / 2 - sr.top };
      kbwrap.style.transform = prev[0]; panel.style.transform = prev[1];
    }
    addEventListener("resize", () => { space = null; pFace = -1; wake(); });

    function paint(now) {
      if (!space) measure();
      const rm = reduced();
      const p = rm ? (st.open ? 1 : 0) : openP(now);
      const fp = rm ? fadeP(now) : clamp(p);
      caps.forEach((c, id) => {
        const on = (st.down.get(id) || -1) > now;
        c.classList.toggle("on", on);
        c.classList.toggle("hot", !on && HOT.includes(id) && !st.open);
      });
      kb.classList.toggle("open", st.open);
      if (p !== pFace) {
        pFace = p;
        const kp = rm ? 0 : p;
        kbwrap.style.transform = `translateY(${kp * (narrow() ? 46 : 64)}px) scale(${1 - kp * 0.1})`;
        kb.style.transform = `rotateX(${24 + kp * 16}deg)`;
        panel.style.transform = `translateY(${(1 - p) * (space.y - space.fy)}px) scale(${0.34 + 0.66 * p}, ${0.2 + 0.8 * p})`;
      }
      kbwrap.style.opacity = String(1 - fp * 0.38);
      panel.style.opacity = String(clamp(fp * 2.2));
      box.style.height = heightAt(now).toFixed(1) + "px";

      if (st.out) {
        const t = now - st.out.t;
        const life = st.out.kind === "remind" ? Infinity : 2.6;
        const inS = rm ? clamp(t / 0.2) : springAt(t - 0.08);
        const outF = clamp((t - life) / 0.35);
        out.style.opacity = st.open ? "0" : String(clamp(inS * 1.4) * (1 - outF));
        out.style.transform = `translateX(-50%) translateY(${rm ? 0 : (1 - inS) * 26 - outF * 8}px) scale(${rm ? 1 : 0.94 + 0.06 * inS})`;
        const cnt = $(".pk-out-count", out);
        if (st.out.kind === "remind") {
          const left = Math.max(0, st.out.mins * 60 - Math.floor(t));
          const txt = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
          if (cnt.textContent !== txt) cnt.textContent = txt;
        } else if (cnt.textContent) cnt.textContent = "";
        if (outF >= 1) st.out = null;
      } else out.style.opacity = "0";

      if (st.nudge) {
        const t = now - st.nudge.t;
        nudge.style.opacity = String(clamp(t / 0.18) * (1 - clamp((t - 3.2) / 0.3)));
        nudge.style.transform = `translateX(-50%) translateY(${rm ? 0 : (1 - easeOut(t / 0.3)) * 8}px)`;
        if (t > 3.6) st.nudge = null;
      } else nudge.style.opacity = "0";
      paintPointer(now);
    }
    function paintPointer(now) {
      const path = st.ptr;
      if (!path.length || now < path[0].t || now > path[path.length - 1].t + 0.4) { pointer.style.opacity = "0"; ring.style.opacity = "0"; return; }
      let i = path.findIndex((k) => k.t > now);
      if (i === -1) i = path.length - 1;
      const a = path[Math.max(0, i - 1)], b = path[i];
      const u = b.t === a.t ? 1 : easeOut((now - a.t) / (b.t - a.t));
      pointer.style.opacity = String(clamp((now - path[0].t) / 0.2) * (1 - clamp((now - path[path.length - 1].t) / 0.4)));
      pointer.style.transform = `translate(${lerp(a.x, b.x, u)}px, ${lerp(a.y, b.y, u)}px)`;
      const c = st.clickAt.find((k) => now >= k.t && now - k.t < 0.5);
      if (c) {
        const t = (now - c.t) / 0.5;
        ring.style.opacity = String(1 - t);
        ring.style.transform = `translate(${c.x}px, ${c.y}px) scale(${0.4 + t})`;
      } else ring.style.opacity = "0";
    }
    function busy(now) {
      if (now - st.tToggle < 1.4 || now - st.hAt < 1.2) return true;
      if (st.nudge || (st.out && st.out.kind !== "remind")) return true;
      if (st.ptr.length && now < st.ptr[st.ptr.length - 1].t + 0.5) return true;
      for (const v of st.down.values()) if (v > now - 0.05) return true;
      return false;
    }

    let visible = false, rafOn = false, slow = 0;
    const tick = () => {
      rafOn = false;
      if (!visible || document.hidden) return;
      const now = clock();
      paint(now);
      if (busy(now)) { rafOn = true; requestAnimationFrame(tick); }
      else if (st.out && st.out.kind === "remind") { clearTimeout(slow); slow = setTimeout(wake, 250); }
    };
    function wake() { if (!rafOn && visible && !document.hidden) { rafOn = true; requestAnimationFrame(tick); } }

    const A = { timer: 0, events: [], i: 0, elapsed: 0, since: 0, running: false, started: false, idle: 0 };
    let touched = false;
    function autoScript() {
      const ev = [];
      const at = (t, fn) => ev.push({ t, fn });
      const type = (t0, text, cps = 11) => {
        let t = t0;
        [...text].forEach((ch, i) => { at(t, (n) => typeChar(ch, n)); t += 1 / cps + ((i * 37) % 5) * 0.012; });
        return t;
      };
      const slash = (t) => at(t, (n) => { press(["/"], n, 0.2); openFresh(n); });
      at(0.3, (n) => {
        measure();
        const k = { x: space.x - 6, y: space.y - 4 };
        st.ptr = [{ t: n, x: space.x + 160, y: space.y + 150 }, { t: n + 0.7, x: k.x, y: k.y }, { t: n + 1.3, x: k.x + 6, y: k.y + 4 }, { t: n + 2.1, x: space.x + 260, y: space.y + 170 }];
        st.clickAt = [{ t: n + 0.75, x: k.x + 4, y: k.y + 6 }];
        wake();
      });
      at(1.05, (n) => { press(HOT, n, 0.18); openFresh(n); });
      let t = type(1.9, "2+2*3", 9);
      at(t + 0.7, (n) => activate(n));
      t += 2.0;
      slash(t);
      t = type(t + 0.4, "remind 10m tea", 13);
      at(t + 0.6, (n) => activate(n));
      t += 2.6;
      slash(t);
      t = type(t + 0.4, ":", 10);
      at(t + 0.6, (n) => moveSel(1, n));
      at(t + 1.0, (n) => moveSel(1, n));
      at(t + 1.8, (n) => escape(n));
      t += 2.6;
      slash(t);
      t = type(t + 0.4, ":fire", 11);
      at(t + 0.8, (n) => activate(n));
      t += 2.6;
      slash(t);
      t = type(t + 0.4, "file: invoice", 13);
      at(t + 0.9, (n) => escape(n));
      at(t + 1.5, (n) => escape(n));
      t += 2.3;
      slash(t);
      t = type(t + 0.4, "saf", 10);
      at(t + 0.7, (n) => activate(n, true));
      at(t + 3.2, () => {});
      return ev.sort((a, b) => a.t - b.t);
    }
    function autoPump() {
      if (!A.running) return;
      if (A.i >= A.events.length) { A.events = autoScript(); A.i = 0; A.elapsed = 0; }
      const e = A.events[A.i];
      A.since = performance.now();
      A.timer = setTimeout(() => {
        A.elapsed = e.t;
        A.i++;
        if (!touched) e.fn(clock());
        autoPump();
      }, Math.max(0, (e.t - A.elapsed) * 1000));
    }
    function autoResume() {
      if (touched || reduced() || A.running || !visible || document.hidden) return;
      if (!A.started) {
        clearTimeout(A.idle);
        A.idle = setTimeout(() => {
          if (touched || reduced() || !visible || document.hidden || A.running) return;
          A.started = true;
          A.running = true;
          A.events = autoScript();
          A.i = 0; A.elapsed = 0;
          autoPump();
        }, 2500);
        return;
      }
      A.running = true;
      autoPump();
    }
    function autoPause() {
      clearTimeout(A.idle);
      if (!A.running) return;
      clearTimeout(A.timer);
      if (A.i < A.events.length) A.elapsed = Math.min(A.events[A.i].t, A.elapsed + (performance.now() - A.since) / 1000);
      A.running = false;
    }
    function interact(e) {
      if (touched) return;
      touched = true;
      sec.classList.add("is-mine");
      autoPause();
      if (!A.started) return;
      const n = clock();
      st.ptr = []; st.clickAt = []; st.nudge = null; st.out = null;
      st.down.forEach((v, k) => st.down.set(k, n));
      const hit = e && e.target instanceof Element ? e.target : null;
      if (st.open && hit && hit.closest(".pp-results li") && panel.contains(hit)) { wake(); return; }
      const keep = hit && (panel.contains(hit) || kb.contains(hit) || hit.closest(".js-pk-go, .chip-q"));
      if (st.open && !keep) setOpen(false, n);
      st.sel = 0;
      setQuery("");
      render(n);
    }

    function focusInput() {
      input.tabIndex = 0;
      input.focus({ preventScroll: true });
      if (touch) keepInView();
    }
    function keepInView() {
      const fit = () => {
        if (!st.open) return;
        const vv = window.visualViewport;
        const bar = $(".js-bar");
        const inset = (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0) + 10;
        const top = panel.getBoundingClientRect().top - (vv ? vv.offsetTop : 0);
        const room = vv ? vv.height : innerHeight;
        if (top < inset || top > inset + room * 0.15) scrollBy({ top: top - inset, behavior: reduced() ? "auto" : "smooth" });
      };
      setTimeout(fit, 320);
    }
    if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (touch && st.open && document.activeElement === input) keepInView(); });

    function userOpen(seed) {
      interact();
      const n = clock();
      if (st.open && !seed) { focusInput(); return; }
      press(HOT, n, 0.18);
      openFresh(n, seed);
      focusInput();
    }
    kbwrap.addEventListener("click", () => userOpen());
    go.addEventListener("click", () => userOpen());
    panel.addEventListener("click", (e) => { if (st.open && !e.target.closest("li, button")) focusInput(); });
    kbwrap.addEventListener("blur", () => kbwrap.classList.remove("quiet"));
    kbwrap.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      userOpen();
    });
    addEventListener("pointerdown", interact, true);
    addEventListener("touchstart", interact, { capture: true, passive: true });
    sec.addEventListener("click", (e) => {
      interact();
      if (st.open && stage.contains(e.target) && !panel.contains(e.target) && !kb.contains(e.target)) setOpen(false, clock());
    });
    chip.addEventListener("click", () => { interact(); setQuery(""); st.sel = 0; render(clock()); input.focus({ preventScroll: true }); });
    let typer = 0;
    chips.forEach((b) => b.addEventListener("click", () => {
      interact();
      clearTimeout(typer);
      const n = clock();
      if (!st.open) { press(HOT, n, 0.18); openFresh(n); }
      else { setQuery(""); st.sel = 0; render(n); }
      focusInput();
      const text = b.dataset.q;
      if (reduced()) {
        setQuery(text); st.sel = 0; render(clock());
        if (b.dataset.k) activate(clock(), true);
        return;
      }
      let i = 0;
      const step = () => {
        if (!st.open) return;
        if (i < text.length) { typeChar(text[i++], clock()); typer = setTimeout(step, 55 + (i % 3) * 25); }
        else if (b.dataset.k) typer = setTimeout(() => { if (st.open) activate(clock(), true); }, 500);
      };
      typer = setTimeout(step, 260);
    }));

    const othersOpen = () => {
      const pal = $(".js-palette");
      const sheet = $(".js-bar-sheet");
      return (pal && !pal.hidden) || (sheet && !sheet.hidden);
    };
    const MODS = ["commandL", "commandR", "shiftL", "shiftR", "optionL", "optionR", "controlL"];
    const NUDGE = 'That <span class="combo"><kbd>⌘</kbd><kbd>Space</kbd></span> went to your Mac. Here, press <kbd>/</kbd>';
    let metaAt = -9;
    addEventListener("keydown", (e) => {
      if (!visible || othersOpen() || e.isComposing || e.keyCode === 229) return;
      const inOurs = e.target === input;
      const id = toId(e.code);
      if (id === "commandL" || id === "commandR") metaAt = clock();
      if (e.ctrlKey || e.altKey || (e.metaKey && !(inOurs && e.key === "Enter"))) {
        if (id && (inOurs || !typing(document.activeElement))) { st.down.set(id, clock() + 1); wake(); }
        return;
      }
      if (!inOurs && (typing(e.target) || (document.activeElement !== input && typing(document.activeElement)) || (e.target.closest && e.target.closest("button, a, [role=radio], [role=button], summary") && !kbwrap.contains(e.target) && (e.key === "Enter" || e.key === " ")))) return;
      clearTimeout(typer);
      interact();
      const n = clock();
      if (id) { st.down.set(id, MODS.includes(id) ? n + 1 : 1e9); wake(); }
      if (!st.open) {
        if (e.key === "/") { e.preventDefault(); e.stopImmediatePropagation(); userOpen(); return; }
        if (e.key.length === 1 && /\S/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); userOpen(e.key); return; }
        return;
      }
      if (!inOurs) {
        if (e.key === "/" ) { e.preventDefault(); e.stopImmediatePropagation(); focusInput(); return; }
        if (e.key.length === 1) { e.preventDefault(); e.stopImmediatePropagation(); focusInput(); typeChar(e.key, n); return; }
      }
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); escape(n); }
      else if (e.key === "Enter") { if (inOurs || !e.target.closest("button, a")) { e.preventDefault(); e.stopImmediatePropagation(); activate(n, e.metaKey, true); } }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); moveSel(e.key === "ArrowDown" ? 1 : -1, n); }
      else if (e.key === "Backspace" && inOurs && !input.value && st.scope) { e.preventDefault(); setQuery(""); st.sel = 0; render(n); }
    }, true);
    addEventListener("keyup", (e) => {
      const id = toId(e.code);
      const n = clock();
      if (id) st.down.set(id, n + 0.05);
      if (id === "commandL" || id === "commandR") st.down.forEach((v, k) => { if (v > 1e8) st.down.set(k, n); });
      wake();
    });
    addEventListener("blur", () => {
      const n = clock();
      st.down.forEach((v, k) => st.down.set(k, Math.min(v, n)));
      if (visible && n - metaAt < 0.8) showNudge(NUDGE, n);
      wake();
    });
    input.addEventListener("input", (e) => {
      interact();
      const n = clock();
      if (st.scope) showScope(); else setQuery(input.value);
      st.sel = 0;
      render(n);
      if (e.data) press(idsForChar(e.data.slice(-1)), n, 0.16);
      else if (e.inputType && e.inputType.startsWith("delete")) press(["delete"], n, 0.14);
    });
    input.addEventListener("focus", interact);
    document.addEventListener("pp:look", () => { space = null; wake(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); else { autoResume(); wake(); } });
    still.addEventListener("change", () => { if (reduced()) autoPause(); pFace = -1; wake(); });

    const preset = params.get("q");
    if (preset !== null) { touched = true; sec.classList.add("is-mine"); openFresh(0, preset); }
    else if (reduced()) { setQuery("2+2*3"); setOpen(true, -99); }
    else render(0, true);
    watch(sec, () => { visible = true; pFace = -1; wake(); autoResume(); }, () => { visible = false; autoPause(); }, 0.4);
  })();

  // ─── Make it yours ───

  (() => {
    const panel = $(".js-theme-panel");
    const swatches = $(".js-swatches");
    const name = $(".js-swatch-name");
    if (!panel || !swatches) return;
    const ul = $(".js-theme-rows", panel);
    const sample = results("saf", 2);
    sample.forEach((r, n) => {
      const li = rowEl(r);
      li.classList.add("stat");
      if (n === 0) li.classList.add("sel");
      ul.appendChild(li);
    });
    paintFoot(panel, sample, sample[0]);

    function crossfade(change) {
      if (still.matches) {
        panel.style.transition = "opacity 0.15s ease";
      }
      const ghost = panel.cloneNode(true);
      ghost.classList.add("ghost");
      const cs = getComputedStyle(root);
      PAL_VARS.forEach((v) => ghost.style.setProperty(v, cs.getPropertyValue(v)));
      ghost.style.top = panel.offsetTop + "px";
      ghost.style.width = panel.offsetWidth + "px";
      panel.parentNode.appendChild(ghost);
      change();
      panel.classList.add("fresh");
      panel.getBoundingClientRect();
      requestAnimationFrame(() => {
        panel.classList.remove("fresh");
        ghost.style.opacity = "0";
        if (!still.matches) ghost.style.transform = "translateX(-50%) scale(0.985)";
      });
      setTimeout(() => ghost.remove(), 400);
    }

    function describe() {
      name.innerHTML = "";
      const b = document.createElement("b");
      b.textContent = look.theme.label;
      name.append(b, document.createTextNode(` · ${look.mat[0].toUpperCase() + look.mat.slice(1)}${look.theme.id === "eclipse" && look.mat === "ledger" ? " — the default" : ""}`));
    }

    function radioGroup(group, items, pick) {
      items.forEach((b, n) => {
        b.addEventListener("click", () => pick(b));
        b.addEventListener("keydown", (e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const to = items[(n + d + items.length) % items.length];
          to.focus();
          pick(to);
        });
      });
    }
    function check(items, on) {
      items.forEach((b) => {
        b.setAttribute("aria-checked", b === on ? "true" : "false");
        b.tabIndex = b === on ? 0 : -1;
      });
    }

    const sw = THEMES.map((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", t.label);
      b.title = t.label;
      b.style.setProperty("--b", t.base);
      b.style.setProperty("--a", t.accent);
      b.dataset.id = t.id;
      swatches.appendChild(b);
      return b;
    });
    const mats = $$(".mat");
    check(sw, sw[2]);
    check(mats, mats.find((m) => m.dataset.style === look.mat));
    describe();

    radioGroup(swatches, sw, (b) => {
      const t = THEMES.find((x) => x.id === b.dataset.id);
      if (t === look.theme) return;
      check(sw, b);
      crossfade(() => { look.theme = t; applyLook(); });
      describe();
    });
    radioGroup($(".materials"), mats, (b) => {
      if (b.dataset.style === look.mat) return;
      check(mats, b);
      crossfade(() => { look.mat = b.dataset.style; applyLook(); });
      describe();
    });
  })();

  // ─── windows ───

  (() => {
    const desk = $(".js-desk");
    if (!desk) return;
    const W = {};
    $$(".win", desk).forEach((el) => {
      W[el.dataset.win] = {
        el, skin: $(".win-skin", el), content: $(".win-content", el),
        s: { x: new Spring(0), y: new Spring(0), w: new Spring(0), h: new Spring(0) },
        target: null, laid: null
      };
    });
    const MOVES = [["browser", "left"], ["notes", "right"], ["browser", "tl"], ["notes", "tr"], ["browser", "full"]];
    const snaps = $$(".snap");
    let area = null, front = "notes", cycle = 0, inView = false, pausedUntil = 0, step = 0;

    function measure() {
      const w = desk.clientWidth, h = desk.clientHeight;
      area = { x: 6, y: 26, w: w - 12, h: h - 32 };
    }
    function frame(target, win) {
      const g = 4, a = area, hw = (a.w - g) / 2, hh = (a.h - g) / 2;
      switch (target) {
        case "left": return { x: a.x, y: a.y, w: hw, h: a.h };
        case "right": return { x: a.x + hw + g, y: a.y, w: hw, h: a.h };
        case "tl": return { x: a.x, y: a.y, w: hw, h: hh };
        case "tr": return { x: a.x + hw + g, y: a.y, w: hw, h: hh };
        case "full": return { ...a };
        default: {
          const w = a.w * 0.55, h = a.h * 0.66;
          return win === "browser"
            ? { x: a.x + a.w * 0.08, y: a.y + a.h * 0.08, w, h }
            : { x: a.x + a.w - w - a.w * 0.06, y: a.y + a.h * 0.26, w, h };
        }
      }
    }
    function paint(win) {
      const s = win.s, t = win.laid;
      const x = s.x.x, y = s.y.x, w = Math.max(20, s.w.x), h = Math.max(20, s.h.x);
      win.content.style.transform = `translate(${x}px, ${y}px)`;
      win.content.style.clipPath = `inset(0px ${Math.max(0, t.w - w)}px ${Math.max(0, t.h - h)}px 0px round 7px)`;
      win.skin.style.transform = `translate(${x}px, ${y}px) scale(${w / t.w}, ${h / t.h})`;
    }
    function place(name, target, animate) {
      const win = W[name];
      const r = frame(target, name);
      win.target = target;
      win.laid = r;
      win.skin.style.width = r.w + "px";
      win.skin.style.height = r.h + "px";
      win.content.style.width = r.w + "px";
      win.content.style.height = r.h + "px";
      const s = win.s;
      if (!animate || still.matches) {
        s.x.jump(r.x); s.y.jump(r.y); s.w.jump(r.w); s.h.jump(r.h);
        paint(win);
        return;
      }
      s.x.to(r.x); s.y.to(r.y); s.w.to(r.w); s.h.to(r.h);
      run({ springs: [s.x, s.y, s.w, s.h], render: () => paint(win) });
    }
    function setFront(name) {
      front = name;
      Object.entries(W).forEach(([n, w]) => {
        w.el.classList.toggle("front", n === name);
        w.el.style.zIndex = n === name ? 2 : 1;
      });
    }
    function perform(n, animate = true) {
      const [name, target] = MOVES[n];
      setFront(name);
      place(name, target, animate);
      snaps.forEach((b, i) => b.classList.toggle("on", i === n));
    }
    function reset(animate) {
      place("browser", null, animate);
      place("notes", null, animate);
      snaps.forEach((b) => b.classList.remove("on"));
    }
    function tick() {
      clearTimeout(cycle);
      if (!inView || still.matches) return;
      const wait = pausedUntil - Date.now();
      if (wait > 0) { cycle = setTimeout(tick, wait); return; }
      if (document.hidden) { cycle = setTimeout(tick, 1000); return; }
      if (step < MOVES.length) { perform(step++); cycle = setTimeout(tick, 1500); }
      else { reset(true); step = 0; cycle = setTimeout(tick, 1100); }
    }
    function user(n) {
      pausedUntil = Date.now() + 6000;
      step = (n + 1) % MOVES.length;
      perform(n);
      tick();
    }

    measure();
    if (still.matches) { perform(0, false); perform(1, false); }
    else { reset(false); setFront("notes"); }
    snaps.forEach((b, n) => b.addEventListener("click", () => user(n)));
    addEventListener("keydown", (e) => {
      if (!inView || !e.ctrlKey || !e.altKey || typing(e.target)) return;
      const n = { ArrowLeft: 0, ArrowRight: 1, KeyU: 2, KeyI: 3, KeyF: 4 }[e.code];
      if (n !== undefined) user(n);
    });
    addEventListener("resize", () => {
      measure();
      Object.entries(W).forEach(([n, w]) => place(n, w.target, false));
    });
    watch(desk, () => { if (!inView) { inView = true; cycle = setTimeout(tick, 700); } }, () => { inView = false; clearTimeout(cycle); }, 0.4);
  })();

  // ─── stash ───

  (() => {
    const stage = $(".js-stash");
    if (!stage) return;
    const fit = stage.parentNode;
    const file = $(".js-file", stage);
    const cursor = $(".js-cursor", stage);
    const count = $(".js-shelf-n", stage);
    const status = $(".js-stash-status");
    const HOME = { x: 86, y: 154 }, PARK = { x: 426, y: 212 };
    const SHELF = { x: 370, y: 112, w: 264, h: 178 };
    let narrow = null;
    const f = { x: new Spring(HOME.x), y: new Spring(HOME.y), s: new Spring(1), r: new Spring(0) };
    const c = { x: new Spring(170), y: new Spring(250) };
    let scale = 1, parked = false, drag = null, interacted = false, demoed = false, timers = [];

    const paint = () => { file.style.transform = `translate(${f.x.x}px, ${f.y.x}px) rotate(${f.r.x}deg) scale(${f.s.x})`; };
    const paintCursor = () => { cursor.style.transform = `translate(${c.x.x}px, ${c.y.x}px)`; };
    const go = (props) => run({ springs: Object.values(f), render: paint, ...props });
    function fitStage() {
      const n = fit.clientWidth < 600;
      if (n !== narrow) {
        narrow = n;
        stage.classList.toggle("narrow", n);
        const shelfX = n ? 268 : 380;
        PARK.x = shelfX + 46;
        SHELF.x = shelfX - 10;
        if (parked) { f.x.jump(PARK.x); paint(); }
      }
      scale = Math.min(1, fit.clientWidth / (narrow ? 520 : 640));
      fit.style.setProperty("--s", scale);
    }
    function shelfUp(on) { stage.classList.toggle("shelf-up", on); }
    function over(x, y) { return x > SHELF.x && x < SHELF.x + SHELF.w && y > SHELF.y && y < SHELF.y + SHELF.h; }
    function local(e) {
      const r = stage.getBoundingClientRect();
      return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
    }
    function settle(toShelf, vx = 0, vy = 0) {
      parked = toShelf;
      stage.classList.remove("hot");
      file.classList.remove("lifted");
      file.classList.toggle("parked", toShelf);
      stage.classList.toggle("away", toShelf);
      count.textContent = toShelf ? "1" : "0";
      const dest = toShelf ? PARK : HOME;
      if (still.matches) {
        f.x.jump(dest.x); f.y.jump(dest.y); f.s.jump(toShelf ? 0.62 : 1); f.r.jump(0); paint();
      } else {
        const [resp, damp] = toShelf ? [0.42, 0.55] : [0.45, 0.85];
        Object.values(f).forEach((s) => s.tune(resp, damp));
        f.x.to(dest.x, vx); f.y.to(dest.y, vy); f.s.to(toShelf ? 0.62 : 1); f.r.to(0);
        go({});
      }
      if (!toShelf) setTimeout(() => { if (!parked && !drag) shelfUp(false); }, 260);
      file.setAttribute("aria-label", toShelf ? "Moodboard.jpg, parked on the shelf. Drag it out, or press to put it back." : "Moodboard.jpg. Drag it onto the shelf, or press to park it there.");
    }
    function say(t) { status.textContent = t; }
    function cancelDemo() { timers.forEach(clearTimeout); timers = []; cursor.classList.remove("on"); }

    file.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      interacted = true;
      cancelDemo();
      const p = local(e);
      drag = { dx: p.x - f.x.x, dy: p.y - f.y.x, moved: false, start: p, hist: [{ ...p, t: e.timeStamp }] };
      file.setPointerCapture(e.pointerId);
      file.classList.add("dragging");
    });
    file.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const p = local(e);
      if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        file.classList.add("lifted");
        shelfUp(true);
        Object.values(f).forEach((s) => s.tune(0.3, 0.75));
        f.s.to(1.08);
      }
      drag.hist.push({ ...p, t: e.timeStamp });
      if (drag.hist.length > 5) drag.hist.shift();
      const h = drag.hist, a = h[0], b = h[h.length - 1], dt = Math.max(1, b.t - a.t) / 1000;
      f.x.jump(p.x - drag.dx); f.y.jump(p.y - drag.dy);
      f.r.to(Math.max(-12, Math.min(12, ((b.x - a.x) / dt) * 0.012)) - 3);
      stage.classList.toggle("hot", over(f.x.x, f.y.x));
      paint();
      go({});
    });
    const end = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      file.classList.remove("dragging");
      if (!d.moved) return;
      const h = d.hist, a = h[0], b = h[h.length - 1], dt = Math.max(1, b.t - a.t) / 1000;
      const fresh = e.timeStamp - b.t < 80;
      const vx = fresh ? (b.x - a.x) / dt : 0, vy = fresh ? (b.y - a.y) / dt : 0;
      const hit = over(f.x.x, f.y.x);
      settle(hit, vx, vy);
      say(hit ? "Parked. Switch apps, then drag it out where it belongs." : "Back in Downloads. Drag it onto the shelf.");
      file.dataset.dragged = "1";
      setTimeout(() => delete file.dataset.dragged, 0);
    };
    file.addEventListener("pointerup", end);
    file.addEventListener("pointercancel", end);
    file.addEventListener("click", () => {
      if (file.dataset.dragged) return;
      interacted = true;
      cancelDemo();
      if (parked) { settle(false); say("Back in Downloads."); return; }
      shelfUp(true);
      Object.values(f).forEach((s) => s.tune(0.45, 0.85));
      f.s.to(1.08);
      go({});
      timers.push(setTimeout(() => { settle(true); say("Parked. Switch apps, then drag it out where it belongs."); }, still.matches ? 0 : 220));
    });

    function demo() {
      if (demoed || interacted || still.matches) return;
      demoed = true;
      const at = (ms, fn) => timers.push(setTimeout(fn, ms));
      const move = (x, y, resp = 0.5) => { c.x.tune(resp, 0.9).to(x); c.y.tune(resp, 0.9).to(y); run({ springs: [c.x, c.y], render: paintCursor }); };
      c.x.jump(190); c.y.jump(250); paintCursor();
      cursor.classList.add("on");
      say("Watch: grab, drag, drop.");
      move(HOME.x + 14, HOME.y + 8);
      at(650, () => {
        file.classList.add("lifted");
        Object.values(f).forEach((s) => s.tune(0.3, 0.75));
        f.s.to(1.08); go({});
        shelfUp(true);
      });
      at(1000, () => {
        Object.values(f).forEach((s) => s.tune(0.6, 0.85));
        const mid = (HOME.x + PARK.x) / 2 + 40;
        f.x.to(mid); f.y.to(74); f.r.to(-7); go({});
        move(mid + 14, 82, 0.6);
      });
      at(1550, () => {
        Object.values(f).forEach((s) => s.tune(0.45, 0.8));
        f.x.to(PARK.x + 4); f.y.to(150); f.r.to(4); go({});
        move(PARK.x + 18, 158, 0.45);
        stage.classList.add("hot");
      });
      at(2450, () => {
        settle(true);
        move(PARK.x + 54, 196, 0.5);
      });
      at(3300, () => {
        cursor.classList.remove("on");
        say("Your turn. Drag it back out, then onto the shelf again.");
      });
    }

    fitStage();
    paint();
    addEventListener("resize", fitStage);
    watch(stage, () => { timers.push(setTimeout(demo, 1100)); }, () => { if (!interacted && !demoed) cancelDemo(); }, 0.55);
  })();

  // ─── permission ───

  (() => {
    const sw = $(".js-perm");
    if (!sw) return;
    const row = sw.closest(".ax-row");
    const pill = $(".js-perm-status");
    const title = $(".js-perm-title");
    const burst = $(".js-burst");
    sw.addEventListener("click", () => {
      const on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(on));
      row.classList.toggle("granted", on);
      pill.classList.toggle("ok", on);
      $("span", pill).textContent = on ? "Accessibility granted" : "Not granted yet";
      pill.querySelector("svg").innerHTML = on
        ? '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="m7.8 12.3 2.9 2.9 5.6-5.9" stroke="#0b1a10"/>'
        : '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3 3.4"/>';
      title.textContent = on ? "You're in" : "One permission";
      if (on && !still.matches && burst.animate) sparkle();
    });
    function sparkle() {
      const accent = getComputedStyle(root).getPropertyValue("--pal-accent").trim() || "#9D4EDD";
      for (let i = 0; i < 26; i++) {
        const dot = document.createElement("span");
        const size = i % 3 === 0 ? 5 : 3;
        const angle = (i * 2.399963) % (Math.PI * 2);
        const reach = 70 * (0.45 + 0.55 * (((i * 37) % 11) / 10));
        const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach;
        dot.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;background:${i % 4 === 0 ? "#fff" : i % 2 ? "#2ECC71" : accent}`;
        burst.appendChild(dot);
        dot.animate([
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${x * 0.8}px, ${y * 0.8 + 4}px) scale(0.8)`, opacity: 0.9, offset: 0.55 },
          { transform: `translate(${x}px, ${y + 22}px) scale(0.4)`, opacity: 0 }
        ], { duration: 1200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }).onfinish = () => dot.remove();
      }
    }
  })();

  // ─── showcase helpers ───

  const glyph = (paths, solid) => solid
    ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${paths}</svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ARROW = glyph('<path d="M5 12h12M13 7l5 5-5 5"/>');
  function timeline() {
    const ids = [];
    return {
      at(ms, fn) { ids.push(setTimeout(fn, ms)); },
      stop() { ids.forEach(clearTimeout); ids.length = 0; }
    };
  }
  function centerIn(el, box) {
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2 };
  }
  function pop(el) {
    if (still.matches || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }

  // ─── Toggles ───

  (() => {
    const stage = $(".js-tgl");
    if (!stage) return;
    const item = $(".js-tgl-item", stage);
    const pop = $(".tgl-pop", stage);
    const list = $(".js-tgl-list", stage);
    const query = $(".js-tgl-q", stage);
    const none = $(".js-tgl-none", stage);
    const status = $(".js-tgl-status");
    const ICONS = {
      leaf: glyph('<path d="M6 16c0-6 4-10 12-11-.5 8-4.5 12-10.5 12"/><path d="M6 20c1.5-4 4-7 8-9"/>'),
      dashed: glyph('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke-dasharray="3.2 2.6"/>'),
      dark: glyph('<path d="M18.5 15.2A7.5 7.5 0 0 1 8.8 5.5a7.5 7.5 0 1 0 9.7 9.7z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6L17 7.5l-.6-1.4L15 5.5l1.4-.6zM20.5 9l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z" stroke="none"/>', true),
      cup: glyph(G.cup),
      pods: glyph('<path d="M8 4.5a3 3 0 0 0-3 3c0 1.7 1.3 3 3 3V19a1.5 1.5 0 0 0 3 0V7.5a3 3 0 0 0-3-3zM16 4.5a3 3 0 0 1 3 3c0 1.7-1.3 3-3 3V19a1.5 1.5 0 0 1-3 0V7.5a3 3 0 0 1 3-3z"/>', true),
      moon: glyph('<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>', true),
      trash: glyph(G.trash),
      chev: glyph('<path d="m9 6 6 6-6 6"/>')
    };
    const ROWS = [
      { id: "reap", t: "Reap Resources", s: "Check CPU, memory and GPU", i: "leaf", c: "#2ECC71", href: "#reaper" },
      { id: "desk", t: "Hide Desktop Icons", s: "Clean look while presenting or recording", i: "dashed", c: "#30D158", say: ["Desktop icons hidden", "Desktop icons are back"] },
      { id: "dark", t: "Dark Mode", s: "Switch system appearance", i: "dark", c: "#5E5CE6", say: ["Dark Mode on", "Back to Light"] },
      { id: "cafe", t: "Caffeinate", s: "", on: "Active indefinitely", i: "cup", c: "#FF9F0A", live: true, say: ["Your Mac stays awake until you flip it back", "Sleep settings restored"] },
      { id: "pods", t: "AirPods", s: "Tap to connect", on: "Connected", i: "pods", c: "#0A84FF", say: ["AirPods connected", "AirPods disconnected"] },
      { id: "night", t: "Night Shift", s: "Warmer display tones", i: "moon", c: "#FF9F0A", say: ["Night Shift on", "Night Shift off"] },
      { id: "focus", t: "Focus", s: "Toggle Do Not Disturb", i: "moon", c: "#BF5AF2", say: ["Do Not Disturb on", "Do Not Disturb off"] },
      { id: "trash", t: "Empty Trash", s: "Permanently remove items in Trash", i: "trash", c: "#FF453A", once: true }
    ];
    const on = {}, rows = new Map();
    const demo = timeline();
    let touched = false, played = false, podsTimer = 0;

    ROWS.forEach((r) => {
      const li = document.createElement("li");
      const el = document.createElement(r.href ? "a" : "button");
      el.className = "tgl-row";
      el.style.setProperty("--t", r.c);
      if (r.href) el.href = r.href;
      else { el.type = "button"; el.setAttribute("role", "switch"); }
      el.innerHTML = `<span class="tgl-ico">${ICONS[r.i]}</span><span class="tgl-tx"><b></b><small></small></span>` +
        (r.href ? `<span class="tgl-chev">${ICONS.chev}</span>` : '<span class="tgl-sw" aria-hidden="true"><i></i></span>');
      $("b", el).textContent = r.t;
      el.addEventListener("click", () => { touch(); if (!r.href) flip(r.id); });
      li.appendChild(el);
      list.appendChild(li);
      rows.set(r.id, { r, li, el });
      paint(r.id);
    });

    function paint(id) {
      const { r, el } = rows.get(id);
      const state = on[id];
      if (!r.href) el.setAttribute("aria-checked", String(!!state));
      el.classList.toggle("on", !!state);
      el.classList.toggle("live", !!state && !!r.live);
      const sub = state === "wait" ? "Connecting…" : state && r.on ? r.on : id === "trash" && stage.classList.contains("is-emptied") ? "Trash is empty" : r.s;
      const small = $("small", el);
      small.textContent = sub;
      small.hidden = !sub;
    }
    function say(text) { status.textContent = text; }
    function set(id, value) {
      on[id] = value;
      stage.classList.toggle("is-" + id, !!value);
      paint(id);
    }
    function flip(id) {
      const { r } = rows.get(id);
      if (r.once) {
        set(id, true);
        setTimeout(() => {
          set(id, false);
          stage.classList.add("is-emptied");
          paint(id);
          say("Trash emptied");
        }, still.matches ? 0 : 280);
        return;
      }
      const next = !on[id];
      clearTimeout(podsTimer);
      if (id === "pods" && next && !still.matches) {
        set(id, "wait");
        podsTimer = setTimeout(() => { set(id, true); say(r.say[0]); }, 700);
        return;
      }
      set(id, next);
      say(r.say[next ? 0 : 1]);
    }
    function placeNub() {
      const bar = item.parentNode;
      pop.style.setProperty("--nub", (bar.offsetLeft + item.offsetLeft + item.offsetWidth / 2 - pop.offsetLeft).toFixed(1) + "px");
    }
    function open(value, focus) {
      stage.classList.toggle("open", value);
      item.setAttribute("aria-expanded", String(value));
      pop.inert = !value;
      if (value) placeNub();
      if (value && focus) query.focus({ preventScroll: true });
    }
    function touch() { touched = true; demo.stop(); }

    item.addEventListener("click", () => {
      touch();
      const value = !stage.classList.contains("open");
      open(value, false);
      say(value ? "Flip anything. The desktop follows." : "Click the menu bar icon to open Toggles.");
    });
    stage.addEventListener("click", (e) => {
      touch();
      if (stage.classList.contains("open") && !pop.contains(e.target) && !item.contains(e.target)) open(false);
    });
    pop.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      open(false);
      item.focus();
    });
    query.addEventListener("input", () => {
      touch();
      const q = query.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach(({ r, li }) => {
        const hit = !q || (r.t + " " + r.s + " " + (r.on || "")).toLowerCase().includes(q);
        li.hidden = !hit;
        if (hit) shown++;
      });
      none.hidden = shown > 0;
      none.textContent = `No toggles match “${query.value.trim()}”`;
      list.hidden = !shown;
    });
    addEventListener("resize", () => { if (stage.classList.contains("open")) placeNub(); });

    open(false);
    if (still.matches) { open(true); set("dark", true); set("cafe", true); say("Dark Mode and Caffeinate are on. Flip anything."); }

    function tap(id, fn) {
      const { el } = rows.get(id);
      el.classList.add("tap");
      setTimeout(() => el.classList.remove("tap"), 160);
      fn();
    }
    watch(stage, () => {
      if (played || touched || still.matches) return;
      played = true;
      demo.at(500, () => { open(true); say("Toggles opens from the menu bar."); });
      demo.at(1400, () => tap("dark", () => flip("dark")));
      demo.at(2400, () => tap("desk", () => flip("desk")));
      demo.at(3400, () => tap("cafe", () => flip("cafe")));
      demo.at(4600, () => say("Your turn. Flip anything; the desktop follows."));
    }, () => { if (!touched) demo.stop(); }, 0.5);
  })();

  // ─── Reminders ───

  (() => {
    const stage = $(".js-rem");
    if (!stage) return;
    const list = $(".js-rem-list", stage);
    const form = $(".js-rem-form", stage);
    const input = $(".js-rem-q", stage);
    const card = $(".js-rem-card", stage);
    const cardTitle = $(".js-rem-card-t", stage);
    const tab = $(".js-rem-tab", stage);
    const tabTime = $(".js-rem-tab-t", stage);
    const dim = $(".js-rem-dim", stage);
    const dimCount = $(".js-rem-dim-n", stage);
    const breakBtn = $(".js-rem-break", stage);
    const status = $(".js-rem-status");
    const BELL = glyph('<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21a2 2 0 0 0 4 0"/>');
    const CLOSE = glyph('<path d="M6 6l12 12M18 6 6 18"/>');
    const UNIT = { s: 1000, m: 60000, h: 3600000 };
    const demo = timeline();
    const items = [];
    let nextId = 1, shown = null, touched = false, played = false, ticker = 0, breakTimer = 0, breakEnd = 0;

    const say = (t) => { status.textContent = t; };
    const clock = (ms) => {
      const s = Math.max(0, Math.ceil(ms / 1000));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(r).padStart(2, "0");
      return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
    };
    const every = (ms) => (ms % 3600000 === 0 ? ms / 3600000 + "h" : ms % 60000 === 0 ? ms / 60000 + "m" : ms / 1000 + "s");

    function parse(text) {
      const t = text.trim().replace(/\s+/g, " ");
      let name, n, u, m;
      if ((m = t.match(/^(.+?) every (\d+) ?([smh])$/i))) [, name, n, u] = m;
      else if ((m = t.match(/^every (\d+) ?([smh]) (.+)$/i))) [, n, u, name] = m;
      if (name) {
        const ms = +n * UNIT[u.toLowerCase()];
        return ms ? { name, ms, repeat: ms } : null;
      }
      if ((m = t.match(/^remind (\d+) ?([smh]) (.+)$/i))) return { name: m[3], ms: +m[1] * UNIT[m[2].toLowerCase()] };
      if ((m = t.match(/^(.+?) at (\d{1,2}):(\d{2})$/i))) {
        if (+m[2] > 23 || +m[3] > 59) return null;
        const at = new Date();
        at.setHours(+m[2], +m[3], 0, 0);
        if (at <= Date.now()) at.setDate(at.getDate() + 1);
        return { name: m[1], ms: at - Date.now(), clock: m[2].padStart(2, "0") + ":" + m[3] };
      }
      return null;
    }

    function add(spec) {
      const it = { id: nextId++, name: spec.name[0].toUpperCase() + spec.name.slice(1), repeat: spec.repeat || 0, clock: spec.clock, due: Date.now() + spec.ms, state: "wait" };
      items.push(it);
      const li = document.createElement("li");
      li.className = "rem-row";
      li.innerHTML = `<span class="rem-ico">${BELL}</span><span class="rem-tx"><b></b><small></small></span><span class="rem-count"></span><button type="button" class="rem-x" aria-label="Delete reminder">${CLOSE}</button>`;
      $("b", li).textContent = it.name;
      $(".rem-x", li).addEventListener("click", () => { touch(); remove(it); say("Deleted."); });
      it.li = li;
      list.appendChild(li);
      paint(it);
      return it;
    }
    function remove(it) {
      const i = items.indexOf(it);
      if (i >= 0) items.splice(i, 1);
      it.li.remove();
      if (shown === it) hideCard();
      if (it.state === "snoozed") tab.hidden = true;
    }
    function paint(it, now = Date.now()) {
      const note = it.state === "snoozed" ? "Snoozed" : it.repeat ? "Every " + every(it.repeat) : it.clock ? "At " + it.clock : "Once";
      $("small", it.li).textContent = it.state === "due" ? "Due now" : note;
      $(".rem-count", it.li).textContent = it.state === "due" ? "0:00" : clock(it.due - now);
      it.li.classList.toggle("due", it.state === "due");
    }
    function showCard(it) {
      shown = it;
      cardTitle.textContent = it.name;
      card.hidden = false;
      card.style.animation = "none";
      void card.offsetWidth;
      card.style.animation = "";
      say("It's due. Snooze it, or mark it done.");
    }
    function hideCard() { shown = null; card.hidden = true; }
    function fire(it) {
      it.state = "due";
      tab.hidden = true;
      paint(it);
      showCard(it);
    }
    function snooze(it) {
      it.state = "snoozed";
      it.due = Date.now() + 300000;
      hideCard();
      tab.hidden = false;
      tab.dataset.id = it.id;
      tabTime.textContent = clock(300000);
      paint(it);
      say("Snoozed. It waits as a tab on the screen edge.");
    }
    function tick() {
      const now = Date.now();
      items.slice().forEach((it) => {
        if (it.state === "due") return;
        if (now >= it.due) fire(it);
        else paint(it, now);
      });
      const snoozed = items.find((it) => it.state === "snoozed");
      if (snoozed && !tab.hidden) tabTime.textContent = clock(snoozed.due - now);
    }
    function touch() { touched = true; demo.stop(); }

    function endBreak() {
      clearInterval(breakTimer);
      dim.hidden = true;
      breakBtn.setAttribute("aria-checked", "false");
    }
    function startBreak() {
      clearInterval(breakTimer);
      breakBtn.setAttribute("aria-checked", "true");
      breakEnd = Date.now() + 8000;
      dim.hidden = false;
      dimCount.textContent = "8";
      say("Every display dims. It ends by itself, or press Esc.");
      breakTimer = setInterval(() => {
        const left = Math.ceil((breakEnd - Date.now()) / 1000);
        if (left <= 0) { endBreak(); say("The break ended by itself."); }
        else dimCount.textContent = String(left);
      }, 250);
    }
    function submit() {
      const spec = parse(input.value);
      if (!spec || !spec.name || !spec.ms) { say("Try “stretch every 30m”, “remind 45m stretch” or “call mum at 17:30”."); return; }
      const it = add(spec);
      input.value = "";
      say(`“${it.name}” is counting down.`);
    }

    breakBtn.addEventListener("click", () => { touch(); if (breakBtn.getAttribute("aria-checked") === "true") endBreak(); else startBreak(); });
    dim.addEventListener("click", () => { endBreak(); say("Break skipped."); });
    stage.addEventListener("keydown", (e) => { if (e.key === "Escape" && !dim.hidden) { endBreak(); say("Break skipped."); } });
    $(".js-rem-snooze", stage).addEventListener("click", () => { touch(); if (shown) snooze(shown); });
    $(".js-rem-done", stage).addEventListener("click", () => {
      touch();
      if (!shown) return;
      const it = shown;
      hideCard();
      if (it.repeat) { it.state = "wait"; it.due = Date.now() + it.repeat; paint(it); say("Done. It counts down again."); }
      else { remove(it); say("Done."); }
    });
    tab.addEventListener("click", () => {
      touch();
      const it = items.find((x) => String(x.id) === tab.dataset.id);
      if (it) fire(it);
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); touch(); submit(); });
    input.addEventListener("input", touch);

    let seeded = false;
    const seed = () => {
      if (seeded) return;
      seeded = true;
      add({ name: "Stretch", ms: 7000 });
      if (still.matches) add({ name: "Push-ups", ms: 3600000, repeat: 3600000 });
    };

    function type(text, done) {
      let i = 0;
      const step = () => {
        input.value = text.slice(0, ++i);
        if (i < text.length) demo.at(55, step); else demo.at(380, done);
      };
      step();
    }
    watch(stage, () => {
      seed();
      if (!ticker) ticker = setInterval(tick, 500);
      tick();
      if (played || touched || still.matches) return;
      played = true;
      demo.at(500, () => {
        say("Type it the way you'd say it.");
        type("push-ups every 1h", () => { submit(); });
      });
      const await_ = () => {
        if (touched) return;
        if (shown) {
          demo.at(1600, () => { if (shown) snooze(shown); });
          demo.at(4200, () => startBreak());
        } else demo.at(300, await_);
      };
      demo.at(3200, await_);
    }, () => {
      clearInterval(ticker);
      ticker = 0;
      if (!touched) demo.stop();
    }, 0.4);
  })();

  // ─── Browser Picker ───

  (() => {
    const bpk = $(".js-bpk");
    if (!bpk) return;
    const rulesEl = $(".js-bpk-rules", bpk);
    const browsersEl = $(".js-bpk-browsers", bpk);
    const picker = $(".js-bpk-picker", bpk);
    const tilesEl = $(".js-bpk-tiles", bpk);
    const fly = $(".js-bpk-fly", bpk);
    const status = $(".js-bpk-status");
    const reset = $(".js-bpk-reset", bpk);
    const rememberHost = $(".js-bpk-rh", bpk), rememberApp = $(".js-bpk-rs", bpk);
    const BROWSERS = [
      { n: "Safari", i: "safari" },
      { n: "Chrome", i: "chrome" },
      { n: "Arc", i: "arc" },
      { n: "Dia", i: "dia" }
    ];
    const bico = (b) => `<span class="bpk-bico bpk-real"><img src="img/browsers/${b.i}.webp" alt="" width="64" height="64" decoding="async" /></span>`;
    const byName = (n) => BROWSERS.find((b) => b.n === n);
    const demo = timeline();
    let pending = null, touched = false, played = false, inView = false;

    const browserEls = new Map();
    BROWSERS.forEach((b) => {
      const li = document.createElement("li");
      li.className = "bpk-b";
      li.innerHTML = `${bico(b)}<b>${b.n}</b><small></small>`;
      browsersEl.appendChild(li);
      browserEls.set(b.n, li);
    });
    const tiles = BROWSERS.map((b, n) => {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "bpk-tile";
      t.setAttribute("aria-label", `Open in ${b.n}, key ${n + 1}`);
      t.innerHTML = bico(b) + `<span>${b.n}</span>`;
      $(".bpk-bico", t).insertAdjacentHTML("beforeend", `<span class="bpk-num">${n + 1}</span>`);
      t.addEventListener("click", () => { touch(); choose(n); });
      tilesEl.appendChild(t);
      return t;
    });
    function dress(rule) {
      const b = byName(rule.dataset.to);
      let to = $(".bpk-to", rule);
      if (!to) { to = document.createElement("span"); to.className = "bpk-to"; rule.appendChild(to); }
      to.innerHTML = ARROW + bico(b) + b.n;
    }
    $$(".bpk-rule[data-to]", rulesEl).forEach(dress);

    const wins = $$(".bpk-win", bpk);
    function front(app) {
      wins.forEach((w) => {
        const f = w.dataset.app === app;
        w.classList.toggle("front", f);
        w.classList.toggle("back", !f);
        $(".bpk-body", w).inert = !f;
      });
    }
    front("Slack");
    wins.forEach((w) => $(".bpk-tab", w).addEventListener("click", () => { touch(); front(w.dataset.app); $(".bpk-link", w).focus({ preventScroll: true }); }));

    function say(text) { status.textContent = text; }
    function touch() { touched = true; demo.stop(); }

    const fx = new Spring(0, 0.42, 0.86), fy = new Spring(0, 0.42, 0.86);
    const flight = { springs: [fx, fy], render() { fly.style.transform = `translate(${fx.x.toFixed(1)}px, ${fy.x.toFixed(1)}px) translate(-50%, -50%)`; } };
    function send(from, via, browser, label, done) {
      const to = browserEls.get(browser);
      const land = () => {
        fly.classList.remove("on");
        if (via) setTimeout(() => via.classList.remove("hit"), 700);
        $$(".bpk-b", browsersEl).forEach((li) => li.classList.toggle("got", li === to));
        $("small", to).textContent = label;
        pop(to);
        if (done) done();
      };
      if (still.matches) { if (via) via.classList.add("hit"); land(); return; }
      $("b", fly).textContent = label.split("/")[0];
      const a = centerIn(from, bpk);
      fx.jump(a.x); fy.jump(a.y);
      flight.render();
      fly.classList.add("on");
      const hop = (el, wait, next) => {
        const p = centerIn(el, bpk);
        fx.to(p.x); fy.to(p.y);
        run(flight);
        setTimeout(next, wait);
      };
      if (via) hop(via, 430, () => { via.classList.add("hit"); hop(to, 520, land); });
      else hop(to, 560, land);
    }

    function route(link, auto) {
      const url = new URL(link.dataset.url);
      const host = url.hostname, app = link.closest(".bpk-win").dataset.app;
      const label = host + url.pathname;
      link.classList.add("press");
      setTimeout(() => link.classList.remove("press"), 220);
      const rules = $$(".bpk-rule[data-to]", rulesEl);
      const rule = rules.find((r) => r.dataset.host === host) || rules.find((r) => r.dataset.src === app);
      if (rule) {
        const why = rule.dataset.host ? `${host} has a site rule` : `It came from ${app}, which has an app rule`;
        send(link, rule, rule.dataset.to, label, () => say(`${why}, so it opened in ${rule.dataset.to}.`));
        return;
      }
      ask(link, host, app, url.href, label, auto);
    }

    function ask(link, host, app, href, label, auto) {
      pending = { link, host, app, label, auto };
      $(".js-bpk-src", bpk).innerHTML = `<i aria-hidden="true"></i>from ${app}`;
      $(".js-bpk-url", bpk).textContent = href;
      $("b", rememberHost).textContent = host;
      $("b", rememberApp).textContent = app;
      [rememberHost, rememberApp].forEach((c) => c.setAttribute("aria-checked", "false"));
      tiles.forEach((t) => t.classList.remove("hover", "press"));
      picker.hidden = false;
      bpk.classList.add("picking");
      requestAnimationFrame(() => requestAnimationFrame(() => picker.classList.add("open")));
      if (!auto) tiles[0].focus({ preventScroll: true });
      say("No rule matches this link, so Hutch asks where it should go.");
    }
    function dismiss() {
      picker.classList.remove("open");
      bpk.classList.remove("picking");
      setTimeout(() => { if (!picker.classList.contains("open")) picker.hidden = true; }, 200);
    }
    function addRule(kind, value, browser) {
      const attr = kind === "host" ? "data-host" : "data-src";
      let rule = $(`.bpk-rule[${attr}="${value}"]`, rulesEl);
      if (!rule) {
        rule = document.createElement("li");
        rule.className = "bpk-rule";
        rule.setAttribute(attr, value);
        rule.dataset.added = "";
        rule.innerHTML = `<span class="bpk-kind">${kind === "host" ? "Site" : "App"}</span><span class="bpk-match"></span>`;
        $(".bpk-match", rule).textContent = kind === "host" ? value : "from " + value;
        rulesEl.insertBefore(rule, $(".ask", rulesEl));
        if (!still.matches) {
          rule.classList.add("enter");
          requestAnimationFrame(() => requestAnimationFrame(() => rule.classList.remove("enter")));
        }
      }
      rule.dataset.to = browser;
      dress(rule);
      reset.hidden = false;
    }
    function choose(n) {
      if (!pending) return;
      const p = pending, b = BROWSERS[n];
      pending = null;
      const keepHost = rememberHost.getAttribute("aria-checked") === "true";
      const keepApp = rememberApp.getAttribute("aria-checked") === "true";
      tiles[n].classList.add("press");
      dismiss();
      send(tiles[n], null, b.n, p.label, () => {
        if (keepHost) addRule("host", p.host, b.n);
        if (keepApp) addRule("app", p.app, b.n);
        say(keepHost || keepApp ? `Opened in ${b.n}. Next time it goes there without asking.` : `Opened in ${b.n}. Tick Remember and it won't ask again.`);
      });
      if (!p.auto) p.link.focus({ preventScroll: true });
    }

    $$(".bpk-link", bpk).forEach((link) => link.addEventListener("click", () => { touch(); route(link, false); }));
    [rememberHost, rememberApp].forEach((c) => c.addEventListener("click", () => {
      touch();
      c.setAttribute("aria-checked", String(c.getAttribute("aria-checked") !== "true"));
    }));
    $(".js-bpk-x", bpk).addEventListener("click", () => {
      touch();
      const p = pending;
      pending = null;
      dismiss();
      say("Cancelled. The link didn't open anywhere.");
      if (p && !p.auto) p.link.focus({ preventScroll: true });
    });
    bpk.addEventListener("click", touch);
    addEventListener("keydown", (e) => {
      if (!inView || picker.hidden || !pending || typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= BROWSERS.length) { e.preventDefault(); touch(); choose(n - 1); }
      else if (e.key === "Escape") { e.preventDefault(); $(".js-bpk-x", bpk).click(); }
    });
    reset.addEventListener("click", () => {
      $$(".bpk-rule[data-added]", rulesEl).forEach((r) => r.remove());
      reset.hidden = true;
      say("Back to the two starting rules. The Mail link will ask again.");
    });

    const links = $$(".bpk-link", bpk);
    watch(bpk, () => {
      inView = true;
      if (played || touched) return;
      played = true;
      if (still.matches) { route(links[1], true); return; }
      demo.at(600, () => route(links[1], true));
      demo.at(2700, () => route(links[2], true));
      demo.at(4700, () => front("Mail"));
      demo.at(5500, () => route(links[0], true));
      demo.at(8000, () => tiles[2].classList.add("hover"));
      demo.at(8800, () => choose(2));
      demo.at(10400, () => say("Your turn. Click a link, or tick Remember in the picker to make a rule."));
    }, () => { inView = false; if (!touched) demo.stop(); }, 0.45);
  })();

  // ─── Reaper ───

  (() => {
    const rpr = $(".js-rpr");
    if (!rpr) return;
    const listEl = $(".js-rpr-list", rpr);
    const deck = $(".js-rpr-deck", rpr);
    const next = $(".js-rpr-next", rpr);
    const sub = $(".js-rpr-sub", rpr);
    const pill = $(".js-rpr-pill", rpr);
    const prog = $(".js-rpr-prog", rpr);
    const sampled = $(".js-rpr-sampled", rpr);
    const status = $(".js-rpr-status");
    const cursor = $(".js-rpr-cursor", rpr);
    const done = $(".js-rpr-done", rpr);
    const buttons = Object.fromEntries($$(".rpr-btn[data-act]", rpr).map((b) => [b.dataset.act, b]));
    const FLAG = {
      cpu: ["CPU hog", "#FF6B5E"], idle: ["Idle", "#2ECC71"], stale: ["Deleted app", "#FF5C9A"], zombie: ["Zombie", "#FF6B5E"]
    };
    const P = [
      { n: "Docker Desktop", id: "com.docker.docker", g: "box", a: "#5BB4FF", b: "#1D63ED", cpu: 31, peak: 142, mem: 2.4, pid: 4122, used: "2 min ago", flag: "cpu", why: "Using 142% CPU right now.", act: "Quit" },
      { n: "Xcode", g: "hammer", a: "#55C6FF", b: "#1A6EE8", cpu: 9, mem: 3.1 },
      { n: "WindowServer", g: "desktop", a: "#8A8A94", b: "#4A4A52", cpu: 11, mem: 0.9 },
      { n: "Safari", g: "compass", a: "#46B2FF", b: "#1A6FE0", cpu: 6, mem: 1.6 },
      { n: "Preview", id: "com.apple.Preview", g: "preview", a: "#70CDFF", b: "#2D86E6", cpu: 0.1, mem: 1.2, pid: 731, used: "3 days ago", flag: "idle", why: "Untouched for 3 days, still holding 1.2 GB.", act: "Quit" },
      { n: "Figma Agent", id: "~/Library/Application Support/Figma/figma_agent", g: "figma", a: "#2E2E31", b: "#19191B", cpu: 1.4, mem: 0.38, pid: 2290, used: "Unknown", flag: "stale", why: "Still running, but its app is gone from disk.", act: "Stop" },
      { n: "python3", id: "/usr/bin/python3", g: "terminal", a: "#4D4D52", b: "#1E1E21", cpu: 0, mem: 0, pid: 5530, used: "Exited", flag: "zombie", why: "Already exited. Only Terminal can clear it, and quitting Terminal will.", act: "Quit Terminal", frees: 0.31 }
    ];
    const CORES = 10, BASE_MEM = 5.4, TOTAL_MEM = 16;
    const icon = (p) => `<span class="rpr-ico" style="background:linear-gradient(${p.a},${p.b})">${svg(p.g)}</span>`;
    const gb = (v) => (v >= 1 ? v.toFixed(1) + " GB" : Math.round(v * 1024) + " MB");
    const demo = timeline();
    let phase = "idle", queue = [], at = 0, freed = 0, quit = 0, kept = 0, ticker = 0, inView = false, touched = false, played = false, busy = false;

    P.forEach((p) => {
      const li = document.createElement("li");
      li.className = "rpr-row";
      if (p.flag) li.style.setProperty("--t", FLAG[p.flag][1]);
      li.innerHTML = `<span class="rpr-n">${icon(p)}<b></b>${p.flag ? `<span class="rpr-flag">${FLAG[p.flag][0]}</span>` : ""}</span><span class="rpr-cpu"><i><s></s></i><em></em></span><span class="rpr-mem"></span>`;
      $("b", li).textContent = p.n;
      listEl.appendChild(li);
      p.el = li;
    });

    function paintRows() {
      P.forEach((p) => {
        const c = p.gone ? 0 : p.now;
        p.el.querySelector("s").style.setProperty("--v", Math.min(1, c / 150).toFixed(3));
        p.el.querySelector("em").textContent = p.gone ? "Quit" : c.toFixed(c < 10 ? 1 : 0) + "%";
        p.el.querySelector(".rpr-mem").textContent = p.gone ? "—" : gb(p.mem);
        p.el.classList.toggle("hot", !p.gone && c > 80);
      });
      const cpu = P.reduce((s, p) => s + (p.gone ? 0 : p.now), 0) / CORES + 4;
      const mem = BASE_MEM + P.reduce((s, p) => s + (p.gone ? 0 : p.mem), 0);
      gauge("cpu", cpu / 100, Math.round(cpu) + "%", cpu > 18);
      gauge("mem", mem / TOTAL_MEM, mem.toFixed(1) + " GB");
      gauge("gpu", P[0].gone ? 0.09 : 0.18, P[0].gone ? "9%" : "18%");
    }
    function gauge(key, v, text, hot) {
      const g = $(`.rpr-g[data-g="${key}"]`, rpr);
      $("s", g).style.setProperty("--v", Math.min(1, v).toFixed(3));
      $("b", g).textContent = text;
      g.classList.toggle("hot", !!hot);
    }
    function tick() {
      clearTimeout(ticker);
      if (!inView || still.matches) return;
      P.forEach((p) => {
        if (phase === "scan" && p.peak) p.now += (p.peak - p.now) * 0.45;
        else if (p.peak) p.now = p.peak * (0.94 + Math.random() * 0.1);
        else p.now = Math.max(0, p.cpu * (0.7 + Math.random() * 0.6));
      });
      paintRows();
      ticker = setTimeout(tick, 900);
    }

    function card(p, cls) {
      const el = document.createElement("div");
      el.className = "rpr-card " + cls;
      el.style.setProperty("--t", FLAG[p.flag][1]);
      el.innerHTML = `<div class="rpr-id">${icon(p)}<b></b><code></code><span class="rpr-flag">${FLAG[p.flag][0]}</span><p></p></div><dl class="rpr-m"></dl>`;
      $("b", el).textContent = p.n;
      $("code", el).textContent = p.id;
      $("p", el).textContent = p.why;
      const m = [["CPU", p.flag === "zombie" ? "0%" : Math.round(p.peak || p.cpu) + "%"], ["Memory", p.mem ? gb(p.mem) : "None"], ["Last used", p.used], ["PID", String(p.pid)]];
      $("dl", el).innerHTML = m.map(([k]) => `<div><dt>${k}</dt><dd></dd></div>`).join("");
      $$("dd", el).forEach((dd, n) => { dd.textContent = m[n][1]; });
      return el;
    }
    function present() {
      const p = queue[at];
      if (!p) { finish(); return; }
      deck.textContent = "";
      if (queue[at + 1]) deck.appendChild(card(queue[at + 1], "next"));
      deck.appendChild(card(p, "cur"));
      ready();
    }
    function advance(kind) {
      const cur = $(".rpr-card.cur", deck), behind = $(".rpr-card.next", deck);
      at++;
      if (still.matches || !cur) { present(); return; }
      cur.classList.remove("cur");
      cur.classList.add(kind === "keep" ? "out-keep" : "out-quit");
      if (behind) { behind.classList.remove("next"); behind.classList.add("cur"); }
      setTimeout(() => {
        cur.remove();
        if (!queue[at]) { finish(); return; }
        const after = queue[at + 1];
        if (after) {
          const el = card(after, "next enter");
          deck.insertBefore(el, deck.firstChild);
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("enter")));
        }
        ready();
      }, 380);
    }
    function ready() {
      const p = queue[at];
      sub.textContent = `${at + 1} of ${queue.length}`;
      prog.style.setProperty("--v", ((at + 1) / queue.length).toFixed(3));
      $("span", buttons.quit).textContent = p.act;
      buttons.force.classList.remove("armed");
      $("span", buttons.force).textContent = "Force";
      next.innerHTML = queue.length - at > 1 ? "Up next" + queue.slice(at + 1).map(icon).join("") : "";
      const left = queue.slice(at).reduce((s, q) => s + (q.frees || q.mem), 0);
      pill.innerHTML = `<b>${queue.length - at}</b> flagged · <em>${gb(left)}</em>`;
      busy = false;
      Object.values(buttons).forEach((b) => { b.disabled = false; });
    }
    function act(kind) {
      const p = queue[at];
      if (!p || busy || phase !== "review") return;
      if (kind === "force" && !buttons.force.classList.contains("armed")) {
        buttons.force.classList.add("armed");
        $("span", buttons.force).textContent = "Sure?";
        status.textContent = "Force skips the app's save prompts. Click again to confirm.";
        return;
      }
      busy = true;
      Object.values(buttons).forEach((b) => { b.disabled = true; });
      if (kind === "keep") {
        kept++;
        status.textContent = `Kept ${p.n}. Nothing was quit.`;
        advance("keep");
        return;
      }
      const graceful = kind === "quit";
      if (graceful) $("span", buttons.quit).textContent = "Quitting…";
      setTimeout(() => {
        p.gone = true;
        p.el.classList.add("gone");
        p.el.classList.remove("flag");
        paintRows();
        quit++;
        freed += p.frees || p.mem;
        const who = p.flag === "zombie" ? "Terminal" : p.n;
        status.textContent = graceful ? `${who} was asked to quit, saved its work and closed. Freed ${gb(p.frees || p.mem)}.` : `${who} was force quit. Freed ${gb(p.frees || p.mem)}.`;
        advance("quit");
      }, graceful && !still.matches ? 650 : 0);
    }
    function finish() {
      phase = "done";
      busy = false;
      rpr.classList.add("finished");
      done.hidden = false;
      deck.textContent = "";
      sub.textContent = "Done";
      pill.hidden = true;
      $(".js-rpr-freed", rpr).textContent = freed > 0 ? `Freed ${gb(freed)}` : "Nothing quit";
      $(".js-rpr-tally", rpr).textContent = `Quit ${quit} · Kept ${kept}`;
    }
    function review() {
      phase = "review";
      queue = P.filter((p) => p.flag);
      at = 0;
      P.forEach((p) => p.flag && p.el.classList.add("flag"));
      sampled.textContent = "Sampled just now · 412 processes";
      pill.hidden = false;
      present();
      status.textContent = `${queue.length} flagged. One at a time: Keep it, or Quit it.`;
    }
    function scan(instant) {
      phase = "scan";
      freed = quit = kept = 0;
      busy = false;
      rpr.classList.remove("finished");
      done.hidden = true;
      pill.hidden = true;
      deck.innerHTML = '<p class="rpr-wait">Sampling CPU, memory and GPU usage…</p>';
      next.textContent = "";
      prog.style.setProperty("--v", 0);
      sub.textContent = "Scanning…";
      sampled.textContent = "Sampling…";
      Object.values(buttons).forEach((b) => { b.disabled = true; });
      P.forEach((p) => { p.gone = false; p.now = instant && p.peak ? p.peak : p.cpu; p.el.classList.remove("gone", "flag"); });
      paintRows();
      if (instant) review();
      else status.textContent = "Two passes a moment apart, so the CPU figures are live.";
    }
    function rescan() {
      scan(still.matches);
      if (still.matches) return;
      tick();
      demo.at(2600, review);
    }

    Object.entries(buttons).forEach(([kind, b]) => b.addEventListener("click", () => { touch(); act(kind); }));
    $(".js-rpr-again", rpr).addEventListener("click", () => { touch(); rescan(); });
    rpr.addEventListener("click", touch);
    function touch() {
      if (touched) return;
      touched = true;
      demo.stop();
      cursor.classList.remove("on");
      if (phase === "scan") review();
    }

    const cx = new Spring(0, 0.6, 0.9), cy = new Spring(0, 0.6, 0.9);
    const pointer = { springs: [cx, cy], render() { cursor.style.transform = `translate(${cx.x.toFixed(1)}px, ${cy.x.toFixed(1)}px)`; } };
    function demoQuit() {
      const box = rpr.getBoundingClientRect(), b = buttons.quit.getBoundingClientRect();
      cx.jump(box.width - 40); cy.jump(box.height - 20);
      pointer.render();
      cursor.classList.add("on");
      cx.to(b.left - box.left + b.width * 0.55); cy.to(b.top - box.top + b.height * 0.55);
      run(pointer);
      demo.at(950, () => { buttons.quit.classList.add("press"); act("quit"); });
      demo.at(1150, () => buttons.quit.classList.remove("press"));
      demo.at(1500, () => cursor.classList.remove("on"));
      demo.at(2600, () => { status.textContent = "Your turn. Keep it or quit it; nothing goes without a click."; });
    }

    scan(still.matches);
    watch(rpr, () => {
      inView = true;
      if (still.matches) return;
      if (!played && !touched) {
        played = true;
        rescan();
      } else tick();
    }, () => {
      inView = false;
      clearTimeout(ticker);
      if (!touched) { demo.stop(); cursor.classList.remove("on"); if (phase === "scan") review(); }
    }, 0.4);
  })();

  // ─── Pulse ───

  (() => {
    const pls = $(".js-pls");
    if (!pls) return;
    const tilesEl = $(".js-pls-tiles", pls), detail = $(".js-pls-detail", pls), panel = $(".js-pls-panel", pls);
    const body = $(".js-pls-body", pls), pop = $(".js-pls-pop", pls), item = $(".js-pls-item", pls);
    const win = $(".js-pls-win", pls), buildLabel = $(".js-pls-build", pls), stage = $(".pls-stage", pls);
    const LIVE = 60, HOUR = 60, TICK = 1500, CYCLE = 6000, IDLE = 9000, MEM = 32, DISK = 494.38;
    const LOAD = [["Idle", "#4DD98C"], ["Warm", "#FAD14D"], ["Heavy", "#FF943D"], ["Maxed", "#FF5C5C"]];
    const C = { user: "#6BB8FF", system: "#FF8C6B", perf: "#FF8C8C", eff: "#66D98C", in: "#4FD1D9", out: "#FF9F4A", wired: "#B48CFF", comp: "#FFB347", swap: "#FF7A59" };
    const ico = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const M = {
      cpu: { t: "CPU", a: "#6BB8FF", i: ico('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 9.5h5v5h-5zM9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>') },
      gpu: { t: "GPU", a: "#B48CFF", i: ico('<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>') },
      memory: { t: "Memory", a: "#4FD1D9", i: ico('<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 10.5h10v3H7zM7 17v2.5M12 17v2.5M17 17v2.5"/>') },
      network: { t: "Network", a: "#FF7AB6", i: ico('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.4 5.4 3.4 8.5s-1 5.9-3.4 8.5c-2.4-2.6-3.4-5.4-3.4-8.5s1-5.9 3.4-8.5z"/>') },
      disk: { t: "Disk", a: "#F5B547", i: ico('<rect x="3" y="7" width="18" height="10" rx="3"/><path d="M3.5 12.5h17M16.5 14.8h.01"/>') },
      temperature: { t: "Temperature", a: "#FF7A59", i: ico('<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 11v6"/>') }
    };
    const TILES = ["cpu", "gpu", "memory", "network", "disk", "temperature"];
    const TOUR = ["cpu", "network", "memory", "disk"];
    const A = { xcode: ["Xcode", "hammer", "#55C6FF", "#1A6EE8"], safari: ["Safari", "compass", "#46B2FF", "#1A6FE0"], ws: ["WindowServer", "desktop", "#8A8A94", "#4A4A52"], mail: ["Mail", "mail", "#5BB4FF", "#1D63ED"], music: ["Music", "music", "#FF6680", "#E0284A"], finder: ["Finder", "finder", "#6FC3FF", "#1E7BE6"], photos: ["Photos", "photos", "#FFD36B", "#FF8A3D"] };
    const PROCS = {
      cpu: { title: "Top apps by CPU", apps: ["xcode", "safari", "ws", "mail"], base: [21.7, 13.8, 9.2, 3.1] },
      memory: { title: "Top apps by memory", apps: ["xcode", "safari", "ws", "mail"], base: [4.6, 2.9, 1.2, 0.6] },
      network: { title: "Top apps by network", apps: ["safari", "music", "mail", "finder"], base: [1.1e6, 3.2e5, 8e4, 2e4] },
      disk: { title: "Top apps by disk", apps: ["xcode", "photos", "safari", "finder"], base: [4.8e6, 1.2e6, 3.1e5, 6e4] }
    };
    const PEAK = [0, 83, 92, 71];

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
    const pctLoad = (v) => (v < 50 ? 0 : v < 75 ? 1 : v < 90 ? 2 : 3);
    const rateLoad = (b) => (b < 5e6 ? 0 : b < 25e6 ? 1 : b < 1e8 ? 2 : 3);
    const heatLoad = (c) => (c < 65 ? 0 : c < 80 ? 1 : c < 92 ? 2 : 3);
    const diskLoad = (free) => { const f = free / DISK; return free < 5 || f < 0.05 ? 3 : free < 20 || f < 0.1 ? 2 : f < 0.25 ? 1 : 0; };
    const loadOf = (m, r) => ({ cpu: pctLoad(r.cpu), gpu: pctLoad(r.gpu), memory: r.mem >= 85 ? 1 : 0, network: Math.max(rateLoad(r.in), rateLoad(r.out)), disk: diskLoad(r.free), temperature: heatLoad(r.temp) })[m];
    const pct = (v) => Math.round(clamp(v, 0, 100)) + "%";
    const scaled = (b, units, sep) => {
      for (const [s, v] of units) if (b >= v) { const x = b / v; return (x < 10 ? x.toFixed(1) : Math.round(x)) + sep + s; }
      return null;
    };
    const compact = (b) => scaled(b, [["G", 1e9], ["M", 1e6], ["K", 1e3]], "") || Math.round(b) + "B";
    const rate = (b) => scaled(b, [["GB/s", 1e9], ["MB/s", 1e6], ["KB/s", 1e3]], " ") || Math.round(b) + " bytes/s";
    const gb = (v) => v.toFixed(1) + " GB";
    const deg = (v) => Math.round(v) + "°";
    const valueOf = (m, r) => ({ cpu: r.cpu, gpu: r.gpu, memory: r.mem, network: r.in, disk: (1 - r.free / DISK) * 100, temperature: r.temp })[m];
    const headline = (m, r) => ({ cpu: pct(r.cpu), gpu: pct(r.gpu), memory: pct(r.mem), network: compact(r.in), disk: gb(r.free), temperature: deg(r.temp) })[m];
    const caption = (m, r) => ({ cpu: "12 cores", gpu: "Utilisation", memory: `of ${MEM} GB`, network: "Out " + compact(r.out), disk: "free", temperature: "Chip" })[m];
    const procText = (s, v) => (s === "cpu" ? v.toFixed(1) + "%" : s === "memory" ? gb(v) : rate(v));
    const procLoad = (s, v) => (s === "cpu" ? pctLoad(Math.min(v, 100)) : s === "memory" ? pctLoad(v / MEM * 300) : rateLoad(v));
    const domain = (m, vals) => {
      if (m === "network") return [0, Math.max(...vals, 1e4) * 1.15];
      if (m === "temperature") return [Math.min(30, Math.min(...vals) - 5), Math.max(80, Math.max(...vals) + 5)];
      return [0, 100];
    };

    function trace(vals, w, h, lo, hi, k) {
      const step = w / (vals.length - 2), span = Math.max(hi - lo, 1e-4);
      const pts = vals.map((v, i) => [((i - 1 + k) * step).toFixed(2), (1 + (h - 2) * (1 - clamp((v - lo) / span, 0, 1))).toFixed(2)]);
      const line = "M" + pts.map((p) => p.join(",")).join("L");
      return { line, area: `${line}L${pts[pts.length - 1][0]},${h}L${pts[0][0]},${h}Z` };
    }
    let gid = 0;
    function series(color, filled, top = 0.24) {
      const id = "plg" + ++gid;
      return {
        html: `${filled ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${top}"/><stop offset="1" stop-color="${color}" stop-opacity="0.02"/></linearGradient></defs><path class="f" fill="url(#${id})"/>` : ""}<path class="l" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`,
        draw(svgEl, n, vals, w, h, lo, hi, k) {
          const t = trace(vals, w, h, lo, hi, k);
          if (filled) $$("path.f", svgEl)[n].setAttribute("d", t.area);
          $$("path.l", svgEl)[n].setAttribute("d", t.line);
        }
      };
    }
    const rules = (w, h, dashed) => [0.5, h / 2, h - 0.5].map((y) => `<path d="M0 ${y}H${w}" stroke="rgb(255 255 255 / 0.09)" stroke-width="1" vector-effect="non-scaling-stroke"${dashed ? ' stroke-dasharray="2 3"' : ""}/>`).join("");
    function lines(svgEl, list, vals, lo, hi, k) {
      const paths = $$("path.l", svgEl), fills = $$("path.f", svgEl);
      let f = 0;
      list.forEach(([color, filled], n) => {
        const t = trace(vals[n], 300, 52, lo, hi, k);
        paths[n].setAttribute("d", t.line);
        if (filled) fills[f++].setAttribute("d", t.area);
      });
    }
    const linesHTML = (list) => `<svg class="pls-lines" viewBox="0 0 300 52" preserveAspectRatio="none">${rules(300, 52, true)}${list.map(([c, filled, top]) => series(c, filled, top || 0.32).html).join("")}</svg>`;

    let spike = 0, countdown = 4, burst = 0, amp = 1, gap = [9, 15];
    function next(r) {
      const n = JSON.parse(JSON.stringify(r));
      if (spike > 0) { n.cpu = Math.max(PEAK[spike] * amp, 40) + rnd(-3, 3); spike--; }
      else {
        n.cpu = clamp(r.cpu + rnd(-5, 5) + (22 - r.cpu) * 0.35, 9, 36);
        if (--countdown <= 0) { spike = 3; countdown = Math.floor(rnd(gap[0], gap[1])); amp = gap[0] < 9 ? rnd(0.5, 1) : 1; }
      }
      n.user = n.cpu * rnd(0.6, 0.7);
      n.system = n.cpu - n.user;
      n.p = n.p.map(() => clamp(n.cpu * rnd(0.5, 1.6), 1, 100));
      n.e = n.e.map(() => clamp(n.cpu * rnd(0.15, 0.6) + 4, 1, 100));
      n.gpu = clamp(r.gpu + rnd(-3, 3) + (12 - r.gpu) * 0.3, 4, 24);
      n.mem = clamp(r.mem + rnd(-0.8, 0.8) + (n.cpu > 60 ? 0.6 : (65 - r.mem) * 0.2), 61, 72);
      n.wired = clamp(r.wired + rnd(-0.08, 0.08), 3.1, 3.8);
      n.comp = clamp(r.comp + rnd(-0.1, 0.1), 1.4, 2.4);
      if (burst > 0) { n.in = rnd(7e6, 1.3e7); burst--; }
      else {
        n.in = Math.pow(10, clamp(Math.log10(r.in) + rnd(-0.25, 0.25) + (6 - Math.log10(r.in)) * 0.2, 4.8, 6.55));
        if (Math.random() < 0.07) burst = 2;
      }
      n.out = Math.pow(10, clamp(Math.log10(r.out) + rnd(-0.2, 0.2) + (4.9 - Math.log10(r.out)) * 0.2, 4.2, 5.6));
      n.free = clamp(r.free - rnd(-0.01, 0.03), 280, 290);
      n.temp = clamp(r.temp + (48 + n.cpu * 0.3 - r.temp) * 0.4 + rnd(-0.8, 0.8), 44, 78);
      const proc = n.procs;
      proc.cpu = PROCS.cpu.base.map((b, i) => (i === 0 && n.cpu > 60 ? n.cpu * rnd(0.72, 0.8) : b * rnd(0.75, 1.25)));
      proc.memory = PROCS.memory.base.map((b, i) => b * rnd(0.97, 1.03) + (i === 0 && n.cpu > 60 ? 0.6 : 0));
      proc.network = PROCS.network.base.map((b, i) => (i === 0 ? n.in * 0.68 : b * rnd(0.6, 1.4)));
      proc.disk = PROCS.disk.base.map((b, i) => b * rnd(0.5, 1.5) * (i === 0 && n.cpu > 60 ? 3 : 1));
      return n;
    }

    let to = { cpu: 22, user: 14, system: 8, gpu: 11, mem: 66, wired: 3.4, comp: 1.9, swap: 0.4, in: 1.6e6, out: 9e4, free: 286.4, temp: 53, p: Array(8).fill(20), e: Array(4).fill(8), procs: {} };
    const H = {}, HR = {};
    const live = (key) => H[key] || (H[key] = []);
    function record(r) {
      [["cpu", r.cpu], ["gpu", r.gpu], ["memory", r.mem], ["network", r.in], ["disk", valueOf("disk", r)], ["temperature", r.temp], ["user", r.user], ["system", r.system], ["in", r.in], ["out", r.out]].forEach(([key, v]) => {
        const a = live(key); a.push(v); if (a.length > LIVE + 1) a.shift();
      });
      TILES.forEach((m) => { const a = HR[m] || (HR[m] = []); a.push(valueOf(m, r)); if (a.length > HOUR + 1) a.shift(); });
    }
    countdown = 5; gap = [4, 22];
    for (let i = 0; i <= Math.max(LIVE, HOUR); i++) { to = next(to); record(to); }
    spike = 0; burst = 0; countdown = 2; amp = 1; gap = [9, 15];
    to.cpu = 22; to.user = 14.5; to.system = 7.5; to.temp = 53; to.in = 1.6e6; to.out = 9e4; to.procs.cpu = PROCS.cpu.base.slice();
    let from = to;
    const k = new Spring(0, 0.55, 1);

    function mix(a, b, t) {
      if (Array.isArray(b)) return b.map((v, i) => mix(a[i], v, t));
      if (b && typeof b === "object") { const o = {}; for (const key in b) o[key] = mix(a[key], b[key], t); return o; }
      return b + (a - b) * t;
    }

    const tiles = {};
    TILES.forEach((m) => {
      const s = series(M[m].a, true, 0.22);
      const el = document.createElement("div");
      el.className = "pls-tile";
      el.style.setProperty("--a", M[m].a);
      el.innerHTML = `<div class="pls-th"><span class="pls-sym">${M[m].i}</span><span>${M[m].t}</span></div><b class="pls-tv"></b><svg class="spark" viewBox="0 0 100 18" preserveAspectRatio="none">${s.html}</svg><span class="pls-tc"></span>`;
      el.addEventListener("click", () => pick(m));
      tilesEl.appendChild(el);
      tiles[m] = { el, s, v: $(".pls-tv", el), c: $(".pls-tc", el), svg: $(".spark", el) };
    });
    const segs = [["cpu", "CPU"], ["memory", "MEM"], ["temperature", "TEMP"]].map(([m, label]) => {
      const el = document.createElement("span");
      el.className = "pls-seg" + (m === "temperature" ? " opt" : "");
      el.innerHTML = `<small>${label}</small><b></b>`;
      item.appendChild(el);
      return [m, $("b", el)];
    });
    const net = document.createElement("span");
    net.className = "pls-seg pair opt";
    net.innerHTML = "<small>IN</small><b></b><small>OUT</small><b></b>";
    item.appendChild(net);
    const netB = $$("b", net);

    function paintTiles(v, t) {
      TILES.forEach((m) => {
        const tile = tiles[m], vals = live(m);
        tile.v.textContent = headline(m, v);
        tile.v.style.color = LOAD[loadOf(m, v)][1];
        tile.c.textContent = caption(m, v);
        const [lo, hi] = domain(m, vals);
        tile.s.draw(tile.svg, 0, vals, 100, 18, lo, hi, t);
      });
      segs.forEach(([m, b]) => {
        b.textContent = m === "temperature" ? deg(v.temp) : pct(valueOf(m, v));
        b.style.color = LOAD[loadOf(m, v)][1];
      });
      [v.in, v.out].forEach((x, i) => { netB[i].textContent = compact(x); netB[i].style.color = LOAD[rateLoad(x)][1]; });
    }

    const clock = (min) => new Date(Date.now() - min * 60000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const row = (label, key, dot) => `<div class="pls-row"${dot ? ` style="--c:${dot}"` : ""}>${dot ? "<i></i>" : ""}${label}<b data-k="${key}"></b></div>`;
    function procsHTML(s) {
      const p = PROCS[s];
      return `<div class="pls-procs" style="--a:${M[s].a}"><div class="pls-lab">${p.title}</div><ul>${p.apps.map((id) => {
        const [n, g, a, b] = A[id];
        return `<li><span class="pls-pico" style="background:linear-gradient(${a},${b})">${svg(g)}</span><span class="pls-pn"><span>${n}</span><i><s></s></i></span><b></b>${ico('<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/>').replace("<svg", '<svg class="pls-scope"')}</li>`;
      }).join("")}</ul></div>`;
    }
    function paintProcs(el, s, v) {
      const vals = v.procs[s], peak = Math.max(...vals);
      $$(".pls-procs li", el).forEach((li, i) => {
        const b = $("b", li);
        b.textContent = procText(s, vals[i]);
        b.style.color = LOAD[procLoad(s, vals[i])][1];
        $("s", li).style.setProperty("--v", (vals[i] / peak).toFixed(3));
      });
    }
    const set = (el, key, text, color) => { const b = $(`[data-k="${key}"]`, el); b.textContent = text; if (color) b.style.color = color; };

    function build(m) {
      const el = document.createElement("div");
      el.className = "pls-card";
      el.style.setProperty("--a", M[m].a);
      const chart = series(M[m].a, true);
      let extra = "", paint = () => {};
      const CPU_LINES = [[M.cpu.a + "80", true, 0.32], [C.system, false], [C.user, false]];
      const NET_LINES = [[C.in, true], [C.out, true]];
      if (m === "cpu") {
        extra = `<div class="pls-x"><div class="pls-leg"><div style="--c:${C.user}"><small>User</small><b data-k="user"></b></div><div style="--c:${C.system}"><small>System</small><b data-k="system"></b></div><em>Last minute</em></div>${linesHTML(CPU_LINES)}
          <div class="pls-gb" style="--c:${C.perf}"><div>Performance<small>8 cores</small><b data-k="pp"></b></div><span class="pls-meter"><s data-m="pp"></s></span></div>
          <div class="pls-gb" style="--c:${C.eff}"><div>Efficiency<small>4 cores</small><b data-k="ep"></b></div><span class="pls-meter"><s data-m="ep"></s></span></div>
          <div class="pls-procs"><div class="pls-lab">Cores</div><div class="pls-cores">${"<i><s></s></i>".repeat(12)}</div></div></div>${procsHTML("cpu")}`;
        paint = (v, t) => {
          set(el, "user", pct(v.user)); set(el, "system", pct(v.system));
          lines($(".pls-lines", el), CPU_LINES, [live("cpu"), live("system"), live("user")], 0, 100, t);
          const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
          [["pp", avg(v.p)], ["ep", avg(v.e)]].forEach(([key, x]) => { set(el, key, pct(x), LOAD[pctLoad(x)][1]); $(`[data-m="${key}"]`, el).style.setProperty("--v", (x / 100).toFixed(3)); });
          $$(".pls-cores i", el).forEach((c, i) => {
            const x = i < 8 ? v.p[i] : v.e[i - 8], s = $("s", c);
            s.style.setProperty("--v", (x / 100).toFixed(3));
            s.style.setProperty("--l", LOAD[pctLoad(x)][1]);
            s.style.setProperty("--c", i < 8 ? C.perf : C.eff);
          });
          paintProcs(el, "cpu", v);
        };
      } else if (m === "network") {
        extra = `<div class="pls-x"><div class="pls-leg"><div style="--c:${C.in}"><small>Download</small><b data-k="in"></b></div><div style="--c:${C.out}"><small>Upload</small><b data-k="out"></b></div><em>Last minute</em></div>${linesHTML(NET_LINES)}</div>${procsHTML("network")}`;
        paint = (v, t) => {
          set(el, "in", rate(v.in)); set(el, "out", rate(v.out));
          const a = live("in"), b = live("out");
          lines($(".pls-lines", el), NET_LINES, [a, b], 0, Math.max(...a, ...b, 1e4) * 1.15, t);
          paintProcs(el, "network", v);
        };
      } else if (m === "memory") {
        extra = `<div class="pls-x" style="gap:10px"><div class="pls-segbar"><s data-m="app" style="--c:${M.memory.a}"></s><s data-m="wired" style="--c:${C.wired}"></s><s data-m="comp" style="--c:${C.comp}"></s></div><div class="pls-rows">${row("App memory", "app", M.memory.a)}${row("Wired", "wired", C.wired)}${row("Compressed", "comp", C.comp)}${row("Free", "free", "rgb(255 255 255 / 0.1)")}${row("Swap", "swap", C.swap)}${row("Pressure", "pressure")}</div></div>${procsHTML("memory")}`;
        paint = (v) => {
          const used = v.mem / 100 * MEM, app = used - v.wired - v.comp;
          [["app", app], ["wired", v.wired], ["comp", v.comp]].forEach(([key, x]) => { set(el, key, gb(x)); $(`[data-m="${key}"]`, el).style.setProperty("--v", (x / MEM).toFixed(4)); });
          set(el, "free", gb(MEM - used)); set(el, "swap", gb(v.swap)); set(el, "pressure", "Normal", LOAD[0][1]);
          paintProcs(el, "memory", v);
        };
      } else if (m === "disk") {
        extra = `<div class="pls-disk"><div class="pls-ring"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="32.5" fill="none" stroke="rgb(255 255 255 / 0.1)" stroke-width="9"/><circle class="arc" cx="37" cy="37" r="32.5" fill="none" stroke-width="9" stroke-linecap="round" pathLength="100"/></svg><span><b data-k="used"></b><small>used</small></span></div><div class="pls-rows">${row("Free", "free")}${row("Used", "usedgb")}${row("Capacity", "cap")}</div></div>${procsHTML("disk")}`;
        paint = (v) => {
          const used = DISK - v.free, color = LOAD[diskLoad(v.free)][1], arc = $(".arc", el);
          arc.setAttribute("stroke", color);
          arc.setAttribute("stroke-dasharray", `${(used / DISK * 100).toFixed(2)} 100`);
          set(el, "used", pct(used / DISK * 100)); set(el, "free", gb(v.free), color); set(el, "usedgb", gb(used)); set(el, "cap", gb(DISK));
          paintProcs(el, "disk", v);
        };
      } else if (m === "gpu") {
        extra = `<div class="pls-gb" style="--c:${M.gpu.a}"><div>Utilisation<b data-k="gpu"></b></div><span class="pls-meter"><s data-m="gpu"></s></span></div>`;
        paint = (v) => { set(el, "gpu", pct(v.gpu), LOAD[pctLoad(v.gpu)][1]); $('[data-m="gpu"]', el).style.setProperty("--v", (v.gpu / 100).toFixed(3)); };
      } else {
        extra = `<div class="pls-x" style="gap:10px"><div class="pls-heat"><i></i></div><div class="pls-rows">${row("Chip", "chip")}</div></div>`;
        paint = (v) => { set(el, "chip", deg(v.temp), LOAD[heatLoad(v.temp)][1]); $(".pls-heat i", el).style.setProperty("--v", ((v.temp - 30) / 75).toFixed(3)); };
      }
      el.innerHTML = `<div class="pls-sum"><div><div class="pls-lab">${M[m].i}${M[m].t}</div><div class="pls-big"></div><div class="pls-now"><span class="pls-chip"></span>Now</div></div><div class="pls-range"><span>1 h</span><span>24 h</span><span>7 d</span></div></div>
        <div class="pls-chart"><svg viewBox="0 0 300 92" preserveAspectRatio="none">${rules(300, 92)}${chart.html}</svg><div class="pls-yl"><span></span><span></span><span></span></div><div class="pls-xl"><span>${clock(45)}</span><span>${clock(30)}</span><span>${clock(15)}</span></div></div>${extra}`;
      const big = $(".pls-big", el), chip = $(".pls-chip", el), plot = $(".pls-chart svg", el), yl = $$(".pls-yl span", el);
      return {
        el,
        render(v, t) {
          const load = LOAD[loadOf(m, v)];
          big.textContent = headline(m, v);
          big.style.color = load[1];
          chip.textContent = load[0];
          chip.style.setProperty("--c", load[1]);
          const vals = HR[m], [lo, hi] = domain(m, vals);
          chart.draw(plot, 0, vals, 300, 92, lo, hi, t);
          const fmt = m === "network" ? compact : m === "temperature" ? deg : (x) => Math.round(x) + "%";
          [hi, (hi + lo) / 2, lo].forEach((x, i) => { yl[i].textContent = m === "network" && !x ? "0" : fmt(x); });
          paint(v, t);
        }
      };
    }

    let open = null, card = null;
    function render() {
      const v = mix(from, to, k.x);
      paintTiles(v, k.x);
      if (card) card.render(v, k.x);
    }
    const flow = { springs: [k], render };
    const h = new Spring(0, 0.42, 1);
    const morph = {
      springs: [h],
      render() {
        panel.style.height = h.settled ? "" : h.x.toFixed(1) + "px";
        if (h.settled) lock();
      }
    };
    function lock() {
      if (open !== "cpu") return;
      stage.style.minHeight = "";
      stage.style.minHeight = stage.offsetHeight + "px";
    }

    function expand(m, animate) {
      if (m === open) return;
      const start = panel.offsetHeight;
      open = m;
      TILES.forEach((id) => tiles[id].el.classList.toggle("sel", id === m));
      $$(".pls-card.out", detail).forEach((el) => el.remove());
      const prev = card;
      card = build(m);
      card.render(mix(from, to, k.x), k.x);
      if (!animate || still.matches || !prev) {
        detail.textContent = "";
        detail.appendChild(card.el);
        lock();
        return;
      }
      prev.el.classList.add("out");
      setTimeout(() => prev.el.remove(), 260);
      card.el.classList.add("in");
      detail.appendChild(card.el);
      if (!tasks.has(morph)) h.jump(start);
      h.to(body.offsetHeight);
      panel.style.height = h.x.toFixed(1) + "px";
      run(morph);
      requestAnimationFrame(() => requestAnimationFrame(() => card.el.classList.remove("in")));
    }

    let ticker = 0, cycler = 0, resume = 0, inView = false, held = false;
    function tick() {
      clearTimeout(ticker);
      if (!inView || still.matches) return;
      from = mix(from, to, k.x);
      to = next(to);
      record(to);
      const busy = to.cpu > 60;
      if (busy !== win.classList.contains("busy")) {
        win.classList.toggle("busy", busy);
        buildLabel.textContent = busy ? "Building Hutch…" : "Build Succeeded";
      }
      k.jump(1).to(0);
      run(flow);
      ticker = setTimeout(tick, TICK);
    }
    function cycle() {
      clearTimeout(cycler);
      if (!inView || still.matches || held) return;
      cycler = setTimeout(() => {
        expand(TOUR[(TOUR.indexOf(open) + 1) % TOUR.length], true);
        cycle();
      }, CYCLE);
    }
    function pick(m) {
      held = true;
      clearTimeout(cycler);
      clearTimeout(resume);
      expand(m, true);
      resume = setTimeout(() => { held = false; cycle(); }, IDLE);
    }
    function place() {
      const s = pls.getBoundingClientRect(), it = item.getBoundingClientRect(), w = pop.offsetWidth;
      const cx = it.left - s.left + it.width / 2;
      const px = clamp(cx - w / 2, 8, Math.max(8, s.width - w - 8));
      pop.style.setProperty("--px", px.toFixed(1) + "px");
      pop.style.setProperty("--ax", clamp(cx - px, 26, w - 26).toFixed(1) + "px");
      win.style.visibility = win.offsetLeft + win.offsetWidth > px - 24 ? "hidden" : "";
    }

    expand("cpu", false);
    render();
    place();
    addEventListener("resize", () => { place(); lock(); });
    if (document.fonts) document.fonts.ready.then(() => { place(); lock(); });
    watch(pls, () => {
      inView = true;
      place();
      if (still.matches) return;
      ticker = setTimeout(tick, 700);
      cycle();
    }, () => {
      inView = false;
      clearTimeout(ticker);
      clearTimeout(cycler);
    }, 0.2);
  })();
})();
