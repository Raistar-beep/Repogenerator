/*
 * Patient Report Generator - Frontend Logic
 * Handles form validation, AJAX submission to Flask backend,
 * and dynamic report rendering.
 */

// ======================== DOM REFERENCES ========================
const patientForm = document.getElementById("patientForm");
const btnGenerate = document.getElementById("btnGenerate");
const btnContent = btnGenerate.querySelector(".btn-content");
const btnLoading = btnGenerate.querySelector(".btn-loading");

const reportCard = document.getElementById("reportCard");
const reportBody = document.getElementById("reportBody");
const reportSubtitle = document.getElementById("reportSubtitle");
const emptyState = document.getElementById("emptyState");
const btnPrint = document.getElementById("btnPrint");
const btnNew = document.getElementById("btnNew");
const toastContainer = document.getElementById("toastContainer");

// Field references for validation
const fields = {
    patientName: document.getElementById("patientName"),
    age: document.getElementById("age"),
    gender: document.getElementById("gender"),
    symptoms: document.getElementById("symptoms"),
    diagnosis: document.getElementById("diagnosis"),
    medicines: document.getElementById("medicines"),
};

// ======================== VALIDATION ========================

/**
 * Validates a single field and shows/hides its error message.
 * Returns true if valid, false otherwise.
 */
function validateField(name) {
    const input = fields[name];
    const errorEl = document.getElementById(`error-${name}`);
    let message = "";

    switch (name) {
        case "patientName":
            if (!input.value.trim()) message = "Patient name is required.";
            break;
        case "age": {
            const val = input.value.trim();
            if (!val) {
                message = "Age is required.";
            } else {
                const num = Number(val);
                if (!Number.isInteger(num) || num <= 0) {
                    message = "Age must be a positive whole number.";
                } else if (num > 150) {
                    message = "Please enter a valid age.";
                }
            }
            break;
        }
        case "gender":
            if (!input.value) message = "Please select a gender.";
            break;
        case "symptoms":
            if (!input.value.trim()) message = "Please describe the symptoms.";
            break;
        case "diagnosis":
            if (!input.value.trim()) message = "Diagnosis is required.";
            break;
        case "medicines":
            if (!input.value.trim()) message = "Please list the prescribed medicines.";
            break;
    }

    // Update UI
    if (message) {
        input.classList.add("invalid");
        errorEl.textContent = message;
        return false;
    } else {
        input.classList.remove("invalid");
        errorEl.textContent = "";
        return true;
    }
}

/**
 * Validates all fields. Returns true only if every field passes.
 */
function validateAll() {
    let allValid = true;
    for (const name of Object.keys(fields)) {
        if (!validateField(name)) allValid = false;
    }
    return allValid;
}

// Attach real-time validation on blur for each field
Object.keys(fields).forEach((name) => {
    fields[name].addEventListener("blur", () => validateField(name));
    // Clear error on input
    fields[name].addEventListener("input", () => {
        if (fields[name].classList.contains("invalid")) {
            validateField(name);
        }
    });
});

// ======================== TOAST SYSTEM ========================

/**
 * Shows a toast notification that auto-dismisses after a delay.
 * @param {string} message - The message to display
 * @param {"error"|"success"} type - Toast type
 * @param {number} duration - Auto-dismiss time in ms
 */
function showToast(message, type = "error", duration = 4000) {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    // Pick icon based on type
    const iconName = type === "error" ? "alert-circle" : "check-circle-2";

    toast.innerHTML = `
        <i data-lucide="${iconName}" class="toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Re-initialize Lucide for the new icon
    if (window.lucide) lucide.createIcons({ nodes: [toast] });

    // Auto-dismiss
    setTimeout(() => {
        toast.classList.add("toast-out");
        toast.addEventListener("animationend", () => toast.remove());
    }, duration);
}

// ======================== FORM SUBMISSION ========================

patientForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Step 1: Validate all fields
    if (!validateAll()) {
        showToast("Please fix the highlighted errors before submitting.", "error");
        // Focus the first invalid field
        const firstInvalid = patientForm.querySelector(".invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
    }

    // Step 2: Show loading state on button
    btnContent.hidden = true;
    btnLoading.hidden = false;
    btnGenerate.disabled = true;

    // Step 3: Build the payload
    const payload = {
        patientName: fields.patientName.value.trim(),
        age: fields.age.value.trim(),
        gender: fields.gender.value,
        symptoms: fields.symptoms.value.trim(),
        diagnosis: fields.diagnosis.value.trim(),
        medicines: fields.medicines.value.trim(),
    };

    try {
        // Step 4: Send AJAX POST request to Flask backend
        const response = await fetch("/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            // Handle server-side validation errors
            const serverErrors = data.errors || ["Something went wrong."];
            showToast(serverErrors.join(" "), "error");
            return;
        }

        // Step 5: Render the report
        renderReport(data.report);
        showToast("Report generated successfully!", "success");

    } catch (err) {
        // Network or parsing error
        console.error("Fetch error:", err);
        showToast("Unable to reach the server. Please try again.", "error");
    } finally {
        // Reset button state
        btnContent.hidden = false;
        btnLoading.hidden = true;
        btnGenerate.disabled = false;
    }
});

// ======================== REPORT RENDERING ========================

/**
 * Takes the report data object and builds HTML to display
 * inside the report card.
 */
function renderReport(report) {
    // Escape HTML to prevent XSS
    const esc = (str) => {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    };

    const html = `
        <div class="report-paper">
            <!-- Hospital Header -->
            <div class="report-hospital-header">
                <div class="report-hospital-name">${esc(report.hospitalName)}</div>
                <div class="report-hospital-address">${esc(report.hospitalAddress)}</div>
                <div class="report-hospital-phone">${esc(report.hospitalPhone)}</div>
            </div>

            <!-- Report Title Bar -->
            <div class="report-title-bar">${esc(report.reportTitle)}</div>

            <!-- Meta Row: Report ID, Date, Time -->
            <div class="report-meta-row">
                <span>ID: ${esc(report.reportId)}</span>
                <span>${esc(report.date)}</span>
                <span>${esc(report.time)}</span>
            </div>

            <!-- Patient Details -->
            <div class="report-section">
                <div class="report-section-title">Patient Details</div>
                <div class="report-detail-grid">
                    <div class="report-detail-item">
                        <span class="report-detail-label">Name</span>
                        <span class="report-detail-value">${esc(report.patient.name)}</span>
                    </div>
                    <div class="report-detail-item">
                        <span class="report-detail-label">Age</span>
                        <span class="report-detail-value">${esc(report.patient.age)} years</span>
                    </div>
                    <div class="report-detail-item">
                        <span class="report-detail-label">Gender</span>
                        <span class="report-detail-value">${esc(report.patient.gender)}</span>
                    </div>
                </div>
            </div>

            <!-- Symptoms -->
            <div class="report-section">
                <div class="report-section-title">Symptoms</div>
                <div class="report-text-block">${esc(report.symptoms)}</div>
            </div>

            <!-- Diagnosis -->
            <div class="report-section">
                <div class="report-section-title">Diagnosis</div>
                <div class="report-text-block">${esc(report.diagnosis)}</div>
            </div>

            <!-- Medicines -->
            <div class="report-section">
                <div class="report-section-title">Prescribed Medicines</div>
                <div class="report-text-block">${esc(report.medicines)}</div>
            </div>

            <!-- Doctor Info -->
            <div class="report-doctor-section">
                <div class="doctor-info">
                    <strong>${esc(report.doctorName)}</strong>
                    ${esc(report.doctorSpecialization)}<br>
                    License: ${esc(report.doctorLicense)}
                </div>
            </div>

            <!-- Notes -->
            <div class="report-notes">
                <strong>Note:</strong> ${esc(report.notes)}
            </div>

            <!-- Footer -->
            <div class="report-footer-text">${esc(report.footer)}</div>
        </div>
    `;

    // Inject into DOM
    reportBody.innerHTML = html;

    // Show report card, hide empty state
    emptyState.hidden = true;
    reportCard.hidden = false;

    // Update subtitle
    reportSubtitle.textContent = `${report.patient.name} — ${report.date}`;

    // Scroll report into view on mobile
    if (window.innerWidth <= 900) {
        reportCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Re-initialize any Lucide icons in the report (if any)
    if (window.lucide) lucide.createIcons();
}

// ======================== PRINT & NEW REPORT ========================

// Print button: triggers browser print
btnPrint.addEventListener("click", () => {
    window.print();
});

// New Report button: resets form and shows empty state
btnNew.addEventListener("click", () => {
    // Reset form fields
    patientForm.reset();

    // Clear all validation states
    Object.keys(fields).forEach((name) => {
        fields[name].classList.remove("invalid");
        const errorEl = document.getElementById(`error-${name}`);
        if (errorEl) errorEl.textContent = "";
    });

    // Hide report, show empty state
    reportCard.hidden = true;
    emptyState.hidden = false;
    reportBody.innerHTML = "";

    // Scroll to top of form
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Focus the first field
    fields.patientName.focus();
});