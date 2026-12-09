document.addEventListener("DOMContentLoaded", function () {


  document.querySelectorAll('.nrg-sidebar .nav-icon, .sidebar .nav-icon').forEach(icon => {
    const currentPage = window.location.pathname.split("/").pop();

    if (icon.dataset.page === currentPage) {
      icon.classList.add("active");
    }

    icon.addEventListener('click', () => {
      const page = icon.dataset.page;
      if (page) {
        window.location.href = page;
      }
    });
  });


  
  function updateTime() {
    const now = new Date();
    let use24Hour = localStorage.getItem("timeFormat") === "24";

    const timeString = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !use24Hour
    });

    const timeEl = document.getElementById("time-status");
    if (timeEl) {
      timeEl.textContent = "Time: " + timeString;
    }
  }


  
  function updateBattery() {
    if (navigator.getBattery) {
      navigator.getBattery().then(battery => {
        const batteryEl = document.getElementById('battery-status');
        if (batteryEl) {
          batteryEl.textContent = 'Battery: ' + Math.floor(battery.level * 100) + '%';
        }
      });
    } else {
      const batteryEl = document.getElementById('battery-status');
      if (batteryEl) {
        batteryEl.textContent = 'Battery: N/A';
      }
    }
  }


  
  function updatePing() {
    const pingEl = document.getElementById('ping-status');
    if (!pingEl) return;
    const start = performance.now();
    // Tiny HEAD request to the health endpoint (was: re-downloading the whole page).
    fetch('/check', { method: 'HEAD', cache: 'no-store' })
      .then(() => { pingEl.textContent = 'Ping: ' + Math.round(performance.now() - start) + ' ms'; })
      .catch(() => { pingEl.textContent = 'Ping: N/A'; });
  }

  async function weatherFor(lat, lon, tempEl) {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=964167d80cb0792b385da69d18946bd1`
    );
    const data = await res.json();
    const temp = Math.round(data.main.temp);
    tempEl.textContent = 'Temp: ' + temp + '°C';
    try { localStorage.setItem('nrg_temp_cache', JSON.stringify({ t: Date.now(), temp })); } catch (e) {}
  }

  function updateTemperature() {
    const tempEl = document.getElementById('temperature-status');
    if (!tempEl) return;

    // Reuse a recent reading instead of prompting for location / calling the API again.
    try {
      const c = JSON.parse(localStorage.getItem('nrg_temp_cache') || 'null');
      if (c && Date.now() - c.t < 600000) { tempEl.textContent = 'Temp: ' + c.temp + '°C'; return; }
    } catch (e) {}

    const fail = () => { tempEl.textContent = 'Temp: N/A'; };
    const viaIp = async () => {
      try {
        const ip = await (await fetch('https://ipapi.co/json/')).json();
        await weatherFor(ip.latitude, ip.longitude, tempEl);
      } catch (e) { fail(); }
    };
    if (!navigator.geolocation) return viaIp();
    navigator.geolocation.getCurrentPosition(
      (pos) => weatherFor(pos.coords.latitude, pos.coords.longitude, tempEl).catch(viaIp),
      viaIp,
      { timeout: 8000, maximumAge: 600000 }
    );
  }


  setInterval(() => { if (!document.hidden) updateTime(); }, 1000);
  setInterval(() => {
    if (document.hidden) return;
    updateBattery();
    updatePing();
  }, 15000);

  setInterval(() => { if (!document.hidden) updateTemperature(); }, 600000);


  updateTime();
  updateBattery();
  updatePing();
  updateTemperature();

});
