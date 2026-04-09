/* ============================================
   WanderAI – script.js
   Main JavaScript: planner logic, weather API,
   itinerary generation, and UI interactions
   ============================================ */

// ==============================================
// 🔑 PASTE YOUR OPENWEATHER API KEY HERE
// Get one free at: https://openweathermap.org/api
// ==============================================
const WEATHER_API_KEY = "cd479e8194e3b3f589d5d86e02afd2bd"; // <-- Replace this

const WEATHER_API_BASE = "https://api.openweathermap.org/data/2.5/weather";

// ===================================================
// HOME PAGE – Animate feature cards on scroll
// ===================================================
function initHomeAnimations() {
    // Intersection Observer to trigger card animations on scroll
    const cards = document.querySelectorAll(".feature-card");
    if (!cards.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = "1";
                    entry.target.style.transform = "translateY(0)";
                }
            });
        },
        { threshold: 0.1 }
    );

    cards.forEach((card, i) => {
        card.style.opacity = "0";
        card.style.transform = "translateY(30px)";
        card.style.transition = `opacity 0.6s ease ${i * 0.1}s, transform 0.6s ease ${i * 0.1}s`;
        observer.observe(card);
    });
}

// ===================================================
// PLANNER PAGE – All interaction logic
// ===================================================

// Set city from quick pick buttons
function setCity(name) {
    const input = document.getElementById("city-input");
    if (!input) return;
    input.value = name;
    input.focus();
    // Animate the input
    input.style.borderColor = "var(--primary)";
    setTimeout(() => {
        input.style.borderColor = "";
    }, 800);
}

// Duration selector
function initDurationSelector() {
    const btns = document.querySelectorAll(".duration-btn");
    const input = document.getElementById("duration-input");
    if (!btns.length) return;

    btns.forEach((btn) => {
        btn.addEventListener("click", () => {
            btns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            if (input) input.value = btn.dataset.days;
        });
    });
}

// Interest toggle
function initInterestToggle() {
    const btns = document.querySelectorAll(".interest-btn");
    if (!btns.length) return;

    btns.forEach((btn) => {
        btn.addEventListener("click", () => {
            btn.classList.toggle("selected");
        });
    });
}

// Budget card style
function initBudgetCards() {
    const cards = document.querySelectorAll(".budget-card");
    if (!cards.length) return;

    cards.forEach((card) => {
        const radio = card.querySelector("input[type='radio']");
        card.addEventListener("click", () => {
            cards.forEach((c) => c.classList.remove("selected"));
            card.classList.add("selected");
            if (radio) radio.checked = true;
        });
        // Set initial selected state
        if (radio && radio.checked) card.classList.add("selected");
    });
}

// Collect form data and navigate to result page
function submitPlan() {
    const city = document.getElementById("city-input")?.value.trim();
    const duration = document.getElementById("duration-input")?.value || "2";
    const budget = document.querySelector("input[name='budget']:checked")?.value || "mid";
    const selectedInterests = Array.from(
        document.querySelectorAll(".interest-btn.selected")
    ).map((b) => b.dataset.interest);

    const errorEl = document.getElementById("error-msg");
    const errorText = document.getElementById("error-text");

    // Validation
    if (!city) {
        errorText.textContent = "Please enter a destination city.";
        errorEl.classList.add("show");
        document.getElementById("city-input").focus();
        return;
    }

    if (selectedInterests.length === 0) {
        errorText.textContent = "Please select at least one interest.";
        errorEl.classList.add("show");
        return;
    }

    errorEl.classList.remove("show");

    // Show loading state on button
    document.getElementById("btn-text").classList.add("hidden");
    document.getElementById("btn-loader").classList.remove("hidden");
    document.getElementById("plan-btn").disabled = true;

    // Save to sessionStorage and navigate
    const tripData = { city, duration, budget, interests: selectedInterests };
    sessionStorage.setItem("tripData", JSON.stringify(tripData));

    setTimeout(() => {
        window.location.href = "result.html";
    }, 600);
}

// ===================================================
// RESULT PAGE – Weather fetch + itinerary generation
// ===================================================

// Weather condition → icon + category
function getWeatherInfo(weatherCode, description) {
    const code = parseInt(weatherCode);
    if (code >= 200 && code < 300) return { icon: "⛈️", type: "stormy", label: "Thunderstorm" };
    if (code >= 300 && code < 400) return { icon: "🌦️", type: "rainy", label: "Drizzle" };
    if (code >= 500 && code < 600) return { icon: "🌧️", type: "rainy", label: "Rainy" };
    if (code >= 600 && code < 700) return { icon: "❄️", type: "cold", label: "Snowy" };
    if (code >= 700 && code < 800) return { icon: "🌫️", type: "foggy", label: "Foggy" };
    if (code === 800) return { icon: "☀️", type: "sunny", label: "Clear & Sunny" };
    if (code === 801 || code === 802) return { icon: "⛅", type: "partly_cloudy", label: "Partly Cloudy" };
    if (code >= 803) return { icon: "☁️", type: "cloudy", label: "Cloudy" };
    return { icon: "🌡️", type: "moderate", label: "Mild Weather" };
}

// Weather tip based on condition
function getWeatherTip(weatherType) {
    const tips = {
        sunny: "Perfect weather for outdoor sightseeing! ☀️ Don't forget sunscreen and stay hydrated.",
        partly_cloudy: "Great conditions for exploring! Comfortable temperatures with some shade.",
        cloudy: "Good walking weather — no harsh sun. Layers might help in the evening.",
        rainy: "It's raining! We've swapped outdoor spots for cozy cafés, indoor markets, and covered attractions.",
        stormy: "Heavy weather expected — your itinerary focuses on indoor gems like museums, galleries, and local restaurants.",
        cold: "Bundle up! Indoor heating and warm local cuisine will be your best friends.",
        foggy: "Moody and atmospheric! Great for photography. Some attractions may have limited views.",
        moderate: "Pleasant conditions for most activities. A light jacket for the evening is recommended.",
    };
    return tips[weatherType] || tips.moderate;
}

// ─────────────────────────────────────────────
// BIG ITINERARY DATABASE
// Keyed by interest, split into indoor/outdoor
// ─────────────────────────────────────────────
const ITINERARY_DATA = {
    beach: {
        outdoor: [
            {
                name: "Sunrise Beach Walk",
                desc: "Start your morning with a peaceful stroll along the shoreline as the sun rises.",
                tags: ["🌅 Scenic", "🚶 Free"],
            },
            {
                name: "Snorkeling & Water Sports",
                desc: "Dive into crystal-clear waters and try snorkeling, kayaking, or paddleboarding.",
                tags: ["🤿 Adventure", "💰 Paid"],
            },
            {
                name: "Beachside Seafood Lunch",
                desc: "Fresh catch of the day at a popular beachside shack — must-try local flavors.",
                tags: ["🦞 Seafood", "🍽️ Lunch"],
            },
        ],
        indoor: [
            {
                name: "Maritime Museum",
                desc: "Explore the city's oceanic history, shipwrecks, and underwater photography exhibits.",
                tags: ["🏛️ Museum", "🎫 Entry Fee"],
            },
            {
                name: "Seafood Cooking Class",
                desc: "Learn to cook local coastal recipes in a fun, hands-on kitchen workshop.",
                tags: ["👨‍🍳 Workshop", "🍤 Foodie"],
            },
            {
                name: "Aquarium Visit",
                desc: "Marvel at marine life without getting wet — perfect for a rainy afternoon.",
                tags: ["🐠 Family", "🎫 Ticketed"],
            },
        ],
    },
    temples: {
        outdoor: [
            {
                name: "Ancient Temple Complex",
                desc: "Visit centuries-old temples at sunrise for the most serene atmosphere.",
                tags: ["🙏 Spiritual", "📸 Photogenic"],
            },
            {
                name: "Sacred River Ghats",
                desc: "Walk along the riverside ghats and witness traditional ceremonies.",
                tags: ["🌊 Scenic", "🕌 Cultural"],
            },
            {
                name: "Hilltop Shrine Trek",
                desc: "Hike to a revered hilltop temple with panoramic views of the city.",
                tags: ["🥾 Trek", "🌄 Views"],
            },
        ],
        indoor: [
            {
                name: "Religious Art Gallery",
                desc: "Stunning collection of ancient sculptures, manuscripts, and devotional art.",
                tags: ["🖼️ Art", "🏛️ Indoor"],
            },
            {
                name: "Temple Documentary Screening",
                desc: "A curated film and audio-visual experience about the region's spiritual heritage.",
                tags: ["🎬 Educational", "🆓 Often Free"],
            },
            {
                name: "Traditional Incense Workshop",
                desc: "Learn the art of making aromatic incense sticks used in local temples.",
                tags: ["🪔 Craft", "🛍️ Souvenir"],
            },
        ],
    },
    food: {
        outdoor: [
            {
                name: "Morning Street Food Tour",
                desc: "Follow a local guide through bustling streets sampling the best breakfast bites.",
                tags: ["🥘 Street Food", "🧑‍🍳 Guided"],
            },
            {
                name: "Spice Market Wander",
                desc: "Stroll through aromatic spice bazaars and taste-test local condiments.",
                tags: ["🌶️ Spices", "🛒 Market"],
            },
            {
                name: "Rooftop Dinner Experience",
                desc: "Dine under the stars at a rooftop restaurant serving local delicacies.",
                tags: ["🌃 Nighttime", "🍽️ Fine Dining"],
            },
        ],
        indoor: [
            {
                name: "Traditional Cooking Class",
                desc: "Master local recipes in a cozy kitchen — bring your apron and appetite!",
                tags: ["👨‍🍳 Hands-on", "🎓 Learn"],
            },
            {
                name: "Heritage Restaurant Lunch",
                desc: "Eat at a family-run restaurant serving recipes passed down for generations.",
                tags: ["🏠 Authentic", "💵 Mid-price"],
            },
            {
                name: "Dessert & Chai Café Crawl",
                desc: "Sample local sweets, pastries, and tea varieties across three beloved cafés.",
                tags: ["🍮 Desserts", "☕ Café"],
            },
        ],
    },
    shopping: {
        outdoor: [
            {
                name: "Flea Market Morning",
                desc: "Bargain hunt through stalls of antiques, crafts, clothes, and local art.",
                tags: ["🛒 Bargain", "🎨 Handmade"],
            },
            {
                name: "Artisan Craft Village",
                desc: "Browse open-air workshops where artisans demonstrate and sell their crafts.",
                tags: ["🧵 Crafts", "🛍️ Unique"],
            },
        ],
        indoor: [
            {
                name: "Local Design Mall",
                desc: "Curated boutiques featuring local fashion designers and sustainable brands.",
                tags: ["👗 Fashion", "🏬 Indoor"],
            },
            {
                name: "Souvenir & Gift Shop Row",
                desc: "Find the best quality keepsakes, local art, and gifts to bring back home.",
                tags: ["🎁 Gifts", "💳 All Budgets"],
            },
            {
                name: "Underground Night Market",
                desc: "An indoor night bazaar with street food, live music, and handcraft vendors.",
                tags: ["🎶 Music", "🌙 Evening"],
            },
        ],
    },
    museums: {
        outdoor: [
            {
                name: "Open-Air Heritage Walk",
                desc: "A guided walk through the historic quarter with architectural stories at every turn.",
                tags: ["🏛️ Heritage", "🚶 Guided"],
            },
        ],
        indoor: [
            {
                name: "National History Museum",
                desc: "Explore prehistoric artifacts, colonial history, and contemporary achievements.",
                tags: ["🦴 History", "🏛️ Museum"],
            },
            {
                name: "Modern Art Gallery",
                desc: "Rotating exhibitions of local and international contemporary artists.",
                tags: ["🖼️ Art", "📸 No-Flash"],
            },
            {
                name: "Science & Technology Center",
                desc: "Interactive exhibits on innovation — perfect for curious minds of all ages.",
                tags: ["🔬 Science", "👨‍👩‍👧 Family"],
            },
        ],
    },
    nightlife: {
        outdoor: [
            {
                name: "Night Food Street",
                desc: "After dark, the streets transform with sizzling grills and lively vendors.",
                tags: ["🍢 Food", "🌃 Night"],
            },
        ],
        indoor: [
            {
                name: "Live Jazz & Blues Bar",
                desc: "Settle into a plush seat and enjoy live performances from local bands.",
                tags: ["🎷 Live Music", "🍸 Drinks"],
            },
            {
                name: "Rooftop Cocktail Lounge",
                desc: "Sip craft cocktails while taking in glittering skyline views from above.",
                tags: ["🍹 Cocktails", "🌆 Views"],
            },
            {
                name: "Cultural Dance Performance",
                desc: "A theatrical evening of traditional dance, costumes, and live folk music.",
                tags: ["💃 Performance", "🎭 Cultural"],
            },
        ],
    },
    nature: {
        outdoor: [
            {
                name: "Botanical Garden Walk",
                desc: "Wander through expansive gardens with exotic flora, ponds, and wildlife.",
                tags: ["🌺 Gardens", "🦋 Wildlife"],
            },
            {
                name: "Sunrise Viewpoint Hike",
                desc: "An early morning hike to a scenic overlook — worth every step.",
                tags: ["🌄 Sunrise", "🥾 Moderate"],
            },
            {
                name: "Waterfall Day Trip",
                desc: "Journey to a nearby waterfall for swimming, picnics, and nature photography.",
                tags: ["💦 Waterfall", "🏊 Swimming"],
            },
        ],
        indoor: [
            {
                name: "Natural History Exhibit",
                desc: "Explore geology, ecosystems, and biodiversity of the region in an engaging museum.",
                tags: ["🌿 Ecology", "🏛️ Indoor"],
            },
            {
                name: "Herbalism & Wellness Workshop",
                desc: "Learn about medicinal plants and herbal teas used in traditional local medicine.",
                tags: ["🍵 Wellness", "🌱 Workshop"],
            },
        ],
    },
    adventure: {
        outdoor: [
            {
                name: "Rock Climbing Session",
                desc: "Try beginner or advanced routes at a local outdoor climbing spot with guides.",
                tags: ["🧗 Climb", "⚡ Thrilling"],
            },
            {
                name: "Cycling Tour",
                desc: "Rent bikes and explore the city's hidden neighborhoods and scenic outskirts.",
                tags: ["🚴 Cycling", "🗺️ Explore"],
            },
        ],
        indoor: [
            {
                name: "Indoor Bouldering Wall",
                desc: "Test your strength and problem-solving on indoor climbing walls — no experience needed.",
                tags: ["🧗 Indoor", "💪 Active"],
            },
            {
                name: "Escape Room Challenge",
                desc: "Solve puzzles and work as a team to break out before time runs out!",
                tags: ["🔐 Puzzle", "👥 Group"],
            },
        ],
    },
    art: {
        outdoor: [
            {
                name: "Street Art & Mural Walk",
                desc: "Discover vibrant murals and graffiti art that tell the city's story on every wall.",
                tags: ["🎨 Street Art", "📸 Photos"],
            },
            {
                name: "Open-Air Sculpture Park",
                desc: "A sprawling park dotted with monumental sculptures from local and global artists.",
                tags: ["🗿 Sculpture", "🌳 Park"],
            },
        ],
        indoor: [
            {
                name: "Contemporary Art Gallery",
                desc: "Challenging, beautiful, and provocative works from today's leading artists.",
                tags: ["🖼️ Art", "🎟️ Free Entry"],
            },
            {
                name: "Pottery & Ceramic Workshop",
                desc: "Get your hands dirty and create something beautiful to take home.",
                tags: ["🏺 Crafts", "🖐️ Hands-on"],
            },
        ],
    },
    photography: {
        outdoor: [
            {
                name: "Golden Hour Photo Walk",
                desc: "Chase the perfect light at the city's most photogenic spots at dawn or dusk.",
                tags: ["📸 Photography", "🌅 Golden Hour"],
            },
            {
                name: "Architecture Photography Tour",
                desc: "Capture stunning facades, doorways, and skylines with a photo-walk guide.",
                tags: ["🏛️ Architecture", "🎞️ Tutorial"],
            },
        ],
        indoor: [
            {
                name: "Photography Exhibition",
                desc: "World-class photographic art from documentary to fine art, all under one roof.",
                tags: ["🖼️ Exhibition", "📷 Inspiration"],
            },
            {
                name: "Film Development Workshop",
                desc: "Try your hand at developing analog film in a retro darkroom experience.",
                tags: ["🎞️ Analog", "🖤 Darkroom"],
            },
        ],
    },
};

// Default activities when no matching interest
const DEFAULT_ACTIVITIES = {
    outdoor: [
        { name: "City Sightseeing Walk", desc: "Explore iconic landmarks, squares, and parks on foot.", tags: ["🗺️ Explore", "🚶 Free"] },
        { name: "Local Park Picnic", desc: "Grab street food and relax at the city's favorite green space.", tags: ["🌳 Park", "🧺 Picnic"] },
    ],
    indoor: [
        { name: "Local Café Hopping", desc: "Discover the city's best coffee culture, pastries, and people-watching.", tags: ["☕ Café", "🍰 Pastries"] },
        { name: "City History Museum", desc: "A great way to understand the local culture regardless of weather.", tags: ["🏛️ Museum", "🎟️ Entry Fee"] },
    ],
};

// Times of day for itinerary slots
const TIME_SLOTS = ["Morning", "Mid-Morning", "Lunch", "Afternoon", "Evening", "Night"];
const TIME_EMOJIS = { Morning: "🌅", "Mid-Morning": "☀️", Lunch: "🍽️", Afternoon: "🌤️", Evening: "🌆", Night: "🌙" };

// Build one day's activities based on weather + interests
function buildDayActivities(dayNum, weatherType, interests, budget) {
    const isOutdoor = !["rainy", "stormy"].includes(weatherType);
    const activities = [];

    // Gather activities from selected interests
    const pool = [];
    interests.forEach((interest) => {
        const data = ITINERARY_DATA[interest];
        if (data) {
            const list = isOutdoor ? data.outdoor : data.indoor;
            list.forEach((a) => pool.push(a));
        }
    });

    // Fill pool with defaults if empty
    if (pool.length === 0) {
        const def = isOutdoor ? DEFAULT_ACTIVITIES.outdoor : DEFAULT_ACTIVITIES.indoor;
        def.forEach((a) => pool.push(a));
    }

    // Shuffle and pick up to 4 unique activities per day
    const shuffled = pool.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(4, shuffled.length));

    // Assign time slots
    const slots = [TIME_SLOTS[0], TIME_SLOTS[2], TIME_SLOTS[3], TIME_SLOTS[5]]; // Morning, Lunch, Afternoon, Night
    selected.forEach((activity, i) => {
        activities.push({
            time: slots[i] || "Daytime",
            emoji: TIME_EMOJIS[slots[i]] || "🕐",
            ...activity,
        });
    });

    // Add budget-aware meal suggestions
    const mealsByBudget = {
        budget: { name: "Street Food Dinner", desc: "Grab a filling local meal from the famous street food stalls — authentic and cheap!", tags: ["🍢 Street Food", "💵 Budget"] },
        mid: { name: "Popular Local Restaurant", desc: "A well-reviewed mid-range restaurant for a satisfying dinner with local flavor.", tags: ["🍛 Local Cuisine", "⭐ Rated"] },
        luxury: { name: "Fine Dining Experience", desc: "Indulge at the city's top-rated restaurant — reserve a table in advance.", tags: ["🍷 Fine Dining", "💎 Luxury"] },
    };

    activities.push({
        time: "Evening",
        emoji: TIME_EMOJIS["Evening"],
        ...mealsByBudget[budget],
    });

    return activities;
}

// Generate full itinerary HTML
function renderItinerary(days, weatherType, interests, budget) {
    const container = document.getElementById("days-container");
    if (!container) return;
    container.innerHTML = "";

    for (let d = 1; d <= days; d++) {
        const activities = buildDayActivities(d, weatherType, interests, budget);

        const block = document.createElement("div");
        block.className = "day-block";
        block.style.animationDelay = `${(d - 1) * 0.15}s`;

        const weatherLabel = ["rainy", "stormy"].includes(weatherType)
            ? "🏠 Indoor Focus"
            : "🌤️ Outdoor Focus";

        block.innerHTML = `
      <div class="day-header">
        <div class="day-title">📅 Day ${d}</div>
        <span class="day-badge">${weatherLabel}</span>
      </div>
      <div class="activities-list">
        ${activities
                .map(
                    (a) => `
          <div class="activity-item">
            <div class="activity-time">${a.emoji} ${a.time}</div>
            <div class="activity-content">
              <div class="activity-name">${a.name}</div>
              <div class="activity-desc">${a.desc}</div>
              <div class="activity-tags">
                ${a.tags.map((t) => `<span class="activity-tag">${t}</span>`).join("")}
              </div>
            </div>
          </div>
        `
                )
                .join("")}
      </div>
    `;

        container.appendChild(block);
    }
}

// Main result page initializer
async function initResultPage() {
    // Get stored trip data
    const raw = sessionStorage.getItem("tripData");
    if (!raw) {
        window.location.href = "planner.html";
        return;
    }

    const tripData = JSON.parse(raw);
    const { city, duration, budget, interests } = tripData;

    // Show loading overlay with animated steps
    const overlay = document.getElementById("loading-overlay");
    const bar = document.getElementById("loading-bar");
    const ls1 = document.getElementById("ls-1");
    const ls2 = document.getElementById("ls-2");
    const ls3 = document.getElementById("ls-3");

    // Animate loading bar
    setTimeout(() => { bar.style.width = "30%"; ls1.classList.add("active"); }, 300);
    setTimeout(() => { bar.style.width = "60%"; ls2.classList.add("active"); }, 1000);
    setTimeout(() => { bar.style.width = "85%"; ls3.classList.add("active"); }, 1800);

    try {
        // Fetch weather
        const url = `${WEATHER_API_BASE}?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`City not found (status ${response.status})`);
        }

        const weatherData = await response.json();

        // Complete loading animation
        bar.style.width = "100%";
        await sleep(400);

        // Hide overlay, show content
        overlay.classList.add("hidden");
        document.getElementById("results-content").classList.remove("hidden");

        // ── Fill weather data ──
        const wCode = weatherData.weather[0].id;
        const wDesc = weatherData.weather[0].description;
        const wInfo = getWeatherInfo(wCode, wDesc);
        const tempC = Math.round(weatherData.main.temp);
        const humidity = weatherData.main.humidity;
        const windKph = Math.round(weatherData.wind.speed * 3.6);

        // Header
        document.getElementById("weather-badge").textContent = `${wInfo.icon} ${wInfo.label}`;
        document.getElementById("trip-city").textContent = weatherData.name || city;
        document.getElementById("meta-duration").textContent = `📅 ${duration} Day${duration > 1 ? "s" : ""}`;
        document.getElementById("meta-budget").textContent = `💰 ${budget.charAt(0).toUpperCase() + budget.slice(1)}-Range`;
        document.getElementById("meta-weather").textContent = `🌡️ ${tempC}°C`;

        // Weather banner
        document.getElementById("w-icon").textContent = wInfo.icon;
        document.getElementById("w-city-name").textContent = weatherData.name || city;
        document.getElementById("w-desc").textContent = wDesc;
        document.getElementById("w-temp").textContent = `${tempC}°C`;
        document.getElementById("w-humidity").textContent = `Humidity: ${humidity}%`;
        document.getElementById("w-wind").textContent = `Wind: ${windKph} km/h`;
        document.getElementById("weather-tip").textContent = getWeatherTip(wInfo.type);

        // ── Render itinerary ──
        renderItinerary(parseInt(duration), wInfo.type, interests, budget);

        // ── Map ──
        const mapLabel = document.getElementById("map-city-label");
        const mapLink = document.getElementById("map-link");
        const mapIframe = document.getElementById("map-iframe");

        mapLabel.textContent = `Explore ${weatherData.name || city} on the map`;
        mapLink.href = `https://www.google.com/maps/search/${encodeURIComponent(city)}`;

        // Embed Google Maps (no API key needed for basic embed)
        const lat = weatherData.coord.lat;
        const lon = weatherData.coord.lon;
        mapIframe.src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.05},${lat - 0.05},${lon + 0.05},${lat + 0.05}&layer=mapnik&marker=${lat},${lon}`;

        // Hide map overlay once iframe loads
        mapIframe.addEventListener("load", () => {
            const mapOverlay = document.querySelector(".map-overlay-info");
            if (mapOverlay) mapOverlay.style.display = "none";
        });

    } catch (err) {
        // Handle errors
        bar.style.width = "100%";
        await sleep(300);
        overlay.classList.add("hidden");
        document.getElementById("error-state").classList.remove("hidden");

        const errMsg = document.getElementById("error-state-msg");
        if (err.message.includes("City not found") || err.message.includes("404")) {
            errMsg.textContent = `We couldn't find weather data for "${city}". Please check the city name and try again.`;
        } else if (err.message.includes("401") || err.message.includes("Invalid")) {
            errMsg.textContent = "Invalid API key. Please add your OpenWeather API key in script.js.";
        } else if (WEATHER_API_KEY === "YOUR_API_KEY_HERE") {
            errMsg.textContent = "⚠️ No API key found. Open script.js and paste your OpenWeather API key at the top of the file.";
        } else {
            errMsg.textContent = `Something went wrong: ${err.message}. Check your internet connection and try again.`;
        }

        console.error("Weather API error:", err);
    }
}

// Small utility: async sleep
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// ===================================================
// ROUTER – detect which page we're on and initialize
// ===================================================
document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.className;

    if (page.includes("home-page")) {
        initHomeAnimations();
    }

    if (page.includes("planner-page")) {
        initDurationSelector();
        initInterestToggle();
        initBudgetCards();
    }

    if (page.includes("result-page")) {
        initResultPage();
    }
});

async function fetchWeather(city) {
    try {
        const response = await fetch(
            `${WEATHER_API_BASE}?q=${city}&appid=${WEATHER_API_KEY}&units=metric`
        );

        const data = await response.json();
        return data;
    } catch (error) {
        console.log("Weather fetch error:", error);
    }
}

async function loadResult() {
    const tripData = JSON.parse(sessionStorage.getItem("tripData"));

    if (!tripData) return;

    const city = tripData.city;

    try {
        const weatherData = await fetchWeather(city);

        const weather = weatherData.weather[0];
        const main = weatherData.main;
        const wind = weatherData.wind;

        // Update UI
        document.getElementById("trip-city").textContent = city;
        document.getElementById("w-city-name").textContent = city;
        document.getElementById("w-desc").textContent = weather.description;
        document.getElementById("w-temp").textContent = Math.round(main.temp) + "°C";
        document.getElementById("w-humidity").textContent = "Humidity: " + main.humidity + "%";
        document.getElementById("w-wind").textContent = "Wind: " + wind.speed + " km/h";

        // Hide loading, show result
        document.getElementById("loading-overlay").style.display = "none";
        document.getElementById("results-content").classList.remove("hidden");

    } catch (error) {
        console.log(error);

        document.getElementById("loading-overlay").style.display = "none";
        document.getElementById("error-state").classList.remove("hidden");
    }
}
if (window.location.pathname.includes("result.html")) {
    window.onload = loadResult;
}