 const API_KEY = '271d1234d3f497eed5b1d80a07b3fcd1'; // Free API key for demo
    const BASE_URL = 'https://api.openweathermap.org/data/2.5';
    
    // DOM elements
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const celsiusBtn = document.getElementById('celsius-btn');
    const fahrenheitBtn = document.getElementById('fahrenheit-btn');
    const currentWeather = document.getElementById('current-weather');
    const forecast = document.getElementById('forecast');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    
    // State
    let currentUnit = 'celsius';
    let weatherData = null;
    
    // Event listeners
    searchBtn.addEventListener('click', fetchWeather);
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') fetchWeather();
    });
    celsiusBtn.addEventListener('click', () => toggleUnit('celsius'));
    fahrenheitBtn.addEventListener('click', () => toggleUnit('fahrenheit'));
    
    // Fetch weather data
    async function fetchWeather() {
      const city = searchInput.value.trim();
      if (!city) return;
      
      try {
        const response = await fetch(`${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=metric`);
        if (!response.ok) throw new Error('City not found');
        
        const data = await response.json();
        
        // Get country flag if available
        let flagUrl = '';
        if (data.sys && data.sys.country) {
          const countryCode = data.sys.country.toLowerCase();
          flagUrl = `https://flagcdn.com/w20/${countryCode}.png`;
        }
        
        // Fetch forecast after current weather
        const forecastResponse = await fetch(`${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=metric&cnt=5`);
        if (!forecastResponse.ok) throw new Error('Forecast not available');
        
        const forecastData = await forecastResponse.json();
        
        weatherData = {
          current: data,
          forecast: processForecastData(forecastData),
          flagUrl
        };
        
        displayWeather();
        errorMessage.classList.add('hidden');
      } catch (err) {
        errorText.textContent = err.message || 'Failed to fetch weather data';
        errorMessage.classList.remove('hidden');
        errorMessage.classList.add('error-shake');
        setTimeout(() => errorMessage.classList.remove('error-shake'), 500);
        currentWeather.classList.add('hidden');
        forecast.innerHTML = '';
      }
    }
    
    // Process forecast data to get one entry per day
    function processForecastData(data) {
      // OpenWeatherMap returns forecast every 3 hours, we get at least 5 days
      const dailyForecast = [];
      const dailyData = {};
      
      data.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        if (!dailyData[day]) {
          dailyData[day] = {
            day,
            icon: item.weather[0].icon,
            temp: Math.round(item.main.temp),
            main: item.weather[0].main
          };
        }
      });
      
      // Convert to array and limit to 5 days
      return Object.values(dailyData).slice(0, 5);
    }
    
    // Display weather data
    function displayWeather() {
      if (!weatherData) return;
      
      const { current, forecast: forecastData, flagUrl } = weatherData;
      
      // Display current weather
      document.getElementById('location').textContent = `${current.name}, ${current.sys.country}`;
      document.getElementById('date').textContent = formatDate(current.dt);
      document.getElementById('desc').textContent = current.weather[0].description;
      document.getElementById('country-flag').src = flagUrl;
      document.getElementById('country-flag').alt = `Flag of ${current.sys.country}`;
      
      updateTempDisplay();
      
      document.getElementById('humidity').textContent = `${current.main.humidity}%`;
      document.getElementById('wind').textContent = `${(current.wind.speed * 3.6).toFixed(1)} km/h`;
      document.getElementById('pressure').textContent = `${current.main.pressure} hPa`;
      
      // Set weather icon
      const iconCode = current.weather[0].icon;
      const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
      document.getElementById('weather-icon').src = iconUrl;
      document.getElementById('weather-icon').alt = `Weather condition: ${current.weather[0].description}`;
      
      // Display forecast
      forecast.innerHTML = forecastData.map(day => `
        <div class="bg-white/10 p-4 rounded-lg text-center">
          <p class="font-bold">${day.day}</p>
          <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="Forecast for ${day.day}: ${day.main}" class="mx-auto my-2 w-16 h-16">
          <p class="text-xl font-bold">${convertTemp(day.temp)}°${currentUnit === 'celsius' ? 'C' : 'F'}</p>
        </div>
      `).join('');
      
      currentWeather.classList.remove('hidden');
    }
    
    // Toggle temperature unit
    function toggleUnit(unit) {
      if (currentUnit === unit) return;
      
      currentUnit = unit;
      celsiusBtn.classList.toggle('active', unit === 'celsius');
      fahrenheitBtn.classList.toggle('active', unit === 'fahrenheit');
      
      if (weatherData) {
        updateTempDisplay();
        
        // Update forecast temps
        const forecastItems = forecast.querySelectorAll('.text-xl');
        weatherData.forecast.forEach((day, i) => {
          forecastItems[i].textContent = `${convertTemp(day.temp)}°${unit === 'celsius' ? 'C' : 'F'}`;
        });
      }
    }
    
    // Update temperature display based on current unit
    function updateTempDisplay() {
      if (!weatherData) return;
      
      const { current } = weatherData;
      const temp = current.main.temp;
      const feelsLike = current.main.feels_like;
      
      document.getElementById('temp').textContent = `${convertTemp(temp)}°${currentUnit === 'celsius' ? 'C' : 'F'}`;
      document.getElementById('feels-like').textContent = `Feels like: ${convertTemp(feelsLike)}°${currentUnit === 'celsius' ? 'C' : 'F'}`;
    }
    
    // Convert temperature based on current unit
    function convertTemp(temp) {
      return currentUnit === 'celsius' 
        ? Math.round(temp)
        : Math.round((temp * 9/5) + 32);
    }
    
    // Format date from timestamp
    function formatDate(timestamp) {
      const date = new Date(timestamp * 1000);
      return date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    
    // Fetch weather for a default city on load
    window.addEventListener('load', () => {
      searchInput.value = 'London';
      fetchWeather();
    });