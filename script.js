
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const weatherResult = document.getElementById("weatherResult");
const searchHistory = document.getElementById("searchHistory");

// قراءة سجل البحث من التخزين المحلي
let history = JSON.parse(localStorage.getItem("weatherHistory")) || [];

// وصف حالة الطقس باللغة العربية
function getWeatherDescription(code) {

    const weatherTypes = {
        0: ["سماء صافية", "☀️"],
        1: ["صافي غالباً", "🌤️"],
        2: ["غائم جزئياً", "⛅"],
        3: ["غائم", "☁️"],
        45: ["ضباب", "🌫️"],
        48: ["ضباب متجمد", "🌫️"],
        51: ["رذاذ خفيف", "🌦️"],
        53: ["رذاذ متوسط", "🌦️"],
        55: ["رذاذ كثيف", "🌧️"],
        61: ["مطر خفيف", "🌧️"],
        63: ["مطر متوسط", "🌧️"],
        65: ["مطر غزير", "🌧️"],
        71: ["ثلوج خفيفة", "🌨️"],
        73: ["ثلوج متوسطة", "🌨️"],
        75: ["ثلوج كثيفة", "❄️"],
        80: ["زخات مطر خفيفة", "🌦️"],
        81: ["زخات مطر متوسطة", "🌧️"],
        82: ["زخات مطر قوية", "⛈️"],
        95: ["عاصفة رعدية", "⛈️"],
        96: ["عاصفة رعدية مع البرد", "⛈️"],
        99: ["عاصفة رعدية قوية", "⛈️"]
    };

    return weatherTypes[code] || ["حالة طقس غير معروفة", "🌡️"];
}

// البحث عن المدينة وجلب بيانات الطقس
async function getWeather(city) {

    try {

        searchButton.disabled = true;
        searchButton.textContent = "جاري البحث...";

        weatherResult.innerHTML =
            '<div class="loading-message">جاري جلب بيانات الطقس... 🌤️</div>';

        // جلب إحداثيات المدينة
        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ar&format=json`
        );

        if (!geoResponse.ok) {
            throw new Error("تعذر الاتصال بخدمة البحث");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("لم يتم العثور على المدينة، تأكدي من الاسم.");
        }

        const location = geoData.results[0];

        const latitude = location.latitude;
        const longitude = location.longitude;

        const cityName = location.name;
        const country = location.country || "";

        // جلب بيانات الطقس باستخدام Fetch API
        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`
        );

        if (!weatherResponse.ok) {
            throw new Error("تعذر جلب بيانات الطقس.");
        }

        const weatherData = await weatherResponse.json();

        const current = weatherData.current;

        // حفظ المدينة في سجل البحث
        saveToHistory(cityName);

        // عرض بيانات الطقس
        displayWeather(
            cityName,
            country,
            current
        );

    } catch (error) {

        weatherResult.innerHTML = `
            <div class="error-message">
                ⚠️ ${error.message}
            </div>
        `;

    } finally {

        searchButton.disabled = false;
        searchButton.textContent = "بحث";

    }
}

// عرض بيانات الطقس
function displayWeather(city, country, data) {

    const weather = getWeatherDescription(data.weather_code);

    weatherResult.innerHTML = `
        <div class="weather-card">

            <h2>${city} - ${country}</h2>

            <div class="main-weather-icon">
                ${weather[1]}
            </div>

            <div class="temperature">
                ${Math.round(data.temperature_2m)}°C
            </div>

            <p class="description">
                ${weather[0]}
            </p>

            <div class="weather-details">

                <div class="weather-detail">
                    <span>الإحساس بالحرارة</span>
                    <strong>${Math.round(data.apparent_temperature)}°C</strong>
                </div>

                <div class="weather-detail">
                    <span>الرطوبة</span>
                    <strong>${data.relative_humidity_2m}%</strong>
                </div>

                <div class="weather-detail">
                    <span>سرعة الرياح</span>
                    <strong>${data.wind_speed_10m} كم/س</strong>
                </div>

            </div>

        </div>
    `;
}

// حفظ عمليات البحث في localStorage
function saveToHistory(city) {

    history = history.filter(function(item) {
        return item.toLowerCase() !== city.toLowerCase();
    });

    history.unshift(city);

    // الاحتفاظ بآخر 5 عمليات بحث
    history = history.slice(0, 5);

    localStorage.setItem(
        "weatherHistory",
        JSON.stringify(history)
    );

    displayHistory();
}

// عرض سجل البحث
function displayHistory() {

    searchHistory.innerHTML = "";

    if (history.length === 0) {

        searchHistory.innerHTML =
            '<p class="empty-history">لا توجد عمليات بحث سابقة.</p>';

        return;
    }

    history.forEach(function(city) {

        const button = document.createElement("button");

        button.className = "history-btn";
        button.textContent = city;

        button.addEventListener("click", function() {

            cityInput.value = city;
            getWeather(city);

        });

        searchHistory.appendChild(button);

    });
}

// استقبال طلب البحث من النموذج
searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const city = cityInput.value.trim();

    if (city === "") {
        alert("يرجى كتابة اسم المدينة أولاً.");
        return;
    }

    getWeather(city);

});

// عرض سجل البحث المحفوظ عند فتح الموقع
displayHistory();
