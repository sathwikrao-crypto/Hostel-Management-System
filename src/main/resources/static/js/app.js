'use strict';

const API_URL = '/api/v1/hostel-students';

// Must match BLOCKS, ROOMS_PER_BLOCK and ROOM_PATTERN in HostelServiceImpl.java
const BLOCKS = ['A', 'B', 'C'];
const ROOMS_PER_BLOCK = 100;
const ROOM_PATTERN = /^[ABC]-([1-9][0-9]?|100)$/;
// Up to 8 digits and 2 decimals, matching DECIMAL(10,2)
const AMOUNT_PATTERN = /^[0-9]{1,8}(\.[0-9]{1,2})?$/;
const FORM_FIELDS = ['studentName', 'block', 'roomNumber', 'admissionDate', 'totalFees', 'feesPaid'];

const state = {
    students: [],        // records loaded from the backend
    editingId: null,     // null means "add", a number means "edit"
    deletingId: null,
    activeReport: null,  // function that reloads the report on screen
    reportRequest: 0,    // used to ignore out-of-date report responses
    selectedStudent: null,  // student picked from the search dropdown
    highlighted: -1,        // dropdown option chosen with the arrow keys
    editingRoom: null,      // current room of the student being edited
    roomRequest: 0          // used to ignore out-of-date room lists
};

const $ = (id) => document.getElementById(id);
let studentModal;
let deleteModal;

// ===================================================================
// Helpers
// ===================================================================

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const formatCurrency = (value) => currency.format(Number(value));

/** yyyy-MM-dd to dd-MM-yyyy (no time zone conversion). */
const formatDate = (iso) => iso.split('-').reverse().join('-');

/** Today's local date as yyyy-MM-dd. */
function todayIso() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Adds money values in paise to avoid floating point rounding errors. */
function sumAmounts(list, key) {
    return list.reduce((total, item) => total + Math.round(Number(item[key]) * 100), 0) / 100;
}

/** Creates an element. Text is set with textContent, so user data is never run as HTML. */
function el(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== '') node.textContent = text;
    return node;
}

function show(id, visible) {
    $(id).classList.toggle('d-none', !visible);
}

/** Calls the REST API and turns every failure into an Error with a readable message. */
async function apiRequest(url, options = {}) {
    let response;
    try {
        response = await fetch(url, {
            ...options,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
        });
    } catch (networkError) {
        throw new Error('Cannot reach the server. Make sure the Spring Boot application is running.');
    }
    if (response.status === 204) return null;

    const body = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error((body && body.message) || `Request failed (HTTP ${response.status})`);
        error.status = response.status;
        error.fieldErrors = (body && body.fieldErrors) || {};
        throw error;
    }
    if (body === null) throw new Error('The server sent an invalid response.');
    return body;
}

function showToast(message, type = 'success') {
    const toast = el('div', `toast align-items-center border-0 text-bg-${type}`);
    toast.setAttribute('role', type === 'success' ? 'status' : 'alert');
    const row = el('div', 'd-flex');
    row.append(el('div', 'toast-body', message));
    const close = el('button', 'btn-close btn-close-white me-2 m-auto');
    close.type = 'button';
    close.dataset.bsDismiss = 'toast';
    close.setAttribute('aria-label', 'Close');
    row.append(close);
    toast.append(row);
    $('toastContainer').append(toast);
    toast.addEventListener('hidden.bs.toast', () => toast.remove());
    new bootstrap.Toast(toast, { delay: 4000 }).show();
}

function statusBadge(pending) {
    return Number(pending) > 0
        ? el('span', 'badge text-bg-warning ms-2', 'Pending')
        : el('span', 'badge text-bg-success ms-2', 'Paid');
}

// ===================================================================
// Table building (shared by the student list and the reports)
// ===================================================================

const COLUMNS = {
    id:      { title: 'Student ID',     value: (s) => s.studentId },
    name:    { title: 'Student Name',   value: (s) => s.studentName, className: 'name-cell' },
    room:    { title: 'Room Number',    value: (s) => s.roomNumber },
    date:    { title: 'Admission Date', value: (s) => formatDate(s.admissionDate) },
    total:   { title: 'Total Fees',     value: (s) => formatCurrency(s.totalFees), className: 'text-end' },
    paid:    { title: 'Fees Paid',      value: (s) => formatCurrency(s.feesPaid), className: 'text-end' },
    pending: { title: 'Pending Fees',   value: (s) => formatCurrency(s.pendingFees), className: 'text-end',
               extra: (s) => statusBadge(s.pendingFees) }
};
const ALL_COLUMNS = ['id', 'name', 'room', 'date', 'total', 'paid', 'pending'];
const PENDING_COLUMNS = ['id', 'name', 'room', 'total', 'paid', 'pending'];

function buildRow(student, columnKeys) {
    const row = el('tr');
    columnKeys.forEach((key) => {
        const column = COLUMNS[key];
        const cell = el('td', column.className || '', String(column.value(student)));
        if (column.extra) cell.append(column.extra(student));
        row.append(cell);
    });
    return row;
}

function buildTable(students, columnKeys) {
    const wrapper = el('div', 'table-responsive');
    const table = el('table', 'table table-hover align-middle mb-0');
    const headRow = el('tr');
    columnKeys.forEach((key) => headRow.append(el('th', COLUMNS[key].className === 'text-end' ? 'text-end' : '',
        COLUMNS[key].title)));
    const head = el('thead');
    head.append(headRow);
    const body = el('tbody');
    students.forEach((s) => body.append(buildRow(s, columnKeys)));
    table.append(head, body);
    wrapper.append(table);
    return wrapper;
}

// ===================================================================
// Student list, search and dashboard
// ===================================================================

async function fetchStudents() {
    show('studentsError', false);
    show('studentsTable', false);
    show('studentsEmpty', false);
    show('studentsLoading', true);
    try {
        state.students = await apiRequest(API_URL);
        if (state.selectedStudent) {
            const id = state.selectedStudent.studentId;
            state.selectedStudent = state.students.find((s) => s.studentId === id) || null;
            $('searchInput').value = state.selectedStudent ? studentLabel(state.selectedStudent) : '';
        }
        updateDashboardStats();
        fillReportRooms();
        renderStudents();
    } catch (error) {
        state.students = [];
        updateDashboardStats(false);
        $('studentsErrorText').textContent = error.message;
        show('studentsError', true);
    } finally {
        show('studentsLoading', false);
    }
}

function matchingStudents(term) {
    const text = term.trim().toLowerCase();
    if (!text) return state.students;
    return state.students.filter((s) =>
        [s.studentName, String(s.studentId), s.roomNumber]
            .some((value) => value.toLowerCase().includes(text)));
}

function renderStudents() {
    // Keep the error message on screen if the list could not be loaded
    if (!$('studentsError').classList.contains('d-none')) return;

    const students = state.selectedStudent
        ? [state.selectedStudent]
        : matchingStudents($('searchInput').value);
    const body = $('studentsBody');
    body.replaceChildren();

    students.forEach((student) => {
        const row = buildRow(student, ALL_COLUMNS);
        const actions = el('td', 'text-center');
        actions.append(
            actionButton('Edit', 'bi-pencil-square', 'btn-outline-primary me-1',
                () => openEditStudentModal(student.studentId)),
            actionButton('Delete', 'bi-trash', 'btn-outline-danger',
                () => deleteStudent(student.studentId))
        );
        row.append(actions);
        body.append(row);
    });

    $('studentsEmptyText').textContent = state.students.length === 0
        ? 'No students yet. Click "Add Student" to create the first record.'
        : 'No students match your search.';
    show('studentsTable', students.length > 0);
    show('studentsEmpty', students.length === 0);
    show('clearSearchBtn', $('searchInput').value !== '');
}

function actionButton(label, icon, style, onClick) {
    const button = el('button', `btn btn-sm ${style}`);
    button.type = 'button';
    button.append(el('i', `bi ${icon}`), ` ${label}`);
    button.addEventListener('click', onClick);
    return button;
}

/** Cards are calculated from the API response. A dash means the data is unavailable. */
function updateDashboardStats(available = true) {
    const list = state.students;
    $('statStudents').textContent = available ? list.length : '–';
    $('statRooms').textContent = available
        ? new Set(list.map((s) => s.roomNumber).filter((room) => ROOM_PATTERN.test(room))).size
        : '–';
    $('statCollected').textContent = available ? formatCurrency(sumAmounts(list, 'feesPaid')) : '–';
    $('statPending').textContent = available ? formatCurrency(sumAmounts(list, 'pendingFees')) : '–';
}

// ===================================================================
// Search dropdown: pick an existing student by name and ID
// ===================================================================

const studentLabel = (s) => `ID ${s.studentId} - ${s.studentName}`;

/** Lists matching students. With showAll the typed text is ignored. */
function openSearchMenu(showAll = false) {
    const menu = $('searchMenu');
    const matches = matchingStudents(showAll || state.selectedStudent ? '' : $('searchInput').value);
    state.highlighted = -1;
    menu.replaceChildren();
    $('searchInput').removeAttribute('aria-activedescendant');

    matches.forEach((student) => {
        const option = el('button', 'list-group-item list-group-item-action');
        option.type = 'button';
        option.id = `studentOption${student.studentId}`;
        option.tabIndex = -1;
        option.setAttribute('role', 'option');
        option.append(el('div', 'fw-semibold', studentLabel(student)),
            el('small', '', `Room ${student.roomNumber}`));
        option.addEventListener('click', () => selectStudent(student.studentId));
        menu.append(option);
    });
    if (matches.length === 0) menu.append(el('div', 'list-group-item text-secondary', 'No matching students'));

    show('searchMenu', true);
    $('searchInput').setAttribute('aria-expanded', 'true');
}

function closeSearchMenu() {
    show('searchMenu', false);
    $('searchInput').setAttribute('aria-expanded', 'false');
    $('searchInput').removeAttribute('aria-activedescendant');
    state.highlighted = -1;
}

/** Retrieves the chosen student by ID (GET /{id}) and shows only that record. */
async function selectStudent(id) {
    closeSearchMenu();
    try {
        const student = await apiRequest(`${API_URL}/${id}`);
        state.selectedStudent = student;
        $('searchInput').value = studentLabel(student);
        renderStudents();
    } catch (error) {
        showToast(error.message, 'danger');
        if (error.status === 404) {
            clearSearch();
            await refreshAll();
        }
    }
}

function clearSearch() {
    state.selectedStudent = null;
    $('searchInput').value = '';
    closeSearchMenu();
    renderStudents();
}

function handleSearchKeys(event) {
    const isOpen = !$('searchMenu').classList.contains('d-none');
    if (event.key === 'Escape') {
        closeSearchMenu();
        return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!isOpen) openSearchMenu();
        const options = $('searchMenu').querySelectorAll('[role="option"]');
        if (options.length === 0) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        state.highlighted = state.highlighted < 0
            ? (step === 1 ? 0 : options.length - 1)
            : (state.highlighted + step + options.length) % options.length;
        options.forEach((option, index) => option.classList.toggle('active', index === state.highlighted));
        options[state.highlighted].scrollIntoView({ block: 'nearest' });
        $('searchInput').setAttribute('aria-activedescendant', options[state.highlighted].id);
        return;
    }
    if (event.key === 'Enter' && isOpen) {
        event.preventDefault();
        const options = $('searchMenu').querySelectorAll('[role="option"]');
        // Enter picks the highlighted option, or the only match
        const chosen = options[state.highlighted] || (options.length === 1 ? options[0] : null);
        if (chosen) chosen.click();
    }
}

// ===================================================================
// Blocks and rooms
// ===================================================================

function fillSelect(select, placeholder, options) {
    select.replaceChildren(new Option(placeholder, ''));
    options.forEach((option) => select.append(option));
}

function fillBlockSelect(select) {
    fillSelect(select, 'Select block', BLOCKS.map((block) => new Option(`Block ${block}`, block)));
}

/**
 * Loads the rooms of the chosen block. The next room (first empty one, counting
 * from 1) is selected automatically; the user can pick any other room with a free bed.
 */
async function loadRoomOptions() {
    const block = $('block').value;
    const select = $('roomNumber');
    const requestNumber = ++state.roomRequest;
    select.disabled = true;
    setFieldError('roomNumber', '');
    fillSelect(select, block ? 'Loading rooms…' : 'Select a block first', []);
    $('roomHint').textContent = '';
    if (!block) return;

    try {
        const data = await apiRequest(`${API_URL}/rooms?block=${block}`);
        if (requestNumber !== state.roomRequest) return;

        const current = state.editingRoom;
        fillSelect(select, 'Select room', data.rooms.map((room) => {
            const free = Math.max(room.capacity - room.occupied, 0);
            const isCurrent = room.roomNumber === current;
            let note = free === 0 ? 'full' : `${free} of ${room.capacity} beds free`;
            if (isCurrent) note = 'current room';
            const option = new Option(`${room.roomNumber} (${note})`, room.roomNumber);
            option.disabled = free === 0 && !isCurrent;
            return option;
        }));
        select.disabled = false;

        if (current && current.startsWith(`${block}-`)) {
            select.value = current;
        } else if (data.suggestedRoom) {
            select.value = data.suggestedRoom;
            $('roomHint').textContent = `Room ${data.suggestedRoom} allotted automatically.`;
        } else {
            $('roomHint').textContent = `Block ${block} is full. Choose another block.`;
        }
    } catch (error) {
        if (requestNumber !== state.roomRequest) return;
        fillSelect(select, 'Rooms unavailable', []);
        setFieldError('roomNumber', `${error.message} Select the block again to retry.`);
        $('block').value = '';
    }
}

/** Room list of the report form, with the number of occupants of each room. */
function fillReportRooms() {
    const block = $('reportBlock').value;
    const select = $('reportRoom');
    const selected = select.value;
    const options = [];
    for (let number = 1; block && number <= ROOMS_PER_BLOCK; number++) {
        const room = `${block}-${number}`;
        const count = state.students.filter((s) => s.roomNumber === room).length;
        options.push(new Option(`${room} (${count})`, room));
    }
    fillSelect(select, block ? 'Select room' : 'Select block first', options);
    select.disabled = !block;
    if (selected.startsWith(`${block}-`)) select.value = selected;
}

// ===================================================================
// Add and edit
// ===================================================================

function openAddStudentModal() {
    state.editingId = null;
    state.editingRoom = null;
    resetForm();
    $('studentModalTitle').textContent = 'Add Student';
    $('saveBtn').textContent = 'Save Student';
    studentModal.show();
}

async function openEditStudentModal(id) {
    try {
        // Load the latest values from the database
        const student = await apiRequest(`${API_URL}/${id}`);
        state.editingId = student.studentId;
        state.editingRoom = student.roomNumber;
        resetForm();
        ['studentName', 'admissionDate', 'totalFees', 'feesPaid']
            .forEach((field) => { $(field).value = student[field]; });
        if (ROOM_PATTERN.test(student.roomNumber)) {
            $('block').value = student.roomNumber.split('-')[0];
            loadRoomOptions();
        } else {
            state.editingRoom = null;
            $('roomHint').textContent =
                `Old room "${student.roomNumber}" is not in blocks A, B or C. Choose a new room.`;
        }
        $('studentModalTitle').textContent = 'Edit Student';
        $('saveBtn').textContent = 'Update Student';
        calculatePendingFeesPreview();
        studentModal.show();
    } catch (error) {
        showToast(error.message, 'danger');
        if (error.status === 404) refreshAll();
    }
}

function resetForm() {
    $('studentForm').reset();
    $('admissionDate').max = todayIso();
    clearFormErrors();
    loadRoomOptions(); // form reset cleared the block, so this empties the room list
    calculatePendingFeesPreview();
}

function clearFormErrors() {
    FORM_FIELDS.forEach((field) => setFieldError(field, ''));
    show('formError', false);
}

function setFieldError(field, message) {
    $(field).classList.toggle('is-invalid', Boolean(message));
    $(`${field}Error`).textContent = message;
}

function amountError(field, label) {
    const input = $(field);
    const text = input.value.trim();
    if (input.validity.badInput) return `${label} must be a number`;
    if (text === '') return `${label} is required`;
    if (Number(text) < 0) return `${label} cannot be negative`;
    if (!AMOUNT_PATTERN.test(text)) return `${label}: use up to 8 digits and 2 decimal places`;
    return '';
}

/** Shows a message under each wrong field. Returns true when the form is valid. */
function validateForm() {
    clearFormErrors();
    const errors = {};
    const name = $('studentName').value.trim();
    const date = $('admissionDate').value;

	if (!name) {
	    errors.studentName = 'Student name is required';
	} else if (!/^[A-Za-z ]+$/.test(name)) {
	    errors.studentName = 'Only alphabets and spaces are allowed';
	} else if (name.length > 100) {
	    errors.studentName = 'Student name cannot exceed 100 characters';
	}

    if (!$('block').value) errors.block = 'Select a block';
    else if (!ROOM_PATTERN.test($('roomNumber').value)) errors.roomNumber = 'Select a room';

    if (!date) errors.admissionDate = 'Enter a valid admission date';
    else if (date > todayIso()) errors.admissionDate = 'Admission date cannot be in the future';
    else if (date < '1900-01-01') errors.admissionDate = 'Admission date must be in 1900 or later';

    const totalError = amountError('totalFees', 'Total fees');
    const paidError = amountError('feesPaid', 'Fees paid');
    if (totalError) errors.totalFees = totalError;
    if (paidError) errors.feesPaid = paidError;
    else if (!totalError && Number($('feesPaid').value) > Number($('totalFees').value)) {
        errors.feesPaid = 'Fees paid cannot exceed total fees';
    }

    Object.entries(errors).forEach(([field, message]) => setFieldError(field, message));
    return Object.keys(errors).length === 0;
}

/** Preview only. The backend calculates the value that is actually saved. */
function calculatePendingFeesPreview() {
    const total = Math.round(Number($('totalFees').value) * 100);
    const paid = Math.round(Number($('feesPaid').value) * 100);
    const preview = $('pendingPreview');
    const invalid = total < 0 || paid < 0 || paid > total;
    preview.classList.toggle('invalid', invalid);
    if (!invalid) preview.textContent = formatCurrency((total - paid) / 100);
    else if (total < 0 || paid < 0) preview.textContent = 'Fees cannot be negative';
    else preview.textContent = 'Fees paid exceeds total fees';
}

async function saveStudent(event) {
    event.preventDefault();
    if ($('saveBtn').disabled || !validateForm()) return;

    // pendingFees is deliberately not sent
    const payload = {
        studentName: $('studentName').value.trim(),
        roomNumber: $('roomNumber').value,
        admissionDate: $('admissionDate').value,
        totalFees: $('totalFees').value.trim(),
        feesPaid: $('feesPaid').value.trim()
    };
    const editing = state.editingId !== null;
    const url = editing ? `${API_URL}/${state.editingId}` : API_URL;

    $('saveBtn').disabled = true;
    try {
        const saved = await apiRequest(url, {
            method: editing ? 'PUT' : 'POST',
            body: JSON.stringify(payload)
        });
        studentModal.hide();
        resetForm();
        showToast(`${saved.studentName} ${editing ? 'updated' : 'added'}. `
            + `Pending fees: ${formatCurrency(saved.pendingFees)}`);
        await refreshAll();
    } catch (error) {
        const fieldErrors = Object.entries(error.fieldErrors || {});
        fieldErrors.filter(([field]) => FORM_FIELDS.includes(field))
            .forEach(([field, message]) => setFieldError(field, message));
        // The room may have filled up meanwhile: reload the list
        if (error.fieldErrors && error.fieldErrors.roomNumber) {
            await loadRoomOptions();
            setFieldError('roomNumber', error.fieldErrors.roomNumber);
        }
        $('formError').textContent = error.message;
        show('formError', true);
    } finally {
        $('saveBtn').disabled = false;
    }
}

// ===================================================================
// Delete
// ===================================================================

/** Opens the confirmation dialog. Nothing is deleted until the user confirms. */
function deleteStudent(id) {
    const student = state.students.find((s) => s.studentId === id);
    if (!student) return;
    state.deletingId = id;
    $('deleteName').textContent = student.studentName;
    $('deleteId').textContent = student.studentId;
    deleteModal.show();
}

async function confirmDelete() {
    const id = state.deletingId;
    if (id === null) return;
    $('confirmDeleteBtn').disabled = true;
    try {
        await apiRequest(`${API_URL}/${id}`, { method: 'DELETE' });
        showToast(`Student ID ${id} deleted.`);
        deleteModal.hide();
        await refreshAll();
    } catch (error) {
        showToast(error.message, 'danger');
        deleteModal.hide();
        if (error.status === 404) await refreshAll();
    } finally {
        $('confirmDeleteBtn').disabled = false;
    }
}

/** Reloads the table, the cards and anything else showing student data. */
async function refreshAll() {
    await fetchStudents();
    fillReportRooms();
    if (state.activeReport) await state.activeReport();
}

// ===================================================================
// Reports
// ===================================================================

async function runReport({ title, url, columns, emptyText, showPendingTotal = false }) {
    const output = $('reportOutput');
    const requestNumber = ++state.reportRequest;
    const loading = el('div', 'state-box');
    loading.append(el('div', 'spinner-border text-info'), el('p', '', 'Generating report…'));
    output.replaceChildren(loading);

    try {
        const students = await apiRequest(url);
        if (requestNumber !== state.reportRequest) return;

        const parts = [el('h3', 'report-title', `${title} (${students.length})`)];
        if (students.length === 0) {
            parts.push(el('div', 'alert alert-secondary', emptyText));
        } else {
            parts.push(buildTable(students, columns));
        }
        if (showPendingTotal) {
            parts.push(el('div', 'alert alert-warning mt-3 fw-semibold text-end',
                `Total pending amount: ${formatCurrency(sumAmounts(students, 'pendingFees'))}`));
        }
        output.replaceChildren(...parts);
    } catch (error) {
        if (requestNumber !== state.reportRequest) return;
        output.replaceChildren(el('div', 'alert alert-danger', error.message));
    }
}

function startReport(options) {
    state.activeReport = () => runReport(options);
    return state.activeReport();
}

function loadPendingFeesReport() {
    return startReport({
        title: 'Pending Fee Defaulters',
        url: `${API_URL}/reports/pending-fees`,
        columns: PENDING_COLUMNS,
        emptyText: 'No pending fees. Every student has paid in full.',
        showPendingTotal: true
    });
}

function loadRoomReport(event) {
    event.preventDefault();
    const room = $('reportRoom').value;
    $('roomReportError').textContent = room ? '' : 'Select a block and a room';
    if (!room) return null;

    return startReport({
        title: `Occupants of Room ${room}`,
        url: `${API_URL}/reports/room?roomNo=${encodeURIComponent(room)}`,
        columns: ALL_COLUMNS,
        emptyText: `Room ${room} has no students.`
    });
}

function loadAdmissionsReport(event) {
    event.preventDefault();
    const start = $('startDate').value;
    const end = $('endDate').value;
    let message = '';
    if (!start || !end) message = 'Both start date and end date are required';
    else if (start > end) message = 'Start date cannot be after end date';
    $('dateRangeError').textContent = message;
    if (message) return null;

    const query = new URLSearchParams({ start, end });
    return startReport({
        title: `Admissions from ${formatDate(start)} to ${formatDate(end)}`,
        url: `${API_URL}/reports/admissions?${query}`,
        columns: ALL_COLUMNS,
        emptyText: 'No students were admitted in this date range.'
    });
}

// ===================================================================
// Start-up
// ===================================================================

function init() {
    studentModal = new bootstrap.Modal($('studentModal'));
    deleteModal = new bootstrap.Modal($('deleteModal'));

    $('addStudentBtn').addEventListener('click', openAddStudentModal);
	$('studentForm').addEventListener('submit', saveStudent);
    $('logoutBtn').addEventListener('click', async () => {
        try { await fetch('/logout', { method: 'POST', credentials: 'same-origin' }); }
        finally { window.location.replace('/login.html?logout'); }
    });
	// Remove invalid characters from Student Name while typing
	$('studentName').addEventListener('input', function () {
	    this.value = this.value.replace(/[^A-Za-z ]/g, '');
	    setFieldError('studentName', '');
	});
    // Remove a field's error message as soon as the user changes it
	FORM_FIELDS.filter((field) => field !== 'studentName')
	.forEach((field) => $(field).addEventListener('input', () => setFieldError(field, '')));
    $('totalFees').addEventListener('input', calculatePendingFeesPreview);
    $('feesPaid').addEventListener('input', calculatePendingFeesPreview);
    $('studentModal').addEventListener('shown.bs.modal', () => $('studentName').focus());

    $('confirmDeleteBtn').addEventListener('click', confirmDelete);
    $('deleteModal').addEventListener('hidden.bs.modal', () => { state.deletingId = null; });

    const search = $('searchInput');
    search.addEventListener('input', () => {
        state.selectedStudent = null;
        renderStudents();
        openSearchMenu();
    });
    search.addEventListener('focus', () => openSearchMenu());
    search.addEventListener('click', () => openSearchMenu());
    search.addEventListener('keydown', handleSearchKeys);
    search.addEventListener('blur', closeSearchMenu);
    // Keep the cursor in the search box while clicking or scrolling the dropdown
    $('searchMenu').addEventListener('mousedown', (event) => event.preventDefault());
    $('searchToggleBtn').addEventListener('mousedown', (event) => event.preventDefault());
    $('searchToggleBtn').addEventListener('click', () => {
        if ($('searchMenu').classList.contains('d-none')) {
            search.focus();
            openSearchMenu(true);
        } else {
            closeSearchMenu();
        }
    });
    $('clearSearchBtn').addEventListener('click', clearSearch);
    $('refreshBtn').addEventListener('click', refreshAll);
    $('retryBtn').addEventListener('click', refreshAll);

    fillBlockSelect($('block'));
    fillBlockSelect($('reportBlock'));
    fillReportRooms();
    $('block').addEventListener('change', () => {
        setFieldError('block', '');
        loadRoomOptions();
    });
    $('reportBlock').addEventListener('change', fillReportRooms);

    $('pendingReportBtn').addEventListener('click', loadPendingFeesReport);
    $('roomReportForm').addEventListener('submit', loadRoomReport);
    $('admissionsReportForm').addEventListener('submit', loadAdmissionsReport);

    // Close the mobile menu after choosing a section
    document.querySelectorAll('#sidebar .nav-link').forEach((link) => {
        link.addEventListener('click', (event) => {
            const menu = bootstrap.Offcanvas.getInstance($('sidebar'));
            if (!menu || window.innerWidth >= 992) return;
            event.preventDefault();
            $('sidebar').addEventListener('hidden.bs.offcanvas',
                () => document.querySelector(link.getAttribute('href')).scrollIntoView(), { once: true });
            menu.hide();
        });
    });

    fetchStudents();
}

document.addEventListener('DOMContentLoaded', init);
