
// Shared JavaScript for all pages in the Campus Life App.

// Run after the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;

    if (page === 'events') {
        initEventsPage();
    } else if (page === 'calendar') {
        initCalendarPage();
    } else {
        console.log('Home page loaded');
    }
});
function initEventsPage() {
    const searchInput = document.getElementById('eventSearch');
    const eventButtons = document.querySelectorAll('.event-btn');
    const infoBox = document.getElementById('eventInfo');

    if (!searchInput) return;

    // filter list as user types 
    searchInput.addEventListener('keyup', () => {
        const term = searchInput.value.toLowerCase();
        eventButtons.forEach(btn => {
            const matches = btn.textContent.toLowerCase().includes(term);
            btn.style.display = matches ? 'block' : 'none';
        });
    });

    // clicking an event shows more info in the info box
    eventButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            infoBox.textContent =
                `Placeholder: More details about "${btn.textContent.trim()}" will go here.`;
            infoBox.classList.remove('d-none');
        });
    });
}


const STORAGE_KEY = 'campusAppEvents';

// In-memory representation of saved events
let eventsByDate = {};

function initCalendarPage() {
    // read saved events from localStorage, or default to empty object
    eventsByDate = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

    const monthSelect = document.getElementById('calMonth');
    const yearInput   = document.getElementById('calYear');
    const todayBtn    = document.getElementById('todayBtn');
    const grid        = document.getElementById('calendarGrid');
    const addBtn      = document.getElementById('addEventBtn');
    const googleBtn   = document.getElementById('googleSyncBtn');

    if (!monthSelect || !yearInput || !grid) return;

    /* ---------- calendar setup ---------- */
    const monthNames = [
        'January','February','March','April','May','June',
        'July','August','September','October','November','December'
    ];

    // populate <select> with month names
    monthNames.forEach((name, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = name;
        monthSelect.appendChild(opt);
    });

    const today = new Date();
    let currentYear = today.getFullYear();
    let currentMonthIndex = today.getMonth();
    let selectedDateStr = null; // "YYYY-MM-DD"

    monthSelect.value = currentMonthIndex;
    yearInput.value = currentYear;

    // when user changes month/year, re-render the calendar grid
    monthSelect.addEventListener('change', () => {
        currentMonthIndex = parseInt(monthSelect.value, 10);
        renderCalendar();
    });
    yearInput.addEventListener('change', () => {
        currentYear = parseInt(yearInput.value, 10);
        renderCalendar();
    });

    todayBtn.addEventListener('click', () => {
        const now = new Date();
        currentYear = now.getFullYear();
        currentMonthIndex = now.getMonth();
        monthSelect.value = currentMonthIndex;
        yearInput.value = currentYear;
        renderCalendar();
        selectDate(dateToKey(now));
    });

    addBtn.addEventListener('click', () => {
        addEventToSelectedDay(selectedDateStr);
    });

    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            connectGoogleCalendarPlaceholder();
        });
    }

    const selectedTitle = document.getElementById('selectedDateTitle');
    const dayEventsList = document.getElementById('dayEvents');
    const eventTitleInput = document.getElementById('eventTitle');

    // initial render
    renderCalendar();

    /* helper functions  */

    function renderCalendar() {
        grid.innerHTML = '';

        // weekday headers
        const weekdayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        weekdayNames.forEach(d => {
            const header = document.createElement('div');
            header.className = 'day-name';
             header.textContent = d;
            grid.appendChild(header);
        });

        const firstDay = new Date(currentYear, currentMonthIndex, 1);
        const startingWeekday = firstDay.getDay();
        const daysInMonth = new Date(currentYear, currentMonthIndex + 1, 0).getDate();

        // empty cells before day 1
        for (let i = 0; i < startingWeekday; i++) {
            const blank = document.createElement('div');
            grid.appendChild(blank);
        }

        // actual day cells
        for (let d = 1; d <= daysInMonth; d++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell';
            cell.textContent = d;

            const dateObj = new Date(currentYear, currentMonthIndex, d);
            const key = dateToKey(dateObj);
            cell.dataset.dateKey = key;

            // show dot if I already have events stored for that day
            if (eventsByDate[key] && eventsByDate[key].length > 0) {
                const dot = document.createElement('div');
                dot.className = 'dot';
                cell.appendChild(dot);
            }

            // clicking a cell selects that date
            cell.addEventListener('click', () => {
                selectDate(key);
            });

            grid.appendChild(cell);
        }

        // if selected date is in this month highlight it
        highlightSelectedCell();
    }

    function selectDate(dateKey) {
        selectedDateStr = dateKey;
        highlightSelectedCell();

        selectedTitle.textContent = `Events on ${dateKey}`;
        renderDayEvents();
    }

    function highlightSelectedCell() {
        document.querySelectorAll('.day-cell').forEach(c => c.classList.remove('selected'));
        if (!selectedDateStr) return;
        const cell = document.querySelector(`.day-cell[data-date-key="${selectedDateStr}"]`);
        if (cell) cell.classList.add('selected');
    }

    function renderDayEvents() {
        dayEventsList.innerHTML = '';
        const events = eventsByDate[selectedDateStr] || [];

        if (events.length === 0) {
            const li = document.createElement('li');
            li.textContent = '(No events yet – click Add to create one.)';
            dayEventsList.appendChild(li);
            return;
        }

        events.forEach((ev, index) => {
             const li = document.createElement('li');
            li.textContent = ev.title;

            // click once to delete (simple UX)
            li.addEventListener('click', () => {
                if (confirm('Delete this event?')) {
                    events.splice(index, 1);
                    if (events.length === 0) {
                        delete eventsByDate[selectedDateStr];
                    }
                    saveEvents();
                     renderCalendar();
                    renderDayEvents();
                }
            });

            dayEventsList.appendChild(li);
        });
    }

    function addEventToSelectedDay(dateKey) {
        if (!dateKey) {
            alert('Click a day on the calendar first.');
            return;
        }

        const title = eventTitleInput.value.trim();
        if (!title) return;

        if (!eventsByDate[dateKey]) {
            eventsByDate[dateKey] = [];
        }
        eventsByDate[dateKey].push({
            title,
            created: Date.now()
        });

         eventTitleInput.value = '';
        saveEvents();
        renderCalendar();
        renderDayEvents();
    }
}
  // convert a Date object to "YYYY-MM-DD"
function dateToKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// persist events to localStorage
function saveEvents() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsByDate));
}


function connectGoogleCalendarPlaceholder() {
    const status = document.getElementById('googleStatus');
    if (!status) return;

    status.textContent =
         'Attempting to connect... (placeholder only – API keys and OAuth setup needed).';

    alert('Google Calendar integration is not finished yet, but the buttons are set up.');
}
