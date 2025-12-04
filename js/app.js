// ======= NOTIFICATION SETTINGS =======
const NOTIFICATION_TIME_MORNING = 9; // 9 AM
const NOTIFICATION_LEAD_DAYS = 1; // 1 day before

// ======= STORAGE =======
const STORAGE_KEY = "vrAppointments";
let appointments = [];

// ======= DOM ELEMENTS =======
const form = document.getElementById("appointmentForm");
const titleInput = document.getElementById("title");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const venueInput = document.getElementById("venue");
const invitedByInput = document.getElementById("invitedBy");
const phoneInput = document.getElementById("phone");
const notesInput = document.getElementById("notes");
const brochureInput = document.getElementById("brochure");
const clearAllBtn = document.getElementById("clearAllBtn");
const modal = document.getElementById("imageModal");
const modalImage = document.getElementById("modalImage");
const closeModal = document.querySelector(".close-modal");
const highlightHint = document.getElementById("highlightHint");
const appointmentsContainer = document.getElementById("appointmentsContainer");
const monthYearLabel = document.getElementById("monthYear");
const calendarBody = document.getElementById("calendarBody");
const prevMonthBtn = document.getElementById("prevMonthBtn");
const nextMonthBtn = document.getElementById("nextMonthBtn");
const showAllBtn = document.getElementById("showAllBtn");
const showPendingBtn = document.getElementById("showPendingBtn");
const showCompletedBtn = document.getElementById("showCompletedBtn");

// Calendar variables
const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

const today = new Date();
let currentMonth = today.getMonth();
let currentYear = today.getFullYear();
let selectedDate = null;
let currentFilter = 'all';

// ======= NOTIFICATION FUNCTIONS =======
function scheduleAppointmentNotifications(appt) {
    if (!('Notification' in window)) return;

    const apptDate = new Date(appt.date);
    if (isNaN(apptDate.getTime())) return; // Invalid date

    // Schedule notification for one day before
    const dayBefore = new Date(apptDate);
    dayBefore.setDate(dayBefore.getDate() - NOTIFICATION_LEAD_DAYS);
    dayBefore.setHours(NOTIFICATION_TIME_MORNING, 0, 0, 0);
    
    // Schedule notification for the morning of the appointment
    const dayOf = new Date(apptDate);
    dayOf.setHours(NOTIFICATION_TIME_MORNING, 0, 0, 0);

    // Clear any existing notifications for this appointment
    clearScheduledNotifications(appt.id);

    // Schedule new notifications
    scheduleNotification(dayBefore, `Reminder: ${appt.title} is tomorrow!`, appt);
    if (dayOf > new Date()) { // Only schedule if it's in the future
        scheduleNotification(dayOf, `Reminder: ${appt.title} is today!`, appt);
    }
}

function clearScheduledNotifications(appointmentId) {
    // In a real app, you would clear the scheduled notifications here
    // For now, we'll just use the Notification API which doesn't support scheduling
}

function scheduleNotification(when, message, appt) {
    const now = new Date();
    const delay = when.getTime() - now.getTime();
    
    if (delay <= 0) return; // Don't schedule for past times

    setTimeout(() => {
        if (Notification.permission === 'granted') {
            const notification = new Notification('Appointment Reminder', {
                body: message,
                icon: 'https://cdn-icons-png.flaticon.com/512/3652/3652191.png',
                tag: `appt-${appt.id}-${when.getTime()}`
            });

            notification.onclick = function() {
                window.focus();
                // You could add code here to scroll to this appointment
            };
        }
    }, delay);
}

// ======= STORAGE FUNCTIONS =======
function loadAppointments() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        appointments = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(appointments)) appointments = [];
    } catch (e) {
        console.error("Error reading from localStorage", e);
        appointments = [];
    }
}

function saveAppointments() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

// ======= APPOINTMENT FUNCTIONS =======
function updateAppointment(updatedAppt) {
    const index = appointments.findIndex(a => a.id === updatedAppt.id);
    if (index > -1) {
        appointments[index] = updatedAppt;
        saveAppointments();
        
        // Update the specific appointment item if it exists in the DOM
        const appointmentItem = document.querySelector(`[data-appointment-id="${updatedAppt.id}"]`);
        if (appointmentItem) {
            updateAppointmentItemStatus(appointmentItem, updatedAppt.completed);
        } else {
            // If item not found, re-render everything
            renderAppointments();
            renderCalendar(currentMonth, currentYear);
        }
    }
}

function updateAppointmentItemStatus(item, isCompleted) {
    if (isCompleted) {
        item.classList.add('completed');
    } else {
        item.classList.remove('completed');
    }
    
    const statusToggle = item.querySelector('.status-toggle');
    if (statusToggle) {
        const checkbox = statusToggle.querySelector('input[type="checkbox"]');
        const span = statusToggle.querySelector('span');
        if (checkbox) checkbox.checked = isCompleted;
        if (span) span.textContent = isCompleted ? 'Completed' : 'Mark as complete';
    }
}

// ======= RENDERING FUNCTIONS =======
function formatDateDisplay(isoDate) {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-");
    const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
    const options = { day: "2-digit", month: "short", year: "numeric" };
    return dateObj.toLocaleDateString(undefined, options);
}

function renderAppointments() {
    appointmentsContainer.innerHTML = "";

    if (appointments.length === 0) {
        const div = document.createElement("div");
        div.className = "no-appointments";
        div.textContent = "No appointments yet. Add from the form above.";
        appointmentsContainer.appendChild(div);
        return;
    }

    // Sort by date + time
    const sorted = [...appointments].sort((a, b) => {
        const aKey = (a.date || "") + (a.time || "");
        const bKey = (b.date || "") + (b.time || "");
        return aKey.localeCompare(bKey);
    });

    for (const appt of sorted) {
        const item = document.createElement("div");
        item.className = `appointment-item ${appt.completed ? 'completed' : ''}`;
        item.dataset.appointmentId = appt.id;
        item.dataset.appointmentDate = appt.date;

        const header = document.createElement("div");
        header.className = "appointment-item-header";

        const titleEl = document.createElement("div");
        titleEl.className = "appointment-title";
        titleEl.textContent = appt.title || "Untitled";

        const statusBadge = document.createElement("span");
        statusBadge.className = `status-badge ${appt.completed ? 'completed' : 'pending'}`;
        statusBadge.textContent = appt.completed ? 'Completed' : 'Pending';
        titleEl.appendChild(statusBadge);

        const dateTimeEl = document.createElement("div");
        dateTimeEl.className = "appointment-datetime";
        const dateStr = appt.date ? formatDateDisplay(appt.date) : "";
        const timeStr = appt.time || "";
        dateTimeEl.textContent = dateStr + (timeStr ? " • " + timeStr : "");

        header.appendChild(titleEl);
        header.appendChild(dateTimeEl);

        const meta = document.createElement("div");
        meta.className = "appointment-meta";

        const pieces = [];
        if (appt.venue) pieces.push("Venue: " + appt.venue);
        if (appt.invitedBy) pieces.push("Invited by: " + appt.invitedBy);
        if (appt.phone) pieces.push("Phone: " + appt.phone);

        meta.textContent = pieces.join(" | ");

        const notes = document.createElement("div");
        notes.className = "appointment-notes";
        if (appt.notes) {
            notes.textContent = "Notes: " + appt.notes;
        }

        item.appendChild(header);
        if (pieces.length > 0) item.appendChild(meta);
        if (appt.notes) item.appendChild(notes);

        // Add brochure link if exists
        if (appt.brochure) {
            const brochureLink = document.createElement('a');
            brochureLink.className = 'brochure-link';
            brochureLink.textContent = '📎 View Brochure';
            brochureLink.onclick = (e) => {
                e.preventDefault();
                modalImage.src = appt.brochure;
                modal.style.display = 'flex';
            };
            item.appendChild(brochureLink);
        }

        // Add action buttons
        const actionsDiv = document.createElement('div');
        actionsDiv.className = `appointment-actions ${appt.completed ? 'completed' : ''}`;
        
        // Add status toggle
        const statusToggle = document.createElement('label');
        statusToggle.className = 'status-toggle';
        statusToggle.innerHTML = `
            <input type="checkbox" ${appt.completed ? 'checked' : ''}>
            <span>${appt.completed ? 'Completed' : 'Mark as complete'}</span>
        `;
        statusToggle.onchange = (e) => {
            const isChecked = e.target.checked;
            const updatedAppt = { ...appt, completed: isChecked, updatedAt: new Date().toISOString() };
            updateAppointment(updatedAppt);
        };
        actionsDiv.appendChild(statusToggle);

        // Edit button
        const editBtn = document.createElement('button');
        editBtn.className = 'btn-edit';
        editBtn.textContent = '✏️ Edit';
        editBtn.onclick = (e) => {
            e.stopPropagation();
            item.classList.add('edit-mode');
            
            // Scroll to the edit form
            const editForm = item.querySelector('.edit-form');
            if (editForm) {
                editForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        };
        actionsDiv.appendChild(editBtn);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = '🗑️ Delete';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            if (confirm('Are you sure you want to delete this appointment?')) {
                const index = appointments.findIndex(a => a.id === appt.id);
                if (index > -1) {
                    appointments.splice(index, 1);
                    saveAppointments();
                    renderAppointments();
                    renderCalendar(currentMonth, currentYear);
                }
            }
        };
        actionsDiv.appendChild(deleteBtn);

        // Edit form
        const editForm = document.createElement('div');
        editForm.className = 'edit-form';
        editForm.style.display = 'none';
        
        const form = document.createElement('div');
        form.innerHTML = `
            <div class="form-group">
                <input type="text" class="edit-title" value="${escapeHtml(appt.title || '')}" placeholder="Appointment Title" required>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 8px;">
                <div class="form-group">
                    <input type="date" class="edit-date" value="${appt.date || ''}" required>
                </div>
                <div class="form-group">
                    <input type="time" class="edit-time" value="${appt.time || ''}">
                </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 8px;">
                <div class="form-group">
                    <input type="text" class="edit-venue" value="${escapeHtml(appt.venue || '')}" placeholder="Venue">
                </div>
                <div class="form-group">
                    <input type="text" class="edit-invitedBy" value="${escapeHtml(appt.invitedBy || '')}" placeholder="Invited By">
                </div>
            </div>
            <div class="form-group">
                <input type="tel" class="edit-phone" value="${escapeHtml(appt.phone || '')}" placeholder="Phone Number">
            </div>
            <div class="form-group">
                <textarea class="edit-notes" placeholder="Notes">${escapeHtml(appt.notes || '')}</textarea>
            </div>
            <div class="form-group">
                <input type="file" class="edit-brochure" accept="image/*">
                <div class="helper-text">Leave empty to keep current brochure</div>
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px;">
                <button type="button" class="btn-cancel-edit">Cancel</button>
                <button type="button" class="btn-save-edit">Save Changes</button>
            </div>
        `;

        // Set up edit form handlers
        const cancelBtn = form.querySelector('.btn-cancel-edit');
        cancelBtn.onclick = (e) => {
            e.stopPropagation();
            item.classList.remove('edit-mode');
        };

        const saveBtn = form.querySelector('.btn-save-edit');
        saveBtn.onclick = (e) => {
            e.stopPropagation();
            
            const updatedAppt = {
                ...appt,
                title: form.querySelector('.edit-title').value.trim(),
                date: form.querySelector('.edit-date').value,
                time: form.querySelector('.edit-time').value,
                venue: form.querySelector('.edit-venue').value.trim(),
                invitedBy: form.querySelector('.edit-invitedBy').value.trim(),
                phone: form.querySelector('.edit-phone').value.trim(),
                notes: form.querySelector('.edit-notes').value.trim(),
                updatedAt: new Date().toISOString()
            };

            // Handle brochure update if a new file is selected
            const brochureFile = form.querySelector('.edit-brochure').files[0];
            if (brochureFile) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    updatedAppt.brochure = e.target.result;
                    updateAppointment(updatedAppt);
                    item.classList.remove('edit-mode');
                };
                reader.readAsDataURL(brochureFile);
            } else {
                updateAppointment(updatedAppt);
                item.classList.remove('edit-mode');
            }
        };

        editForm.appendChild(form);
        item.appendChild(editForm);
        item.appendChild(actionsDiv);

        // Toggle edit form when clicking on the appointment
        item.addEventListener('click', (e) => {
            if (!e.target.closest('.edit-form') && !e.target.closest('button')) {
                item.classList.toggle('edit-mode');
            }
        });

        // Toggle edit form display when edit-mode class changes
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class') {
                    const isEditMode = item.classList.contains('edit-mode');
                    editForm.style.display = isEditMode ? 'block' : 'none';
                    
                    // Scroll to the edit form when opening
                    if (isEditMode) {
                        setTimeout(() => {
                            editForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }, 100);
                    }
                }
            });
        });
        
        observer.observe(item, { attributes: true });

        appointmentsContainer.appendChild(item);
    }
    
    // Apply current filter after rendering
    filterAppointments(currentFilter);
}

// Helper function to escape HTML
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ======= CALENDAR FUNCTIONS =======
function getAppointmentsForDate(isoDate) {
    return appointments.filter(a => a.date === isoDate);
}

function renderCalendar(month, year) {
    // Clear previous calendar
    calendarBody.innerHTML = "";
    
    // Set the month and year in the header
    monthYearLabel.textContent = `${monthNames[month]} ${year}`;
    
    // Get the first day of the month (0-6, where 0 is Sunday)
    const firstDay = new Date(year, month, 1).getDay();
    
    // Get the number of days in the month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Get the number of days in the previous month
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    // Calculate the number of rows needed
    const totalDays = daysInMonth + firstDay;
    const rows = Math.ceil(totalDays / 7);
    
    let date = 1;
    let nextMonthDay = 1;
    
    // Create calendar rows
    for (let i = 0; i < rows; i++) {
        const row = document.createElement("tr");
        
        // Create cells for each day of the week
        for (let j = 0; j < 7; j++) {
            const cell = document.createElement("td");
            
            // Empty cells before the first day of the month
            if (i === 0 && j < firstDay) {
                const prevMonthDay = daysInPrevMonth - (firstDay - j - 1);
                cell.innerHTML = `<span class="other-month">${prevMonthDay}</span>`;
                cell.classList.add("other-month");
            }
            // Cells for the current month
            else if (date <= daysInMonth) {
                const day = date;
                const currentDate = new Date(year, month, day);
                const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                
                // Check if this is today
                const today = new Date();
                const isToday = day === today.getDate() && 
                               month === today.getMonth() && 
                               year === today.getFullYear();
                
                // Check if there are appointments on this day
                const appointmentsForDay = getAppointmentsForDate(isoDate);
                const hasAppointments = appointmentsForDay.length > 0;
                
                // Create the day cell content
                const dayContent = document.createElement("div");
                dayContent.className = "day-content";
                
                const dayNumber = document.createElement("span");
                dayNumber.className = "day-number";
                dayNumber.textContent = day;
                
                if (isToday) {
                    dayNumber.classList.add("today");
                }
                
                dayContent.appendChild(dayNumber);
                
                // Add appointment indicators
                if (hasAppointments) {
                    cell.classList.add("has-appointment");
                    
                    const appointmentCount = document.createElement("div");
                    appointmentCount.className = "appointment-count";
                    appointmentCount.textContent = appointmentsForDay.length;
                    dayContent.appendChild(appointmentCount);
                    
                    // Add click handler to show appointments for this date
                    cell.addEventListener("click", () => {
                        // Remove highlight from all cells
                        document.querySelectorAll("#calendarBody td").forEach(cell => {
                            cell.classList.remove("selected");
                        });
                        
                        // Highlight the selected cell
                        cell.classList.add("selected");
                        
                        // Filter appointments for the selected date
                        filterAppointmentsByDate(isoDate);
                        
                        // Update the hint text
                        const dateStr = currentDate.toLocaleDateString(undefined, { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                        });
                        
                        highlightHint.textContent = `Showing appointments for ${dateStr}`;
                        highlightHint.style.display = "block";
                        
                        // Scroll to appointments
                        document.querySelector("#appointmentsContainer").scrollIntoView({ 
                            behavior: "smooth", 
                            block: "start" 
                        });
                    });
                }
                
                cell.appendChild(dayContent);
                
                // Add a visual indicator for the current date
                if (isToday) {
                    cell.classList.add("current-day");
                }
                
                date++;
            }
            // Empty cells after the last day of the month
            else {
                cell.innerHTML = `<span class="other-month">${nextMonthDay}</span>`;
                cell.classList.add("other-month");
                nextMonthDay++;
            }
            
            row.appendChild(cell);
        }
        
        calendarBody.appendChild(row);
    }
}

// ======= FILTER FUNCTIONS =======
function filterAppointmentsByDate(isoDate) {
    const items = document.querySelectorAll(".appointment-item");
    let hasMatches = false;
    
    items.forEach(item => {
        const itemDate = item.dataset.appointmentDate;
        if (itemDate === isoDate) {
            item.style.display = "";
            hasMatches = true;
        } else {
            item.style.display = "none";
        }
    });
    
    // Show a message if no appointments found
    const noAppointments = document.querySelector(".no-appointments");
    if (noAppointments) {
        noAppointments.textContent = hasMatches 
            ? "No appointments match the selected filter." 
            : "No appointments yet. Add from the form above.";
    }
    
    return hasMatches;
}

function filterAppointments(filter) {
    currentFilter = filter;
    const items = document.querySelectorAll(".appointment-item");
    let visibleCount = 0;
    
    items.forEach(item => {
        const isCompleted = item.classList.contains("completed");
        let shouldShow = true;
        
        switch (filter) {
            case 'pending':
                shouldShow = !isCompleted;
                break;
            case 'completed':
                shouldShow = isCompleted;
                break;
            // 'all' or any other value shows all items
        }
        
        if (shouldShow) {
            item.style.display = "";
            visibleCount++;
        } else {
            item.style.display = "none";
        }
    });
    
    // Update active filter button
    document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
    });
    
    const activeBtn = document.querySelector(`.filter-btn[data-filter="${filter}"]`);
    if (activeBtn) {
        activeBtn.classList.add("active");
    }
    
    // Show a message if no appointments match the filter
    const noAppointments = document.querySelector(".no-appointments");
    if (noAppointments) {
        noAppointments.textContent = visibleCount === 0 
            ? `No ${filter} appointments.` 
            : "No appointments yet. Add from the form above.";
    }
}

// ======= EVENT LISTENERS =======
// Form submission
form.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const title = titleInput.value.trim();
    const date = dateInput.value;
    const time = timeInput.value;
    const venue = venueInput.value.trim();
    const invitedBy = invitedByInput.value.trim();
    const phone = phoneInput.value.trim();
    const notes = notesInput.value.trim();
    const brochureFile = brochureInput.files[0];
    
    if (!title || !date) {
        alert("Please fill in the required fields (Title and Date).");
        return;
    }
    
    // If there's a brochure file, read it as data URL
    if (brochureFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const brochureDataUrl = e.target.result;
            saveAppointment({
                title, date, time, venue, invitedBy, phone, notes,
                brochure: brochureDataUrl
            });
        };
        reader.readAsDataURL(brochureFile);
    } else {
        saveAppointment({
            title, date, time, venue, invitedBy, phone, notes,
            brochure: null
        });
    }
});

function saveAppointment(apptData) {
    const newAppointment = {
        id: Date.now(),
        title: apptData.title,
        date: apptData.date,
        time: apptData.time,
        venue: apptData.venue,
        invitedBy: apptData.invitedBy,
        phone: apptData.phone,
        notes: apptData.notes,
        brochure: apptData.brochure,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    appointments.push(newAppointment);
    saveAppointments();
    
    // Reset form
    form.reset();
    
    // Reset file input
    brochureInput.value = "";
    
    // Re-render the UI
    renderAppointments();
    renderCalendar(currentMonth, currentYear);
    
    // Schedule notifications for the new appointment
    scheduleAppointmentNotifications(newAppointment);
    
    // Show success message
    alert("Appointment saved successfully!");
}

// Clear all appointments
clearAllBtn.addEventListener("click", () => {
    if (appointments.length === 0) {
        alert("There are no appointments to clear.");
        return;
    }
    
    const confirmClear = confirm("Are you sure you want to delete ALL appointments? This cannot be undone.");
    if (confirmClear) {
        appointments = [];
        saveAppointments();
        renderAppointments();
        renderCalendar(currentMonth, currentYear);
        alert("All appointments have been deleted.");
    }
});

// Calendar navigation
prevMonthBtn.addEventListener("click", () => {
    currentMonth--;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    renderCalendar(currentMonth, currentYear);});

nextMonthBtn.addEventListener("click", () => {
    currentMonth++;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    renderCalendar(currentMonth, currentYear);
});

// Filter buttons
document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
        const filter = e.target.dataset.filter;
        if (filter) {
            filterAppointments(filter);
        }
    });
});

// Clear date filter
highlightHint.addEventListener("click", () => {
    // Remove highlight from all cells
    document.querySelectorAll("#calendarBody td").forEach(cell => {
        cell.classList.remove("selected");
    });
    
    // Reset the filter
    filterAppointments(currentFilter);
    
    // Hide the hint
    highlightHint.style.display = "none";
});

// Modal close button
closeModal.addEventListener("click", () => {
    modal.style.display = "none";
});

// Close modal when clicking outside the image
window.addEventListener("click", (e) => {
    if (e.target === modal) {
        modal.style.display = "none";
    }
});

// ======= INITIALIZATION =======
function init() {
    // Request notification permission
    if ('Notification' in window) {
        if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }
    
    // Load appointments from storage
    loadAppointments();
    
    // Set today's date in the date picker
    const todayFormatted = today.toISOString().split('T')[0];
    dateInput.value = todayFormatted;
    dateInput.min = todayFormatted; // Prevent selecting past dates
    
    // Initial render
    renderAppointments();
    renderCalendar(currentMonth, currentYear);
    
    // Schedule notifications for existing appointments
    appointments.forEach(appt => {
        if (!appt.completed) {
            scheduleAppointmentNotifications(appt);
        }
    });
}

// Start the application
init();
