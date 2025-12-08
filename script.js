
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

/*  EVENTS PAGE */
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

// Create custom details for each event button
const eventDetails = {
    "Campus Event #1 – Club fair in Student Center": 
        "Meet all student organizations, grab free merch, and sign up for clubs! Starts at 11 AM in the Student Center Atrium.",

    "Campus Event #2 – Career Services Resume Workshop":
        "Bring your resume for a full review by Career Services. Learn formatting, wording, and get feedback. Takes place in Room 204 at 2 PM.",

    "Campus Event #3 – Homecoming Game":
        "The biggest game of the year! Free entry for students. Tailgating begins at 5 PM, kickoff at 7 PM at the Stadium.",

    "Campus Event #4 – Late Night Study Session":
        "Library stays open until 2 AM with free snacks, coffee, and tutoring available. Located in the Main Library."
};

eventButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const title = btn.textContent.trim();  
        infoBox.textContent = eventDetails[title] || "Details not found.";
        infoBox.classList.remove('d-none');
    });
});

}

/* LOCAL STORAGE + GOOGLE CALENDAR CONFIG*/

const STORAGE_KEY = 'campusAppEvents';

// In-memory representation of saved events
let eventsByDate = {};

// Google Calendar API configuration
const GOOGLE_API_KEY = 'AIzaSyDCZoxmsqlCDzhhcmiTHP3yj0ZY9LrwIQc';
const GOOGLE_CLIENT_ID = '859812526954-cr7vddj3e29fbce43o5ftu6gfc9fos51.apps.googleusercontent.com';

const GOOGLE_SCOPES = 'https://www.googleapis.com/auth/calendar.events';
const GOOGLE_DISCOVERY_DOC =
    'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';

let googleClientInited = false;  
function initCalendarPage() {
    console.log('initCalendarPage is running');  // DEBUG LINE

    // read saved events from localStorage, or default to empty object
    eventsByDate = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

    const monthSelect = document.getElementById('calMonth');
    const yearInput   = document.getElementById('calYear');
    const todayBtn    = document.getElementById('todayBtn');
    const grid        = document.getElementById('calendarGrid');
    const addBtn      = document.getElementById('addEventBtn');
    const googleBtn   = document.getElementById('googleSyncBtn');

    if (!monthSelect || !yearInput || !grid) return;

    // load Google API script on this page
    loadGoogleApiScript();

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

    // when user clicks the Google button, sync with Google Calendar
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            syncEventsWithGoogle();
        });
    }

    const selectedTitle = document.getElementById('selectedDateTitle');
    const dayEventsList = document.getElementById('dayEvents');
    const eventTitleInput = document.getElementById('eventTitle');

    // initial render
    renderCalendar();

 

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

            // show dot if we already have events stored for that day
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

/*SHARED HELPERS*/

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


// Dynamically load the Google API JS file on the calendar page
function loadGoogleApiScript() {
    if (document.getElementById('gapi-script')) return; // already added

    const script = document.createElement('script');
    script.id = 'gapi-script';
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = gapiLoaded;
    document.body.appendChild(script);
}

// Called when the gapi script has loaded
function gapiLoaded() {
    // Load the client + auth2 libraries, then initialize
    window.gapi.load('client:auth2', initGapiClient);
}

// Initialize the Calendar client with your keys
async function initGapiClient() {
    const status = document.getElementById('googleStatus');

    try {
        await gapi.client.init({
            apiKey: GOOGLE_API_KEY,
            clientId: GOOGLE_CLIENT_ID,
            discoveryDocs: [GOOGLE_DISCOVERY_DOC],
            scope: GOOGLE_SCOPES
        });

        googleClientInited = true;
        if (status) {
            status.textContent = 'Google Calendar client initialized. Click the button to sync.';
        }
    } catch (err) {
        console.error('Error initializing gapi client:', err);
        if (status) {
            status.textContent =
                'Error initializing Google API: ' +
                (err.details || err.message || JSON.stringify(err));
        }
    }
}

// Called when the user clicks "Connect to Google Calendar"
async function syncEventsWithGoogle() {
    const status = document.getElementById('googleStatus');
    if (!googleClientInited) {
        if (status) {
            status.textContent =
                'Google API is still loading. Wait a moment and try again.';
        }
        return;
    }

    try {
        const auth = gapi.auth2.getAuthInstance();

        // Ask user to sign in if they are not already
        if (!auth.isSignedIn.get()) {
            if (status) status.textContent = 'Opening Google sign-in…';
            await auth.signIn();
        }

        if (status) {
            status.textContent = 'Syncing events to your primary Google Calendar…';
        }

        const calendarId = 'primary';

        // Loop over each date and each event stored in localStorage
        const dateKeys = Object.keys(eventsByDate);
        for (const dateKey of dateKeys) {
            const eventList = eventsByDate[dateKey];

            for (const ev of eventList) {
                const eventResource = {
                    summary: ev.title,
                    start: { date: dateKey }, // all-day event
                    end:   { date: dateKey }
                };

                await gapi.client.calendar.events.insert({
                    calendarId,
                    resource: eventResource
                });
            }
        }

        if (status) {
            status.textContent =
                'Sync complete! Local events were added as all-day events to your Google Calendar.';
        }
    } catch (err) {
        console.error('Error syncing events:', err);
        if (status) {
            status.textContent =
                'Error during sync. Open the browser console for details.';
        }
    }
}
