// ---------- Récupération des éléments de la page ----------
const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const message = document.getElementById("message");
const result = document.getElementById("result");

// ---------- Étape 2 : géocodage (nom de ville -> coordonnées) ----------
async function getCoordinates(cityName) {
  // encodeURIComponent gère les espaces et accents (ex : "Porto-Novo", "Abomey-Calavi")
  const url =
    "https://geocoding-api.open-meteo.com/v1/search" +
    `?name=${encodeURIComponent(cityName)}&count=1&language=fr&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Le service de géocodage ne répond pas.");
  }

  const data = await response.json();

  // Si la ville n'existe pas, l'API ne renvoie pas de tableau "results"
  if (!data.results || data.results.length === 0) {
    throw new Error(`Ville « ${cityName} » introuvable.`);
  }

  const city = data.results[0];
  return {
    name: city.name,
    country: city.country,
    latitude: city.latitude,
    longitude: city.longitude,
  };
}

// ---------- Affichage ----------
function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "error" : "";
}

// Transforme un code météo WMO en icône + description
function getWeatherInfo(code) {
  if (code === 0) return { icon: "☀️", label: "Ciel dégagé" };
  if (code === 1) return { icon: "🌤️", label: "Peu nuageux" };
  if (code === 2) return { icon: "⛅", label: "Partiellement nuageux" };
  if (code === 3) return { icon: "☁️", label: "Couvert" };
  if (code === 45 || code === 48) return { icon: "🌫️", label: "Brouillard" };
  if (code >= 51 && code <= 57) return { icon: "🌦️", label: "Bruine" };
  if (code >= 61 && code <= 67) return { icon: "🌧️", label: "Pluie" };
  if (code >= 71 && code <= 77) return { icon: "❄️", label: "Neige" };
  if (code >= 80 && code <= 82) return { icon: "🌧️", label: "Averses" };
  if (code === 85 || code === 86) return { icon: "🌨️", label: "Averses de neige" };
  if (code >= 95) return { icon: "⛈️", label: "Orage" };
  return { icon: "❓", label: "Inconnu" };
}

function showWeather(city, weather) {
  const info = getWeatherInfo(weather.code);

  result.innerHTML = `
    <div class="card">
      <h2>${city.name}, ${city.country}</h2>
      <div class="current">
        <span class="big-icon">${info.icon}</span>
        <span class="temperature">${Math.round(weather.temperature)} °C</span>
      </div>
      <p class="label">${info.label}</p>
      <p>💨 Vent : ${weather.wind} km/h</p>
    </div>
    <div class="forecast">${buildForecast(weather.daily)}</div>
  `;
}

function buildForecast(daily) {
  let html = "";

  for (let i = 0; i < daily.time.length; i++) {
    // On ajoute "T12:00" pour éviter un décalage de jour dû au fuseau horaire
    const date = new Date(daily.time[i] + "T12:00");
    const dayName = date.toLocaleDateString("fr-FR", { weekday: "short" });
    const info = getWeatherInfo(daily.weather_code[i]);

    html += `
      <div class="day">
        <p class="day-name">${dayName}</p>
        <p class="day-icon" title="${info.label}">${info.icon}</p>
        <p class="minmax">
          <strong>${Math.round(daily.temperature_2m_max[i])}°</strong>
          / ${Math.round(daily.temperature_2m_min[i])}°
        </p>
      </div>
    `;
  }

  return html;
}

// ---------- Gestion du formulaire ----------
form.addEventListener("submit", async (event) => {
  event.preventDefault(); // empêche le rechargement de la page

  const cityName = input.value.trim();
  if (!cityName) return;

  showMessage("Chargement…");
  result.innerHTML = "";

    try {
        const city = await getCoordinates(cityName);                  // étape 2
        const weather = await getWeather(city.latitude, city.longitude); // étape 3
        showMessage("");
        showWeather(city, weather);
    } catch (error) {
        showMessage(error.message, true);
    }
});

// ---------- Étape 3 : météo actuelle (coordonnées -> météo) ----------
async function getWeather(latitude, longitude) {
    const url =
        "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${latitude}&longitude=${longitude}` +
        "&current=temperature_2m,wind_speed_10m,weather_code" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
        "&forecast_days=5" +
        "&timezone=auto";

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Le service météo ne répond pas.");
  }

  const data = await response.json();

  // Les valeurs actuelles se trouvent dans data.current
 return {
    temperature: data.current.temperature_2m,
    wind: data.current.wind_speed_10m,
    code: data.current.weather_code,
    daily: data.daily, // les prévisions jour par jour
  };
}