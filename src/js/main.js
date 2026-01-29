document.addEventListener('DOMContentLoaded', () => {
    const countrySelect = document.getElementById('global-country');
    const citySelect = document.getElementById('global-city');
    const yearSelect = document.getElementById('global-year');
    const searchBtn = document.getElementById('global-search-btn');
    const countryInfoSection = document.getElementById('dashboard-country-info-section');
    const navLinks = document.querySelectorAll('.nav-item'); 
    const allViews = document.querySelectorAll('.view');
    const pageTitle = document.getElementById('page-title');

    const TICKETMASTER_KEY = 'VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y';
    const EXCHANGE_KEY = '805842951e5953ad31497176';

    let countryTimeZoneOffset = 0;

    function switchView(viewName) {
        allViews.forEach(view => {
            view.style.display = 'none';
            view.classList.remove('active');
        });
        const targetView = document.getElementById(`${viewName}-view`);
        if (targetView) {
            targetView.style.setProperty('display', 'block', 'important');
            setTimeout(() => targetView.classList.add('active'), 10);
            if (pageTitle) pageTitle.textContent = viewName.replace('-', ' ').toUpperCase();
        }
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('data-view') === viewName);
        });
    }

    async function initCountries() {
        try {
            const response = await fetch('https://restcountries.com/v3.1/all?fields=name,cca2,latlng,capital,currencies,timezones');
            const countries = await response.json();
            countries.sort((a, b) => a.name.common.localeCompare(b.name.common));
            countrySelect.innerHTML = '<option value="">Select Country</option>';
            countries.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.cca2;
                opt.dataset.capital = c.capital ? c.capital[0] : 'N/A';
                opt.dataset.lat = c.latlng ? c.latlng[0] : 0;
                opt.dataset.lon = c.latlng ? c.latlng[1] : 0;
                opt.dataset.currency = c.currencies ? Object.keys(c.currencies)[0] : 'USD';
                opt.dataset.tz = c.timezones ? c.timezones[0] : 'UTC+00:00';
                opt.textContent = c.name.common;
                countrySelect.appendChild(opt);
            });
        } catch (e) { console.error(e); }
    }

    async function updateCountryUI(code) {
        try {
            const response = await fetch(`https://restcountries.com/v3.1/alpha/${code}`);
            const [data] = await response.json();
            document.querySelector('.dashboard-country-flag').src = data.flags.svg;
            document.querySelector('.dashboard-country-title h3').textContent = data.name.common;
            document.querySelector('.official-name').textContent = data.name.official;
            const detailValues = document.querySelectorAll('.dashboard-country-detail .value');
            if (detailValues.length >= 7) {
                detailValues[0].textContent = data.capital ? data.capital[0] : 'N/A';
                detailValues[1].textContent = data.population.toLocaleString();
                detailValues[2].textContent = `${data.area.toLocaleString()} km²`;
                detailValues[3].textContent = data.continents[0];
                detailValues[4].textContent = `${data.idd.root}${data.idd.suffixes ? data.idd.suffixes[0] : ''}`;
                detailValues[5].textContent = data.car.side;
                detailValues[6].textContent = data.startOfWeek;
            }
            const tz = data.timezones[0];
            const match = tz.match(/[+-]\d+/);
            countryTimeZoneOffset = match ? parseInt(match[0]) : 0;
        } catch (e) { console.error(e); }
    }

    async function fetchHolidays(code, year) {
        const container = document.getElementById('holidays-content');
        if (!container) return;
        container.innerHTML = '<div class="loading">Loading...</div>';
        try {
            const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`);
            const data = await res.json();
            if (data && data.length > 0) {
                container.innerHTML = data.map(h => `
                    <div class="holiday-card">
                        <div class="holiday-date">
                            <span class="day">${h.date.split('-')[2]}</span>
                            <span class="month">${new Date(h.date).toLocaleString('en', {month:'short'})}</span>
                        </div>
                        <div class="holiday-info">
                            <h4>${h.localName}</h4>
                            <p>${h.name}</p>
                        </div>
                    </div>`).join('');
            } else { container.innerHTML = '<p>No holidays found.</p>'; }
        } catch (e) { container.innerHTML = '<p>Error loading holidays.</p>'; }
    }

    async function fetchEvents(code, city) {
        const container = document.getElementById('events-content');
        if (!container) return;
        container.innerHTML = '<div class="loading">Searching...</div>';
        try {
            const res = await fetch(`https://app.ticketmaster.com/discovery/v2/events.json?apikey=${TICKETMASTER_KEY}&countryCode=${code.toUpperCase()}&size=12`);
            const data = await res.json();
            if (data._embedded) {
                container.innerHTML = data._embedded.events.map(ev => `
                    <div class="event-card">
                        <img src="${ev.images[0].url}" alt="event">
                        <div class="event-info">
                            <h4>${ev.name}</h4>
                            <p>${ev.dates.start.localDate}</p>
                        </div>
                    </div>`).join('');
            } else { container.innerHTML = '<p>No events found.</p>'; }
        } catch (e) { container.innerHTML = '<p>Error loading events.</p>'; }
    }

    const convertBtn = document.querySelector('.btn-convert');
    if (convertBtn) {
        convertBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const amountBox = document.querySelector('.amount-box');
            const amount = amountBox ? amountBox.innerText.trim() : "1";
            const from = document.querySelector('select[name="from"]').value;
            const to = document.querySelector('select[name="to"]').value;
            const totalResultDisplay = document.querySelector('.total-result');
            const convertedAmountDisplay = document.querySelector('.converted-amount');
            
            convertBtn.innerHTML = '...';
            try {
                const response = await fetch(`https://v6.exchangerate-api.com/v6/${EXCHANGE_KEY}/pair/${from}/${to}/${amount}`);
                const data = await response.json();
                if (data.result === "success") {
                    if (convertedAmountDisplay) convertedAmountDisplay.textContent = amount;
                    if (totalResultDisplay) totalResultDisplay.textContent = data.conversion_result.toLocaleString(undefined, { minimumFractionDigits: 2 });
                    document.querySelector('.exchange-rate-info p').innerHTML = `1 ${from} = ${data.conversion_rate.toFixed(2)} ${to}`;
                }
            } catch (error) { console.error(error); }
            finally { convertBtn.innerHTML = 'Convert'; }
        });
    }

    searchBtn.addEventListener('click', async () => {
        const code = countrySelect.value;
        if (!code) return;
        const selected = countrySelect.options[countrySelect.selectedIndex];
        const city = selected.dataset.capital;
        const year = yearSelect.value || new Date().getFullYear();

        document.getElementById('selected-country-flag').src = `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
        document.getElementById('selected-country-name').textContent = selected.text;
        
        countryInfoSection.style.display = 'block';
        await updateCountryUI(code);
        fetchHolidays(code, year);
        fetchEvents(code, city);
        switchView('dashboard');
    });

    countrySelect.addEventListener('change', () => {
        const selected = countrySelect.options[countrySelect.selectedIndex];
        if (selected.value) citySelect.innerHTML = `<option value="${selected.dataset.capital}">${selected.dataset.capital}</option>`;
    });

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(link.getAttribute('data-view'));
        });
    });

    function updateTimers() {
        const now = new Date();
        const countryTimeEl = document.getElementById('country-local-time');
        if (countryTimeEl) {
            const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
            const countryTime = new Date(utc + (3600000 * countryTimeZoneOffset));
            countryTimeEl.textContent = countryTime.toLocaleTimeString();
        }
    }

    initCountries();
    switchView('dashboard');
    setInterval(updateTimers, 1000);
});