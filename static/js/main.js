async function getCoords(city) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}&limit=1`;
  const resp = await fetch(url);
  const data = await resp.json();
  if (!data || data.length === 0) {
    throw new Error('Location not found');
  }
  return { lat: data[0].lat, lon: data[0].lon, name: data[0].display_name };
}

function getStatusFromAQI(aqi) {
  switch (aqi) {
    case 1: return 'good';
    case 2: return 'fair';
    case 3: return 'moderate';
    case 4: return 'poor';
    case 5: return 'very poor';
    default: return 'unknown';
  }
}

document.getElementById('searchBtn').addEventListener('click', async () => {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;

  document.getElementById('error').textContent = '';
  try {
    const { lat, lon, name } = await getCoords(city);
    const resp = await fetch(`/api/air_quality?lat=${lat}&lon=${lon}`);
    const data = await resp.json();
    if (data.error) throw new Error(data.error);

    const info = data.list[0];
    const aqi = info.main.aqi;
    const components = info.components;

    // Display section
    document.getElementById('dashboard').style.display = 'block';
    document.getElementById('locationName').textContent = name;
    document.getElementById('aqiValue').textContent = aqi;
    const status = getStatusFromAQI(aqi);
    document.getElementById('aqiStatus').textContent = status;

    // Health advisory
    document.getElementById('healthAdvisory').style.display = (aqi >= 4 ? 'block' : 'none');

    // Pollutant levels
    const pollutantGrid = document.getElementById('pollutantGrid');
    pollutantGrid.innerHTML = '';
    const pollutants = {
      'PM2.5': components.pm2_5,
      'PM10': components.pm10,
      'CO': components.co,
      'NO₂': components.no2,
      'SO₂': components.so2
    };
    const chartLabels = [];
    const chartData = [];
    for (const [key, val] of Object.entries(pollutants)) {
      chartLabels.push(key);
      chartData.push(val);

      const tile = document.createElement('div');
      tile.className = 'pollutant-tile';
      tile.innerHTML = `<strong>${key}</strong><p>${val.toFixed(1)}</p>`;
      pollutantGrid.appendChild(tile);
    }

    // Pie chart
    const ctx = document.getElementById('pieChart').getContext('2d');
    if (window.myPie) window.myPie.destroy();
    window.myPie = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: chartLabels,
        datasets: [{
          data: chartData,
          backgroundColor: ['#3ec2b5', '#ff6384', '#ff9f40', '#36a2eb', '#4bc0c0']
        }]
      }
    });

    // Trend chart (mock) — replace with real history later
    const trendCtx = document.getElementById('trendChart').getContext('2d');
    const labels = Array.from({ length: 24 }, (_, i) => `${i+1}h`);
    const mockAQI = labels.map(() => Math.floor(Math.random() * (aqi + 50))); // random data
    if (window.myTrend) window.myTrend.destroy();
    window.myTrend = new Chart(trendCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'AQI (last 24h)',
            data: mockAQI,
            borderColor: '#00aaff',
            backgroundColor: 'rgba(0,170,255,0.2)',
            fill: true,
          }
        ]
      },
      options: {
        scales: {
          y: { beginAtZero: true }
        }
      }
    });

  } catch (err) {
    console.error(err);
    document.getElementById('error').textContent = err.message;
  }
});
