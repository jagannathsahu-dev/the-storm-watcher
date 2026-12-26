// ==========================================
// The Storm Watcher - Weather App JavaScript
// ==========================================

// Optional: paste your OpenWeatherMap API key here
const DEFAULT_API_KEY = "";

// App state
let currentUnit = localStorage.getItem("unit") || "C";
let weatherData = null;

// Grab elements from HTML
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");
const cityChips = document.querySelectorAll(".city-chip");

const celsiusBtn = document.getElementById("celsiusBtn");
const fahrenheitBtn = document.getElementById("fahrenheitBtn");

const settingsBtn = document.getElementById("settingsBtn");
const settingsPanel = document.getElementById("settingsPanel");
const apiKeyInput = document.getElementById("apiKeyInput");
const saveKeyBtn = document.getElementById("saveKeyBtn");
const clearKeyBtn = document.getElementById("clearKeyBtn");
const settingsStatus = document.getElementById("settingsStatus");

const errorMsg = document.getElementById("errorMsg");
const loadingMsg = document.getElementById("loadingMsg");
const weatherContent = document.getElementById("weatherContent");
const sourceInfo = document.getElementById("sourceInfo");

// Elements inside the weather card
const cityNameEl = document.getElementById("cityName");
const dateTimeEl = document.getElementById("dateTime");
const conditionTextEl = document.getElementById("conditionText");
const weatherIconEl = document.getElementById("weatherIcon");
const currentTempEl = document.getElementById("currentTemp");
const feelsLikeEl = document.getElementById("feelsLike");
const highLowEl = document.getElementById("highLow");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("windSpeed");
const pressureEl = document.getElementById("pressure");
const forecastContainer = document.getElementById("forecastContainer");

// Get saved API key from localStorage (or use DEFAULT_API_KEY)
function getApiKey() {
  return (localStorage.getItem("owmApiKey") || DEFAULT_API_KEY).trim();
}

// Convert Celsius to Fahrenheit if user picked °F
function formatTemp(tempC) {
  if (currentUnit === "F") {
    return Math.round((tempC * 9) / 5 + 32) + "°";
  }
  return Math.round(tempC) + "°";
}

// Convert km/h to mph if user picked °F
function formatWind(kmh) {
  if (currentUnit === "F") {
    return Math.round(kmh * 0.621371) + " mph";
  }
  return Math.round(kmh) + " km/h";
}

// Show or hide messages
function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove("hidden");
}

function hideError() {
  errorMsg.classList.add("hidden");
}

function setLoading(isLoading) {
  if (isLoading) {
    loadingMsg.classList.remove("hidden");
    weatherContent.classList.add("hidden");
  } else {
    loadingMsg.classList.add("hidden");
  }
}

// Change page background class based on weather condition and day/night
function updateBackground(condition, isDay = true) {
  document.body.classList.remove("clear", "night", "rain", "cloudy", "snow");
  const text = condition.toLowerCase();

  if (!isDay) {
    document.body.classList.add("night");
  } else if (text.includes("clear") || text.includes("sun")) {
    document.body.classList.add("clear");
  } else if (text.includes("rain") || text.includes("drizzle") || text.includes("storm") || text.includes("shower")) {
    document.body.classList.add("rain");
  } else if (text.includes("snow")) {
    document.body.classList.add("snow");
  } else {
    document.body.classList.add("cloudy");
  }
}

// Highlight the active quick city button
function highlightCityChip(city) {
  cityChips.forEach((btn) => {
    if (btn.dataset.city.toLowerCase() === city.toLowerCase()) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

// Format a city's local date and time using its timezone offset (in seconds)
function formatCityDateTime(utcOffsetSec) {
  const nowUtcMs = Date.now();
  const cityTime = new Date(nowUtcMs + utcOffsetSec * 1000);

  const datePart = cityTime.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  const timePart = cityTime.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });

  return `${datePart} • ${timePart} local`;
}

// Helper for Open-Meteo weather codes (used only when no OpenWeatherMap key is saved)
function getWmoInfo(code, isDay = true) {
  if (code === 0) {
    return { label: "Clear Sky", icon: isDay ? "☀️" : "🌙" };
  }
  if (code === 1 || code === 2) {
    return { label: "Partly Cloudy", icon: isDay ? "⛅" : "☁️" };
  }
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if (code === 45 || code === 48) return { label: "Foggy", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "❄️" };
  if (code >= 80 && code <= 82) return { label: "Rain Showers", icon: "🌧️" };
  if (code >= 95) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Cloudy", icon: "☁️" };
}

// Fetch weather from OpenWeatherMap API
async function fetchFromOpenWeatherMap(city, lat, lon, apiKey) {
  let query = `q=${encodeURIComponent(city)}`;
  if (lat !== null && lon !== null) {
    query = `lat=${lat}&lon=${lon}`;
  }

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?${query}&units=metric&appid=${apiKey}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?${query}&units=metric&appid=${apiKey}`;

  const [currentRes, forecastRes] = await Promise.all([
    fetch(currentUrl),
    fetch(forecastUrl),
  ]);

  if (currentRes.status === 401) {
    throw new Error("Invalid OpenWeatherMap API key. Please check it in API Key settings.");
  }
  if (!currentRes.ok || !forecastRes.ok) {
    throw new Error("City not found. Please try another city name.");
  }

  const current = await currentRes.json();
  const forecast = await forecastRes.json();

  // Group 3-hour forecast entries by date to make 5 daily cards
  const daysMap = {};
  forecast.list.forEach((item) => {
    const dateKey = item.dt_txt.split(" ")[0];
    if (!daysMap[dateKey]) {
      daysMap[dateKey] = [];
    }
    daysMap[dateKey].push(item);
  });

  const forecastDays = Object.keys(daysMap)
    .slice(0, 5)
    .map((dateKey) => {
      const items = daysMap[dateKey];
      const temps = items.map((i) => i.main.temp);
      const rainChance = Math.max(...items.map((i) => Math.round((i.pop || 0) * 100)));
      // Pick the midday item for the icon and description
      const middayItem = items[Math.floor(items.length / 2)];
      const iconCode = middayItem.weather[0].icon;

      return {
        date: dateKey,
        minC: Math.min(...temps),
        maxC: Math.max(...temps),
        description: middayItem.weather[0].description,
        rainChance: rainChance,
        iconHtml: `<img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${middayItem.weather[0].description}">`,
      };
    });

  const currentIcon = current.weather[0].icon;
  const isDay = currentIcon.endsWith("d");

  return {
    source: "OpenWeatherMap API",
    city: current.name,
    country: current.sys.country,
    utcOffsetSec: current.timezone || 0,
    isDay: isDay,
    tempC: current.main.temp,
    feelsLikeC: current.main.feels_like,
    humidity: current.main.humidity,
    windKmh: current.wind.speed * 3.6,
    pressure: current.main.pressure,
    description: current.weather[0].description,
    iconHtml: `<img src="https://openweathermap.org/img/wn/${currentIcon}@2x.png" alt="${current.weather[0].description}">`,
    highC: forecastDays[0].maxC,
    lowC: forecastDays[0].minC,
    forecast: forecastDays,
  };
}

// Fallback: fetch live weather from Open-Meteo (no API key needed)
async function fetchFromOpenMeteo(city, lat, lon) {
  let cityName = city;
  let country = "";

  // First turn city name into latitude & longitude
  if (lat === null || lon === null) {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en`
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`Could not find "${city}". Try checking the spelling.`);
    }

    lat = geoData.results[0].latitude;
    lon = geoData.results[0].longitude;
    cityName = geoData.results[0].name;
    country = geoData.results[0].country_code || "";
  } else {
    cityName = "Your Location";
  }

  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&forecast_days=5`
  );
  const data = await weatherRes.json();

  const isDay = data.current.is_day === 1;
  const currentInfo = getWmoInfo(data.current.weather_code, isDay);
  const forecastDays = data.daily.time.map((dateStr, index) => {
    const info = getWmoInfo(data.daily.weather_code[index], true);
    return {
      date: dateStr,
      minC: data.daily.temperature_2m_min[index],
      maxC: data.daily.temperature_2m_max[index],
      description: info.label,
      rainChance: data.daily.precipitation_probability_max[index] || 0,
      iconHtml: info.icon,
    };
  });

  return {
    source: "Open-Meteo (add OpenWeatherMap key in API Key)",
    city: cityName,
    country: country,
    utcOffsetSec: data.utc_offset_seconds || 0,
    isDay: isDay,
    tempC: data.current.temperature_2m,
    feelsLikeC: data.current.apparent_temperature,
    humidity: data.current.relative_humidity_2m,
    windKmh: data.current.wind_speed_10m,
    pressure: Math.round(data.current.surface_pressure),
    description: currentInfo.label,
    iconHtml: currentInfo.icon,
    highC: forecastDays[0].maxC,
    lowC: forecastDays[0].minC,
    forecast: forecastDays,
  };
}

// Show weather data on the page
function renderWeather() {
  if (!weatherData) return;

  cityNameEl.textContent = weatherData.country
    ? `${weatherData.city}, ${weatherData.country}`
    : weatherData.city;

  dateTimeEl.textContent = formatCityDateTime(weatherData.utcOffsetSec);

  conditionTextEl.textContent = weatherData.description;
  weatherIconEl.innerHTML = weatherData.iconHtml;
  currentTempEl.textContent = formatTemp(weatherData.tempC);
  feelsLikeEl.textContent = `Feels like ${formatTemp(weatherData.feelsLikeC)}`;
  highLowEl.textContent = `${formatTemp(weatherData.highC)} / ${formatTemp(weatherData.lowC)}`;
  humidityEl.textContent = `${weatherData.humidity}%`;
  windSpeedEl.textContent = formatWind(weatherData.windKmh);
  pressureEl.textContent = `${weatherData.pressure} hPa`;
  sourceInfo.textContent = `Data source: ${weatherData.source}`;

  // Build 5-day forecast cards
  forecastContainer.innerHTML = "";
  weatherData.forecast.forEach((day, index) => {
    const dateObj = new Date(day.date + "T12:00:00");
    const dayName =
      index === 0
        ? "Today"
        : dateObj.toLocaleDateString("en-US", { weekday: "short" });
    const shortDate = dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const card = document.createElement("div");
    card.className = "forecast-card";
    card.innerHTML = `
      <p class="forecast-day">${dayName}</p>
      <p class="forecast-date">${shortDate}</p>
      <div class="forecast-icon">${day.iconHtml}</div>
      <p class="forecast-desc">${day.description}</p>
      <p class="forecast-rain">💧 ${day.rainChance}%</p>
      <p class="forecast-temps">${formatTemp(day.maxC)}<span>${formatTemp(day.minC)}</span></p>
    `;
    forecastContainer.appendChild(card);
  });

  updateBackground(weatherData.description, weatherData.isDay);
  highlightCityChip(weatherData.city);
  weatherContent.classList.remove("hidden");
}

// Main function to load weather by city name or coordinates
async function loadWeather(city, lat = null, lon = null) {
  hideError();
  setLoading(true);

  try {
    const apiKey = getApiKey();

    if (apiKey) {
      weatherData = await fetchFromOpenWeatherMap(city, lat, lon, apiKey);
    } else {
      weatherData = await fetchFromOpenMeteo(city, lat, lon);
    }

    if (city) {
      localStorage.setItem("lastCity", weatherData.city);
    }

    renderWeather();
  } catch (err) {
    showError(err.message || "Something went wrong while getting the weather.");
  } finally {
    setLoading(false);
  }
}

// Switch between °C and °F
function setUnit(unit) {
  currentUnit = unit;
  localStorage.setItem("unit", unit);

  celsiusBtn.classList.toggle("active", unit === "C");
  fahrenheitBtn.classList.toggle("active", unit === "F");

  renderWeather();
}

// Event listeners
searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    showError("Please enter a city name.");
    return;
  }
  loadWeather(city);
});

cityChips.forEach((btn) => {
  btn.addEventListener("click", () => {
    const city = btn.dataset.city;
    cityInput.value = city;
    loadWeather(city);
  });
});

locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }

  hideError();
  setLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      loadWeather("", pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      setLoading(false);
      showError("Location permission denied. Please search for a city instead.");
    }
  );
});

celsiusBtn.addEventListener("click", () => setUnit("C"));
fahrenheitBtn.addEventListener("click", () => setUnit("F"));

// API Key panel toggle
settingsBtn.addEventListener("click", () => {
  settingsPanel.classList.toggle("hidden");
  apiKeyInput.value = localStorage.getItem("owmApiKey") || "";
  settingsStatus.textContent = "";
});

saveKeyBtn.addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    settingsStatus.textContent = "Please paste a valid API key first.";
    return;
  }
  localStorage.setItem("owmApiKey", key);
  settingsStatus.textContent = "Saved! Reloading weather from OpenWeatherMap...";
  loadWeather(localStorage.getItem("lastCity") || "Mumbai");
});

clearKeyBtn.addEventListener("click", () => {
  localStorage.removeItem("owmApiKey");
  apiKeyInput.value = "";
  settingsStatus.textContent = "Key cleared. Using Open-Meteo fallback.";
  loadWeather(localStorage.getItem("lastCity") || "Mumbai");
});

// Load saved unit and last searched city when the page opens
celsiusBtn.classList.toggle("active", currentUnit === "C");
fahrenheitBtn.classList.toggle("active", currentUnit === "F");

const startingCity = localStorage.getItem("lastCity") || "Mumbai";
cityInput.value = startingCity;
loadWeather(startingCity);
