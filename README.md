# The Storm Watcher

A simple weather forecast web app built using pure **HTML, CSS, and JavaScript**.

## Features
- Search weather by city name
- Quick city buttons (`Mumbai`, `London`, `Tokyo`, `New York`, `Paris`)
- Get weather for your current location
- Current temperature, feels like, high/low, humidity, wind speed, and pressure
- **5-day weather forecast** with rain chance
- Toggle between **°C** and **°F** (saved in `localStorage`)
- Responsive layout for desktop and mobile
- Uses **OpenWeatherMap API** when you add your API key (falls back to free keyless **Open-Meteo** API if no key is set)

## Files
```text
storm-watcher/
├── index.html   # Page structure
├── style.css    # Light sky-inspired styling & responsive layout
├── script.js    # API calls, unit toggle, and DOM updates
└── README.md
```

## How to Run
1. Open `index.html` in your browser, or run a local server:
   ```bash
   python3 -m http.server 8080
   ```
2. Click **API Key** in the top-right to paste your free key from [openweathermap.org/api](https://openweathermap.org/api) (optional).
