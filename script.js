// ============================================
// Weather App Class
// ============================================
class WeatherApp {
    constructor() {
        // OpenWeatherMap API key
        // IMPORTANT: Replace with your own API key from https://openweathermap.org/api
        this.API_KEY = '9008ea3dbf196fb56b89bdb691f817cb'; // 👈 REPLACE THIS WITH YOUR ACTUAL API KEY
        
        this.baseURL = 'https://api.openweathermap.org/data/2.5';
        this.geoURL = 'https://api.openweathermap.org/geo/1.0';
        
        this.currentUnit = 'metric'; // metric (°C) or imperial (°F)
        this.currentCity = '';
        this.favorites = [];
        
        this.initElements();
        this.loadFavorites();
        this.bindEvents();
        
        // Load last searched city or default
        const lastCity = localStorage.getItem('lastCity') || 'London';
        this.fetchWeather(lastCity);
    }

    // Initialize DOM elements
    initElements() {
        // Forms and inputs
        this.searchForm = document.getElementById('searchForm');
        this.cityInput = document.getElementById('cityInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.suggestions = document.getElementById('suggestions');
        
        // States
        this.loadingState = document.getElementById('loadingState');
        this.errorState = document.getElementById('errorState');
        this.emptyState = document.getElementById('emptyState');
        this.errorMessage = document.getElementById('errorMessage');
        this.weatherContent = document.getElementById('weatherContent');
        
        // Weather display elements
        this.cityName = document.getElementById('cityName');
        this.dateTime = document.getElementById('dateTime');
        this.weatherIcon = document.getElementById('weatherIcon');
        this.temperature = document.getElementById('temperature');
        this.weatherDescription = document.getElementById('weatherDescription');
        this.feelsLike = document.getElementById('feelsLike');
        this.highLow = document.getElementById('highLow');
        this.humidity = document.getElementById('humidity');
        this.windSpeed = document.getElementById('windSpeed');
        this.pressure = document.getElementById('pressure');
        this.visibility = document.getElementById('visibility');
        this.cloudiness = document.getElementById('cloudiness');
        this.sunrise = document.getElementById('sunrise');
        this.sunset = document.getElementById('sunset');
        this.hourlyForecast = document.getElementById('hourlyForecast');
        this.dailyForecast = document.getElementById('dailyForecast');
        
        // Buttons
        this.favoriteBtn = document.getElementById('favoriteBtn');
        this.retryBtn = document.getElementById('retryBtn');
        this.themeToggle = document.getElementById('themeToggle');
        
        // Toast
        this.toast = document.getElementById('toast');
        this.toastMessage = document.getElementById('toastMessage');
    }

    // Bind all event listeners
    bindEvents() {
        // Search form
        this.searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const city = this.cityInput.value.trim();
            if (city) {
                this.fetchWeather(city);
                this.cityInput.value = '';
                this.hideSuggestions();
            }
        });

        // Retry button
        this.retryBtn.addEventListener('click', () => {
            this.fetchWeather(this.currentCity);
        });

        // City chips
        document.querySelectorAll('.city-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                this.fetchWeather(chip.dataset.city);
            });
        });

        // Current location
        document.querySelector('.suggestion-item').addEventListener('click', () => {
            this.getCurrentLocation();
            this.hideSuggestions();
        });

        // City input for suggestions
        this.cityInput.addEventListener('input', () => {
            const query = this.cityInput.value.trim();
            if (query.length >= 3) {
                this.fetchSuggestions(query);
            } else {
                this.hideSuggestions();
            }
        });

        // Unit toggle
        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const unit = btn.dataset.unit;
                this.toggleUnit(unit);
            });
        });

        // Favorite button
        this.favoriteBtn.addEventListener('click', () => this.toggleFavorite());

        // Theme toggle
        this.themeToggle.addEventListener('click', () => this.toggleTheme());

        // Close suggestions on outside click
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-section')) {
                this.hideSuggestions();
            }
        });
    }

    // Show loading state
    showLoading() {
        this.loadingState.classList.add('show');
        this.errorState.classList.remove('show');
        this.emptyState.classList.remove('show');
        this.weatherContent.classList.remove('show');
    }

    // Show error state
    showError(message) {
        this.loadingState.classList.remove('show');
        this.errorState.classList.add('show');
        this.emptyState.classList.remove('show');
        this.weatherContent.classList.remove('show');
        this.errorMessage.textContent = message;
    }

    // Show weather data
    showWeather() {
        this.loadingState.classList.remove('show');
        this.errorState.classList.remove('show');
        this.emptyState.classList.remove('show');
        this.weatherContent.classList.add('show');
    }

    // Fetch weather data
    async fetchWeather(city) {
        this.showLoading();
        this.currentCity = city;
        localStorage.setItem('lastCity', city);

        try {
            // Get coordinates first
            const geoData = await this.fetchData(
                `${this.geoURL}/direct?q=${city}&limit=1&appid=${this.API_KEY}`
            );

            if (!geoData || geoData.length === 0) {
                throw new Error('City not found. Please check the spelling and try again.');
            }

            const { lat, lon, name, country } = geoData[0];
            
            // Fetch current weather and forecast
            const [weatherData, forecastData] = await Promise.all([
                this.fetchData(
                    `${this.baseURL}/weather?lat=${lat}&lon=${lon}&units=${this.currentUnit}&appid=${this.API_KEY}`
                ),
                this.fetchData(
                    `${this.baseURL}/forecast?lat=${lat}&lon=${lon}&units=${this.currentUnit}&appid=${this.API_KEY}`
                )
            ]);

            this.displayWeather(weatherData, forecastData, name, country);
            this.showWeather();
            this.showToast(`Weather loaded for ${name}`);
            
        } catch (error) {
            console.error('Error fetching weather:', error);
            this.showError(error.message || 'Failed to fetch weather data. Please try again.');
        }
    }

    // Fetch data from API
    async fetchData(url) {
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Invalid API key. Please check your API key.');
            } else if (response.status === 404) {
                throw new Error('City not found. Please check the spelling.');
            } else if (response.status === 429) {
                throw new Error('Too many requests. Please wait a moment.');
            }
            throw new Error('Failed to fetch data. Please try again.');
        }
        
        return await response.json();
    }

    // Display weather data
    displayWeather(weatherData, forecastData, name, country) {
        // Update location
        this.cityName.textContent = `${name}, ${country}`;
        
        // Update date/time
        this.updateDateTime(weatherData.dt, weatherData.timezone);
        
        // Update weather icon and description
        this.updateWeatherIcon(weatherData.weather[0]);
        
        // Update temperature
        const temp = Math.round(weatherData.main.temp);
        this.temperature.textContent = `${temp}°`;
        
        // Update description
        this.weatherDescription.textContent = weatherData.weather[0].description;
        
        // Update feels like
        const feelsLikeTemp = Math.round(weatherData.main.feels_like);
        const unit = this.currentUnit === 'metric' ? '°C' : '°F';
        this.feelsLike.textContent = `Feels like ${feelsLikeTemp}${unit}`;
        
        // Update high/low
        const high = Math.round(weatherData.main.temp_max);
        const low = Math.round(weatherData.main.temp_min);
        this.highLow.textContent = `${high}° / ${low}°`;
        
        // Update details
        this.humidity.textContent = `${weatherData.main.humidity}%`;
        
        const windSpeed = this.currentUnit === 'metric' 
            ? `${Math.round(weatherData.wind.speed * 3.6)} km/h`
            : `${Math.round(weatherData.wind.speed)} mph`;
        this.windSpeed.textContent = windSpeed;
        
        this.pressure.textContent = `${weatherData.main.pressure} hPa`;
        this.visibility.textContent = `${(weatherData.visibility / 1000).toFixed(1)} km`;
        this.cloudiness.textContent = `${weatherData.clouds.all}%`;
        
        // Update sun times
        this.sunrise.textContent = this.formatTime(weatherData.sys.sunrise, weatherData.timezone);
        this.sunset.textContent = this.formatTime(weatherData.sys.sunset, weatherData.timezone);
        
        // Update forecasts
        this.displayHourlyForecast(forecastData.list.slice(0, 8), weatherData.timezone);
        this.displayDailyForecast(forecastData.list);
        
        // Update favorite button
        this.updateFavoriteButton();
    }

    // Update weather icon
    updateWeatherIcon(weather) {
        const iconMap = {
            '01d': 'fa-sun',
            '01n': 'fa-moon',
            '02d': 'fa-cloud-sun',
            '02n': 'fa-cloud-moon',
            '03d': 'fa-cloud',
            '03n': 'fa-cloud',
            '04d': 'fa-cloud',
            '04n': 'fa-cloud',
            '09d': 'fa-cloud-showers-heavy',
            '09n': 'fa-cloud-showers-heavy',
            '10d': 'fa-cloud-sun-rain',
            '10n': 'fa-cloud-moon-rain',
            '11d': 'fa-bolt',
            '11n': 'fa-bolt',
            '13d': 'fa-snowflake',
            '13n': 'fa-snowflake',
            '50d': 'fa-smog',
            '50n': 'fa-smog'
        };

        const iconClass = iconMap[weather.icon] || 'fa-sun';
        this.weatherIcon.innerHTML = `<i class="fas ${iconClass}"></i>`;
    }

    // Display hourly forecast
    displayHourlyForecast(hourlyData, timezone) {
        this.hourlyForecast.innerHTML = hourlyData.map(item => `
            <div class="hourly-item">
                <div class="hourly-time">${this.formatTime(item.dt, timezone, true)}</div>
                <div class="hourly-icon">
                    <i class="fas ${this.getWeatherIcon(item.weather[0].icon)}"></i>
                </div>
                <div class="hourly-temp">${Math.round(item.main.temp)}°</div>
            </div>
        `).join('');
    }

    // Display daily forecast
    displayDailyForecast(forecastList) {
        const dailyData = this.groupByDay(forecastList);
        
        this.dailyForecast.innerHTML = dailyData.slice(0, 5).map(day => `
            <div class="daily-item">
                <div class="daily-day">${this.formatDay(day.date)}</div>
                <div class="daily-icon">
                    <i class="fas ${this.getWeatherIcon(day.icon)}"></i>
                    <span>${day.description}</span>
                </div>
                <div class="daily-temps">
                    <span class="daily-high">${Math.round(day.max)}°</span>
                    <span class="daily-low">${Math.round(day.min)}°</span>
                </div>
            </div>
        `).join('');
    }

    // Group forecast by day
    groupByDay(forecastList) {
        const days = {};
        
        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000).toLocaleDateString();
            
            if (!days[date]) {
                days[date] = {
                    date: item.dt,
                    min: item.main.temp_min,
                    max: item.main.temp_max,
                    icon: item.weather[0].icon,
                    description: item.weather[0].description,
                    items: []
                };
            } else {
                days[date].min = Math.min(days[date].min, item.main.temp_min);
                days[date].max = Math.max(days[date].max, item.main.temp_max);
            }
            
            days[date].items.push(item);
        });
        
        // Use the midday icon for the day
        Object.values(days).forEach(day => {
            const middayItem = day.items.find(item => {
                const hour = new Date(item.dt * 1000).getHours();
                return hour >= 11 && hour <= 14;
            }) || day.items[Math.floor(day.items.length / 2)];
            
            day.icon = middayItem.weather[0].icon;
            day.description = middayItem.weather[0].description;
        });
        
        return Object.values(days);
    }

    // Get weather icon class
    getWeatherIcon(iconCode) {
        const iconMap = {
            '01d': 'fa-sun',
            '01n': 'fa-moon',
            '02d': 'fa-cloud-sun',
            '02n': 'fa-cloud-moon',
            '03d': 'fa-cloud',
            '03n': 'fa-cloud',
            '04d': 'fa-cloud',
            '04n': 'fa-cloud',
            '09d': 'fa-cloud-showers-heavy',
            '09n': 'fa-cloud-showers-heavy',
            '10d': 'fa-cloud-sun-rain',
            '10n': 'fa-cloud-moon-rain',
            '11d': 'fa-bolt',
            '11n': 'fa-bolt',
            '13d': 'fa-snowflake',
            '13n': 'fa-snowflake',
            '50d': 'fa-smog',
            '50n': 'fa-smog'
        };
        return iconMap[iconCode] || 'fa-sun';
    }

    // Format time
    formatTime(timestamp, timezone, short = false) {
        const date = new Date((timestamp + timezone) * 1000);
        const hours = date.getUTCHours();
        const minutes = date.getUTCMinutes();
        
        if (short) {
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const hour12 = hours % 12 || 12;
            return `${hour12}${ampm}`;
        }
        
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const hour12 = hours % 12 || 12;
        const minuteStr = minutes.toString().padStart(2, '0');
        return `${hour12}:${minuteStr} ${ampm}`;
    }

    // Format day
    formatDay(timestamp) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const today = new Date();
        const date = new Date(timestamp * 1000);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (date.toDateString() === tomorrow.toDateString()) {
            return 'Tomorrow';
        }
        
        return days[date.getDay()];
    }

    // Update date/time display
    updateDateTime(timestamp, timezone) {
        const update = () => {
            const now = new Date();
            const localTime = new Date(now.getTime() + (timezone * 1000) + 
                (now.getTimezoneOffset() * 60000));
            
            const options = { 
                weekday: 'long', 
                hour: 'numeric', 
                minute: '2-digit',
                hour12: true 
            };
            
            this.dateTime.textContent = localTime.toLocaleDateString('en-US', options);
        };
        
        update();
        setInterval(update, 60000);
    }

    // Toggle temperature unit
    toggleUnit(unit) {
        const newUnit = unit === 'C' ? 'metric' : 'imperial';
        
        if (this.currentUnit === newUnit) return;
        
        this.currentUnit = newUnit;
        
        // Update unit buttons
        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.unit === unit);
        });
        
        // Reload weather with new unit
        if (this.currentCity) {
            this.fetchWeather(this.currentCity);
        }
    }

    // Get current location
    getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showToast('Geolocation is not supported by your browser', 'error');
            return;
        }

        this.showLoading();
        
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    const data = await this.fetchData(
                        `${this.geoURL}/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${this.API_KEY}`
                    );
                    
                    if (data && data.length > 0) {
                        this.fetchWeather(data[0].name);
                    }
                } catch (error) {
                    this.showError('Failed to get location. Please search manually.');
                }
            },
            () => {
                this.showError('Location access denied. Please search manually.');
            }
        );
    }

    // Fetch city suggestions
    async fetchSuggestions(query) {
        try {
            const data = await this.fetchData(
                `${this.geoURL}/direct?q=${query}&limit=5&appid=${this.API_KEY}`
            );
            
            if (data && data.length > 0) {
                this.displaySuggestions(data);
            }
        } catch (error) {
            this.hideSuggestions();
        }
    }

    // Display suggestions
    displaySuggestions(cities) {
        this.suggestions.innerHTML = cities.map(city => `
            <div class="suggestion-item" data-city="${city.name}">
                <i class="fas fa-map-marker-alt"></i>
                <span>${city.name}, ${city.state || ''} ${city.country}</span>
            </div>
        `).join('');
        
        this.suggestions.classList.add('show');
        
        // Add click events
        this.suggestions.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                this.fetchWeather(item.dataset.city);
                this.hideSuggestions();
                this.cityInput.value = '';
            });
        });
    }

    // Hide suggestions
    hideSuggestions() {
        this.suggestions.classList.remove('show');
    }

    // Toggle favorite
    toggleFavorite() {
        const city = this.currentCity;
        const index = this.favorites.indexOf(city);
        
        if (index > -1) {
            this.favorites.splice(index, 1);
            this.showToast(`${city} removed from favorites`);
        } else {
            this.favorites.push(city);
            this.showToast(`${city} added to favorites`);
        }
        
        this.saveFavorites();
        this.updateFavoriteButton();
    }

    // Update favorite button
    updateFavoriteButton() {
        if (this.favorites.includes(this.currentCity)) {
            this.favoriteBtn.classList.add('active');
            this.favoriteBtn.querySelector('i').className = 'fas fa-heart';
        } else {
            this.favoriteBtn.classList.remove('active');
            this.favoriteBtn.querySelector('i').className = 'far fa-heart';
        }
    }

    // Save favorites to localStorage
    saveFavorites() {
        localStorage.setItem('favoriteCities', JSON.stringify(this.favorites));
    }

    // Load favorites from localStorage
    loadFavorites() {
        const saved = localStorage.getItem('favoriteCities');
        this.favorites = saved ? JSON.parse(saved) : [];
    }

    // Toggle theme
    toggleTheme() {
        const html = document.documentElement;
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        html.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        // Update icon
        const icon = this.themeToggle.querySelector('i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        this.showToast(`${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)} mode enabled`);
    }

    // Load theme
    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const icon = this.themeToggle.querySelector('i');
        icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    // Show toast notification
    showToast(message, type = 'success') {
        this.toastMessage.textContent = message;
        this.toast.className = `toast ${type}`;
        this.toast.classList.add('show');
        
        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }
        
        this.toastTimeout = setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }
}

// ============================================
// Initialize Weather App
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const app = new WeatherApp();
    app.loadTheme();
    
    // Check if API key is set
    if (app.API_KEY === 'YOUR_API_KEY_HERE') {
        console.warn('⚠️ Please replace YOUR_API_KEY_HERE with your actual OpenWeatherMap API key');
        console.warn('Get your free API key at: https://openweathermap.org/api');
        app.showError('Please configure your API key. See console for instructions.');
    } else {
        console.log('🌤️ WeatherNow initialized successfully!');
    }
});