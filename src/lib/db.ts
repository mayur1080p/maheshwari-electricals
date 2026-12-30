import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "maheshwari.db");

declare global {
  var __maheshwariDb: Database.Database | undefined;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      label TEXT NOT NULL DEFAULT 'Home',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      house_no TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      brand TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      original_price REAL NOT NULL,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '{}',
      features_json TEXT NOT NULL DEFAULT '[]',
      warranty TEXT NOT NULL DEFAULT '2 Years Manufacturer Warranty',
      delivery_info TEXT NOT NULL DEFAULT 'Dispatched within 24–48 hours. Free delivery on orders above ₹2,999.',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_special_offer INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      user_id INTEGER,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 0,
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percent','fixed')),
      discount_value REAL NOT NULL,
      min_order_value REAL NOT NULL DEFAULT 0,
      max_discount REAL,
      is_active INTEGER NOT NULL DEFAULT 1,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      address_json TEXT NOT NULL,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      shipping_fee REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      razorpay_order_id TEXT,
      razorpay_payment_id TEXT,
      status TEXT NOT NULL DEFAULT 'Order Placed',
      status_history_json TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      cta_text TEXT NOT NULL DEFAULT 'EXPLORE COLLECTION',
      cta_href TEXT NOT NULL DEFAULT '/shop',
      image TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedDatabase(db: Database.Database) {
  const userCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  if (userCount === 0) {
    const adminEmail = process.env.INITIAL_ADMIN_EMAIL || "admin@maheshwarielectricals.example";
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "Admin@Maheshwari2026";
    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)"
    ).run("Store Administrator", adminEmail, "+91 98000 00000", hashPassword(adminPassword), "admin");

    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)"
    ).run(
      "Demo Customer",
      "customer@maheshwarielectricals.example",
      "+91 98000 11111",
      hashPassword("Customer@2026"),
      "customer"
    );
  }

  const catCount = (db.prepare("SELECT COUNT(*) as c FROM categories").get() as { c: number }).c;
  if (catCount === 0) {
    const categories = [
      ["Wires & Cables", "wires-cables", "Flame-retardant multi-strand copper wiring for residential and commercial safety.", "/images/prod-wires.jpg", 1],
      ["LED Lights", "led-lights", "Architectural recessed downlights, magnetic tracks, and warm ambient luminaires.", "/images/prod-led.jpg", 2],
      ["Switches & Sockets", "switches-sockets", "Precision glass and anodized modular switchgear with brushed gold accents.", "/images/prod-switches.jpg", 3],
      ["Fans", "fans", "Whisper-quiet aerodynamic BLDC ceiling fans engineered for energy efficiency.", "/images/prod-fans.jpg", 4],
      ["MCB & Circuit Breakers", "mcb-circuit-breakers", "High-breaking-capacity DIN-rail protection engineered for zero-compromise safety.", "/images/prod-mcb.jpg", 5],
      ["Electrical Accessories", "electrical-accessories", "Braided connectors, terminals, conduits, and precision installation essentials.", "/images/prod-accessories.jpg", 6],
      ["Distribution Boards", "distribution-boards", "Flush-mounted double-door DB panels designed for clean architectural integration.", "/images/prod-spotlight.jpg", 7],
      ["Industrial Electrical Products", "industrial-electrical", "Heavy-duty armoured cables, contactors, and industrial power infrastructure.", "/images/prod-industrial.jpg", 8],
      ["Tools & Equipment", "tools-equipment", "Insulated VDE hand tools, testers, and precision installation instruments.", "/images/prod-track.jpg", 9],
      ["Home Automation", "home-automation", "Smart glass touch panels, dimmers, and scene controllers for modern living.", "/images/prod-automation.jpg", 10],
    ];
    const insertCat = db.prepare(
      "INSERT INTO categories (name, slug, description, image, display_order) VALUES (?, ?, ?, ?, ?)"
    );
    for (const c of categories) insertCat.run(...c);
  }

  const brandCount = (db.prepare("SELECT COUNT(*) as c FROM brands").get() as { c: number }).c;
  if (brandCount === 0) {
    const brands = [
      ["Maheshwari Atelier", "maheshwari-atelier"],
      ["Havells", "havells"],
      ["Polycab", "polycab"],
      ["Schneider Electric", "schneider-electric"],
      ["Legrand", "legrand"],
      ["Philips", "philips"],
      ["Atomberg", "atomberg"],
      ["Siemens", "siemens"],
      ["Finolex", "finolex"],
    ];
    const insertBrand = db.prepare("INSERT INTO brands (name, slug) VALUES (?, ?)");
    for (const b of brands) insertBrand.run(...b);
  }

  const prodCount = (db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number }).c;
  if (prodCount === 0) {
    const products = [
      {
        sku: "ME-SW-001",
        name: "Obsidian Glass 6M Modular Switch Panel",
        slug: "obsidian-glass-6m-modular-switch-panel",
        brand: "Maheshwari Atelier",
        category_slug: "switches-sockets",
        short_description: "Tempered obsidian glass faceplate with brushed electric-gold anodized bezel.",
        description: "Crafted for contemporary residences and flagship hospitality spaces, the Obsidian Glass 6M Panel pairs feather-light silent rocker mechanics with a chamfered electric-gold aluminum frame. Fire-retardant polycarbonate internals meet IS 3854 safety standards.",
        price: 2890,
        original_price: 3690,
        stock: 42,
        rating: 4.9,
        review_count: 12,
        images: ["/images/prod-switches.jpg", "/images/hero-electrical.jpg", "/images/prod-mcb.jpg"],
        specs: { "Module Size": "6 Module", "Faceplate Material": "4mm Toughened Glass & Anodized Aluminum", "Rated Current": "10A / 16A AC", "Voltage": "240V, 50Hz", "Finish": "Obsidian Matte / Brushed Gold", "Compliance": "IS 3854 Certified (Demo Spec)" },
        features: ["Silent tactile micro-travel rockers", "Scratch & UV-resistant glass plate", "Screwless snap-fit mounting frame", "Child-safety shuttered socket module"],
        warranty: "10 Years Mechanical Warranty (Demo)",
        is_featured: 1, is_best_seller: 1, is_new_arrival: 0, is_trending: 1, is_special_offer: 1,
      },
      {
        sku: "ME-LED-002",
        name: "Aurelia Architectural Recessed Downlight 15W",
        slug: "aurelia-architectural-recessed-downlight-15w",
        brand: "Philips",
        category_slug: "led-lights",
        short_description: "Deep anti-glare brushed brass inner reflector delivering crisp 3000K warm illumination.",
        description: "Engineered with a precision die-cast aluminum heatsink and deep-baffle champagne-gold optic, the Aurelia Downlight eliminates harsh ceiling glare while rendering natural architectural textures with CRI 92+ accuracy.",
        price: 1650,
        original_price: 2190,
        stock: 86,
        rating: 4.8,
        review_count: 9,
        images: ["/images/prod-led.jpg", "/images/prod-downlight.jpg", "/images/prod-spotlight.jpg"],
        specs: { "Wattage": "15W LED", "Color Temperature": "3000K Warm White", "CRI": "> 92 Ra", "Beam Angle": "36° Architectural Spot", "Cutout Diameter": "75 mm", "Lifespan": "50,000 Hours" },
        features: ["Anti-glare UGR < 16 optic", "High-efficiency surge-protected driver", "Powder-coated matte obsidian housing", "Dimmable via TRIAC / DALI compatible driver"],
        warranty: "5 Years Luminaire Warranty (Demo)",
        is_featured: 1, is_best_seller: 1, is_new_arrival: 1, is_trending: 1, is_special_offer: 0,
      },
      {
        sku: "ME-WC-003",
        name: "PrimeShield FR-LSH Copper Wire 2.5 sq.mm (90m)",
        slug: "primeshield-fr-lsh-copper-wire-2-5-sqmm",
        brand: "Polycab",
        category_slug: "wires-cables",
        short_description: "99.97% pure electrolytic copper multi-strand flame-retardant low-smoke wiring coil.",
        description: "Built to carry high residential and commercial loads with minimal voltage drop, PrimeShield FR-LSH insulated copper wire offers superior thermal endurance, low halogen emission, and flexible conduit routing.",
        price: 3420,
        original_price: 4100,
        stock: 64,
        rating: 4.9,
        review_count: 15,
        images: ["/images/prod-wires.jpg", "/images/prod-industrial.jpg", "/images/prod-accessories.jpg"],
        specs: { "Cross Section": "2.5 sq.mm", "Length": "90 Meters Coil", "Conductor": "99.97% Pure Electrolytic Copper", "Insulation": "FR-LSH Flame Retardant PVC", "Voltage Grade": "1100V AC", "Current Rating": "22A (Ambient)" },
        features: ["Low smoke & zero toxic fumes", "Anti-termite & moisture-resistant sheath", "Color-coded smooth pull jacket", "High flexibility for sharp conduit bends"],
        warranty: "Lifetime Manufacturing Assurance (Demo)",
        is_featured: 1, is_best_seller: 1, is_new_arrival: 0, is_trending: 0, is_special_offer: 1,
      },
      {
        sku: "ME-FN-004",
        name: "AeroSilent BLDC Designer Ceiling Fan 1200mm",
        slug: "aerosilent-bldc-designer-ceiling-fan-1200mm",
        brand: "Atomberg",
        category_slug: "fans",
        short_description: "Ultra-efficient 28W brushless DC motor with sculpted matte charcoal blades & gold hub.",
        description: "Designed for whisper-quiet bedrooms and expansive living rooms, AeroSilent delivers 235 CMM airflow while consuming up to 65% less power than conventional induction fans. Includes minimalist RF remote with sleep timer and boost mode.",
        price: 5490,
        original_price: 6990,
        stock: 19,
        rating: 4.9,
        review_count: 11,
        images: ["/images/prod-fans.jpg", "/images/prod-fan-room.jpg"],
        specs: { "Sweep Size": "1200 mm (48 in)", "Power Consumption": "28W at Full Speed", "Air Delivery": "235 CMM", "Motor Type": "Brushless DC (BLDC)", "Finish": "Matte Charcoal / Brushed Gold Hub", "Control": "RF Remote + Timer" },
        features: ["Runs smoothly on inverter backup", "Noise level under 38 dB", "Dust-resistant satin coating", "5-Star BEE equivalent efficiency"],
        warranty: "3 Years Comprehensive Warranty (Demo)",
        is_featured: 1, is_best_seller: 1, is_new_arrival: 1, is_trending: 1, is_special_offer: 1,
      },
      {
        sku: "ME-HA-005",
        name: "Lumina Smart Glass Touch Dimmer Panel (4-Gang)",
        slug: "lumina-smart-glass-touch-dimmer-panel",
        brand: "Schneider Electric",
        category_slug: "home-automation",
        short_description: "Capacitive tempered-glass scene controller with app, voice, and precision dimming.",
        description: "Transform ambient lighting effortlessly with four programmable touch scenes and smooth rotary-grade brightness control. Works seamlessly with Wi-Fi ecosystems and manual local operation.",
        price: 6850,
        original_price: 8400,
        stock: 14,
        rating: 4.8,
        review_count: 6,
        images: ["/images/prod-automation.jpg", "/images/promo-banner.jpg", "/images/prod-switches.jpg"],
        specs: { "Gangs": "4 Touch Channels + Dimmer", "Connectivity": "Wi-Fi 2.4GHz / Zigbee Ready", "Power Rating": "Max 1000W Total", "Display": "Soft Amber LED Backlight", "Voice Support": "Alexa & Google Home Compatible", "Bezel": "Brushed Champagne Gold" },
        features: ["Instant scene scheduling", "Night-safe dimmable amber indicators", "Retrofit standard modular backbox", "Surge and thermal overload cutoff"],
        warranty: "3 Years Smart Hardware Warranty (Demo)",
        is_featured: 1, is_best_seller: 0, is_new_arrival: 1, is_trending: 1, is_special_offer: 0,
      },
      {
        sku: "ME-MCB-006",
        name: "Vanguard 32A C-Curve Double Pole MCB",
        slug: "vanguard-32a-c-curve-double-pole-mcb",
        brand: "Legrand",
        category_slug: "mcb-circuit-breakers",
        short_description: "10kA breaking capacity precision thermal-magnetic breaker for critical circuits.",
        description: "Built for residential main feeders and high-load appliances like air conditioners and induction ranges, the Vanguard Double Pole MCB ensures instantaneous short-circuit interruption with clear trip indication.",
        price: 940,
        original_price: 1250,
        stock: 120,
        rating: 4.9,
        review_count: 8,
        images: ["/images/prod-mcb.jpg", "/images/hero-electrical.jpg"],
        specs: { "Current Rating": "32A", "Poles": "Double Pole (DP)", "Curve Type": "C-Curve", "Breaking Capacity": "10 kA", "Mounting": "35mm Standard DIN Rail", "Operating Temp": "-25°C to +60°C" },
        features: ["Silver-graphite anti-weld contacts", "Energy limiting Class 3", "Bi-connect dual termination", "Positive isolation indicator window"],
        warranty: "5 Years Replacement Warranty (Demo)",
        is_featured: 0, is_best_seller: 1, is_new_arrival: 0, is_trending: 0, is_special_offer: 0,
      },
      {
        sku: "ME-LED-007",
        name: "Linear Pro Magnetic Track Light Bar 18W",
        slug: "linear-pro-magnetic-track-light-bar-18w",
        brand: "Philips",
        category_slug: "led-lights",
        short_description: "Low-voltage 48V snap-in architectural track luminaire with 6 gold louvre optics.",
        description: "Click-and-slide architectural lighting for galleries, penthouses, and executive studios. Six micro-recessed gold louvres focus warm uniform beams precisely where needed without ceiling clutter.",
        price: 3250,
        original_price: 4190,
        stock: 27,
        rating: 4.8,
        review_count: 7,
        images: ["/images/prod-track.jpg", "/images/prod-led.jpg"],
        specs: { "Power": "18W (48V DC)", "Color Temp": "3000K / 4000K Options", "Optic": "6-Cell Gold Anti-Glare Louvre", "Body": "CNC Matte Black Aluminum", "CRI": "95 Ra", "Mounting": "48V Magnetic Track" },
        features: ["Tool-free snap-in positioning", "Ultra-low glare honeycomb geometry", "Flicker-free studio-grade output", "Seamless linear joinery"],
        warranty: "5 Years Warranty (Demo)",
        is_featured: 1, is_best_seller: 0, is_new_arrival: 1, is_trending: 1, is_special_offer: 1,
      },
      {
        sku: "ME-ACC-008",
        name: "Atelier Braided Pure Copper Cord & Brass Coupler Set",
        slug: "atelier-braided-copper-cord-brass-coupler",
        brand: "Maheshwari Atelier",
        category_slug: "electrical-accessories",
        short_description: "Architectural fabric-braided luminaire cord terminated with machined solid brass ends.",
        description: "Elevate pendant installations and bespoke desk lamps with double-insulated heat-resistant braided copper wiring finished with precision-knurled solid brass connectors.",
        price: 1180,
        original_price: 1490,
        stock: 5,
        rating: 4.7,
        review_count: 4,
        images: ["/images/prod-accessories.jpg", "/images/hero-electrical.jpg"],
        specs: { "Length": "3 Meters", "Core": "3 x 0.75 sq.mm Pure Copper", "Jacket": "Champagne Copper Textile Braid", "Connector": "CNC Solid Brass Strain Relief", "Load": "Max 6A / 240V", "Application": "Pendants & Bespoke Fixtures" },
        features: ["Kink-resistant triple-weave braid", "High-temperature silicone core", "Hand-finished brass ferrules", "Ready for quick terminal installation"],
        warranty: "2 Years Warranty (Demo)",
        is_featured: 0, is_best_seller: 0, is_new_arrival: 1, is_trending: 0, is_special_offer: 0,
      },
      {
        sku: "ME-DB-009",
        name: "Architectural 12-Way Double Door Distribution Board",
        slug: "architectural-12-way-double-door-db",
        brand: "Havells",
        category_slug: "distribution-boards",
        short_description: "Flush-mount SPN distribution enclosure with copper busbar & IP43 protection.",
        description: "Clean architectural power distribution featuring heavy-gauge CRCA powder-coated steel, removable top/bottom gland plates, and insulated neutral/earth terminal bars for neat electrician wiring.",
        price: 3890,
        original_price: 4650,
        stock: 11,
        rating: 4.8,
        review_count: 5,
        images: ["/images/prod-spotlight.jpg", "/images/prod-mcb.jpg"],
        specs: { "Configuration": "12-Way SPN Double Door", "Protection": "IP43 Dust & Splash Resistant", "Busbar": "100A Insulated Copper", "Mounting": "Flush / Surface Compatible", "Material": "1.2mm Powder-Coated CRCA Steel", "Color": "Graphite Matte" },
        features: ["Pre-wired neutral and earth links", "Detachable frame for plastering", "Concealed magnetic catch latch", "Ample cable routing clearance"],
        warranty: "5 Years Enclosure Warranty (Demo)",
        is_featured: 0, is_best_seller: 0, is_new_arrival: 0, is_trending: 0, is_special_offer: 0,
      },
      {
        sku: "ME-IND-010",
        name: "Heavy-Duty 4 sq.mm Armoured Industrial Copper Cable",
        slug: "heavy-duty-4-sqmm-armoured-industrial-cable",
        brand: "Siemens",
        category_slug: "industrial-electrical",
        short_description: "XLPE insulated multi-core heavy copper cable for industrial panels and machinery.",
        description: "Designed for demanding manufacturing floors, HVAC plants, and underground riser runs, featuring superior short-circuit withstand capacity and reinforced outer sheathing.",
        price: 7890,
        original_price: 9450,
        stock: 7,
        rating: 4.9,
        review_count: 6,
        images: ["/images/prod-industrial.jpg", "/images/prod-wires.jpg"],
        specs: { "Cross Section": "4.0 sq.mm (3 Core)", "Length": "50 Meters Drum", "Insulation": "Cross-Linked Polyethylene (XLPE)", "Armouring": "Galvanized Steel Strip", "Voltage Rating": "1100V Heavy Duty", "Max Conductor Temp": "90°C Continuous" },
        features: ["High mechanical crush resistance", "Oil, UV & chemical resistant jacket", "Low dielectric loss", "Engineered for continuous industrial duty"],
        warranty: "5 Years Performance Warranty (Demo)",
        is_featured: 0, is_best_seller: 0, is_new_arrival: 0, is_trending: 1, is_special_offer: 1,
      },
      {
        sku: "ME-TL-011",
        name: "Precision VDE Insulated Electrician Calibration Kit",
        slug: "precision-vde-insulated-electrician-kit",
        brand: "Finolex",
        category_slug: "tools-equipment",
        short_description: "1000V rated insulated driver, crimper, and non-contact voltage detector set.",
        description: "Essential toolkit curated for professional electrical contractors and facility engineers. Ergonomic anti-slip handles and individually tested 1000V insulation for confident live-panel inspection.",
        price: 2450,
        original_price: 3190,
        stock: 31,
        rating: 4.7,
        review_count: 5,
        images: ["/images/prod-track.jpg", "/images/prod-accessories.jpg"],
        specs: { "Voltage Rating": "1000V AC VDE Certified", "Pieces": "8 Essential Instruments", "Steel Grade": "Chrome-Vanadium Alloy", "Case": "Hard-Shell Matte Charcoal Organizer", "Weight": "1.4 kg", "Includes": "Non-Contact Tester & Wire Stripper" },
        features: ["Individually dielectric tested", "Magnetic hardened precision tips", "Compact hard-shell carry case", "Suitable for residential & industrial sites"],
        warranty: "2 Years Tool Warranty (Demo)",
        is_featured: 0, is_best_seller: 0, is_new_arrival: 1, is_trending: 0, is_special_offer: 0,
      },
      {
        sku: "ME-LED-012",
        name: "Solstice Brass Surface Cylinder Spotlight 12W",
        slug: "solstice-brass-surface-cylinder-spotlight",
        brand: "Maheshwari Atelier",
        category_slug: "led-lights",
        short_description: "Minimalist cylindrical ceiling spotlight with precision-milled brushed gold aperture.",
        description: "Ideal for concrete soffits, dining counters, and art walls where recessed mounting isn't possible. Delivers gallery-grade color fidelity with zero visible fasteners.",
        price: 2150,
        original_price: 2750,
        stock: 23,
        rating: 4.9,
        review_count: 8,
        images: ["/images/prod-downlight.jpg", "/images/prod-led.jpg", "/images/hero-electrical.jpg"],
        specs: { "Wattage": "12W High-CRI COB", "Lumens": "1080 lm", "Color Temp": "2700K / 3000K Warm", "Body Finish": "Matte Black / Solid Brass Ring", "Protection": "IP44 Damp Rated", "Dimensions": "Ø 72mm x H 96mm" },
        features: ["Twist-lock concealed ceiling base", "High-contrast deep gold inner baffle", "50,000-hour thermal-managed LED", "Zero UV or IR emission"],
        warranty: "5 Years Luminaire Warranty (Demo)",
        is_featured: 1, is_best_seller: 0, is_new_arrival: 1, is_trending: 1, is_special_offer: 0,
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        sku, name, slug, brand, category_slug, short_description, description,
        price, original_price, discount_percent, stock, rating, review_count,
        images_json, specs_json, features_json, warranty,
        is_featured, is_best_seller, is_new_arrival, is_trending, is_special_offer, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    for (const p of products) {
      const discount = Math.max(0, Math.round(((p.original_price - p.price) / p.original_price) * 100));
      insertProd.run(
        p.sku,
        p.name,
        p.slug,
        p.brand,
        p.category_slug,
        p.short_description,
        p.description,
        p.price,
        p.original_price,
        discount,
        p.stock,
        p.rating,
        p.review_count,
        JSON.stringify(p.images),
        JSON.stringify(p.specs),
        JSON.stringify(p.features),
        p.warranty,
        p.is_featured,
        p.is_best_seller,
        p.is_new_arrival,
        p.is_trending,
        p.is_special_offer
      );
    }
  }

  const revCount = (db.prepare("SELECT COUNT(*) as c FROM reviews").get() as { c: number }).c;
  if (revCount === 0) {
    const firstProducts = db.prepare("SELECT id FROM products ORDER BY id ASC LIMIT 6").all() as { id: number }[];
    if (firstProducts.length >= 4) {
      const insertRev = db.prepare(`
        INSERT INTO reviews (product_id, author_name, rating, comment, is_verified, is_demo, is_approved)
        VALUES (?, ?, ?, ?, 1, 1, 1)
      `);
      insertRev.run(
        firstProducts[0].id,
        "Demo Reviewer — Architect Studio",
        5,
        "Sample review: The matte obsidian glass faceplate and subtle gold trim integrate effortlessly into minimalist stone and lime-wash walls."
      );
      insertRev.run(
        firstProducts[1].id,
        "Demo Reviewer — Lighting Designer",
        5,
        "Sample review: Crisp warm 3000K beam with zero ceiling glare. The deep brushed brass baffle makes interiors feel genuinely architectural."
      );
      insertRev.run(
        firstProducts[2].id,
        "Demo Reviewer — Electrical Contractor",
        5,
        "Sample review: Smooth insulation sheath glides easily through bends and the copper strands are clean and consistent across the coil."
      );
      insertRev.run(
        firstProducts[3].id,
        "Demo Reviewer — Homeowner",
        5,
        "Sample review: Remarkably quiet at full speed and the matte charcoal blades with gold hub ring look like a bespoke ceiling sculpture."
      );
    }
  }

  const couponCount = (db.prepare("SELECT COUNT(*) as c FROM coupons").get() as { c: number }).c;
  if (couponCount === 0) {
    const insertCoupon = db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount, is_active, usage_limit)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    insertCoupon.run("MAHESHWARI10", "percent", 10, 2000, 1500, 500);
    insertCoupon.run("POWER500", "fixed", 500, 4000, 500, 200);
    insertCoupon.run("WELCOME15", "percent", 15, 1500, 1000, 300);
  }

  const orderCount = (db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number }).c;
  if (orderCount === 0) {
    const sampleUser = db.prepare("SELECT id FROM users WHERE role='customer' LIMIT 1").get() as { id: number } | undefined;
    const p1 = db.prepare("SELECT * FROM products LIMIT 1").get() as { id: number; sku: string; name: string; slug: string; brand: string; images_json: string; price: number } | undefined;
    const p2 = db.prepare("SELECT * FROM products LIMIT 1 OFFSET 1").get() as typeof p1;
    if (p1 && p2) {
      const insertOrder = db.prepare(`
        INSERT INTO orders (
          id, user_id, customer_name, customer_email, customer_phone,
          address_json, items_json, subtotal, discount, coupon_code, shipping_fee, total,
          payment_method, payment_status, status, status_history_json, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const now = new Date();
      const dMinus = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

      insertOrder.run(
        "ME-DEMO-1001",
        sampleUser?.id ?? null,
        "Demo Customer",
        "customer@maheshwarielectricals.example",
        "+91 98000 11111",
        JSON.stringify({ house_no: "42B", street: "MG Road, Demo District", city: "Jaipur", state: "Rajasthan", pincode: "302001" }),
        JSON.stringify([
          { product_id: p1.id, sku: p1.sku, name: p1.name, slug: p1.slug, brand: p1.brand, image: JSON.parse(p1.images_json)[0], price: p1.price, quantity: 2 },
        ]),
        p1.price * 2,
        0,
        null,
        0,
        p1.price * 2,
        "cod",
        "pending",
        "Shipped",
        JSON.stringify([
          { status: "Order Placed", note: "Demo sample order placed.", timestamp: dMinus(4) },
          { status: "Order Confirmed", note: "Verified by warehouse team.", timestamp: dMinus(3) },
          { status: "Processing", note: "Packed in protective transit box.", timestamp: dMinus(2) },
          { status: "Shipped", note: "Handed over to courier partner.", timestamp: dMinus(1) },
        ]),
        "Sample seeded order for tracking demonstration.",
        dMinus(4)
      );

      insertOrder.run(
        "ME-DEMO-1002",
        sampleUser?.id ?? null,
        "Demo Customer",
        "customer@maheshwarielectricals.example",
        "+91 98000 11111",
        JSON.stringify({ house_no: "18", street: "Civil Lines, Demo Sector", city: "Mumbai", state: "Maharashtra", pincode: "400001" }),
        JSON.stringify([
          { product_id: p2.id, sku: p2.sku, name: p2.name, slug: p2.slug, brand: p2.brand, image: JSON.parse(p2.images_json)[0], price: p2.price, quantity: 3 },
        ]),
        p2.price * 3,
        495,
        "MAHESHWARI10",
        0,
        p2.price * 3 - 495,
        "cod",
        "paid",
        "Delivered",
        JSON.stringify([
          { status: "Order Placed", note: "Demo sample order placed.", timestamp: dMinus(9) },
          { status: "Order Confirmed", note: "Confirmed.", timestamp: dMinus(8) },
          { status: "Processing", note: "Dispatched from depot.", timestamp: dMinus(7) },
          { status: "Shipped", note: "In transit.", timestamp: dMinus(5) },
          { status: "Out for Delivery", note: "Out with local executive.", timestamp: dMinus(3) },
          { status: "Delivered", note: "Delivered safely.", timestamp: dMinus(3) },
        ]),
        "Completed demo order for analytics preview.",
        dMinus(9)
      );
    }
  }

  const bannerCount = (db.prepare("SELECT COUNT(*) as c FROM banners").get() as { c: number }).c;
  if (bannerCount === 0) {
    db.prepare(
      "INSERT INTO banners (title, subtitle, cta_text, cta_href, image, is_active, display_order) VALUES (?, ?, ?, ?, ?, 1, 1)"
    ).run(
      "UPGRADE YOUR ELECTRICAL EXPERIENCE",
      "Architectural switchgear, precision LED luminaires, and intelligent climate control curated for modern interiors.",
      "EXPLORE COLLECTION",
      "/shop",
      "/images/promo-banner.jpg"
    );
  }

  const settingsCount = (db.prepare("SELECT COUNT(*) as c FROM site_settings").get() as { c: number }).c;
  if (settingsCount === 0) {
    const insertSetting = db.prepare("INSERT INTO site_settings (key, value) VALUES (?, ?)");
    insertSetting.run("brand_name", "MAHESHWARI ELECTRICALS");
    insertSetting.run("contact_email", "support@maheshwarielectricals.example");
    insertSetting.run("contact_phone", "+91 98000 00000");
    insertSetting.run("whatsapp_number", "919800000000");
    insertSetting.run("address", "Showroom No. 12, Main Market Road, Your City, State - 000000 (Editable Placeholder)");
    insertSetting.run("business_hours", "Mon – Sat: 9:30 AM – 8:00 PM IST");
    insertSetting.run("free_shipping_threshold", "2999");
    insertSetting.run("standard_shipping_fee", "149");
    insertSetting.run("announcement_messages", JSON.stringify([
      "Premium Electrical Products",
      "Quality You Can Trust",
      "Secure Online Shopping",
      "Special Offers Available — Use code MAHESHWARI10",
    ]));
  }
}

export function getDb(): Database.Database {
  if (!global.__maheshwariDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    initSchema(db);
    seedDatabase(db);
    global.__maheshwariDb = db;
  }
  return global.__maheshwariDb;
}
