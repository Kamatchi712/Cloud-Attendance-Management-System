/**
 * CloudAttendance — Main Application Script (app.js)
 *
 * Handles routing, rendering, charts, attendance marking,
 * student management, and all UI interactions.
 *
 * Architecture:
 *   config.js  → APP_CONFIG (settings, AWS config)
 *   data.js    → SEED_DATA (initial demo content)
 *   storage.js → StorageService (CRUD, calculations, persistence)
 *   app.js     → UI logic, page rendering, Chart.js charts (this file)
 */

"use strict";

/* =========================================================
   GLOBAL STATE
   ========================================================= */
let currentUser      = null;       // Logged-in user object
let currentPage      = "";         // Active page ID string
let chartWeekly      = null;       // Chart.js instance — faculty weekly trend
let chartDonut       = null;       // Chart.js instance — faculty donut
let chartStuBar      = null;       // Chart.js instance — student bar
let chartStuDonut    = null;       // Chart.js instance — student donut

// Attendance marking state
let pendingAttendance = {};        // { regNo: "Present"|"Absent" }
let attStudentsList   = [];        // students rendered in the mark-attendance table

// Confirm modal callback
let confirmCallback   = null;

// Editing state for student modal
let editingStudentRegNo = null;    // null = add mode, regNo string = edit mode

/* =========================================================
   BOOT — Runs after DOM ready
   ========================================================= */
document.addEventListener("DOMContentLoaded", function () {
  // Auth guard: redirect to login if no session
  currentUser = StorageService.getCurrentUser();
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  // Update topbar date
  document.getElementById("topbarDate").textContent =
    new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

  // Cloud badge from config
  const cloudBadge = document.getElementById("cloudBadge");
  const cloudText  = document.getElementById("cloudBadgeText");
  if (APP_CONFIG.USE_AWS_BACKEND) {
    cloudBadge.classList.remove("demo");
    cloudText.textContent = "AWS Connected";
  } else {
    cloudBadge.classList.add("demo");
    cloudText.textContent = "Demo Mode";
  }

  // Fill user info in sidebar + topbar
  setUserUI();

  // Show/hide role-based navigation
  if (currentUser.role === "faculty") {
    document.getElementById("facultyNav").style.display = "block";
    document.getElementById("studentNav").style.display = "none";
    navigate("faculty-dashboard");
  } else {
    document.getElementById("facultyNav").style.display = "none";
    document.getElementById("studentNav").style.display = "block";
    navigate("student-dashboard");
  }

  // Populate subject dropdowns
  populateSubjectDropdowns();

  // Hide loading screen
  setTimeout(() => {
    const ls = document.getElementById("loading-screen");
    if (ls) {
      ls.classList.add("fade-out");
      setTimeout(() => ls.remove(), 600);
    }
    document.getElementById("appShell").style.display = "flex";
  }, 1000);

  // Keyboard accessibility for nav items
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.click();
      }
    });
  });

  // Default today's date on attendance date picker
  document.getElementById("attDatePicker").value = todayStr();
});

/* =========================================================
   HELPERS
   ========================================================= */

/** Returns today as YYYY-MM-DD */
function todayStr() {
  return new Date().toLocaleDateString("en-CA");
}

/** Formats YYYY-MM-DD → "15 Oct 2026" */
function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Formats ISO timestamp → "15 Oct 2026, 11:00 AM" */
function formatDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

/** Returns color CSS class for a percentage value */
function pctClass(pct) {
  if (pct >= APP_CONFIG.THRESHOLDS.EXCELLENT_PERCENTAGE) return "good";
  if (pct >= APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE)  return "warn";
  return "low";
}

/** Returns a readable status label and badge class */
function pctBadge(pct) {
  if (pct >= APP_CONFIG.THRESHOLDS.EXCELLENT_PERCENTAGE) return { label: "Excellent",  cls: "excellent" };
  if (pct >= APP_CONFIG.THRESHOLDS.WARNING_PERCENTAGE)   return { label: "Good",       cls: "good" };
  if (pct >= APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE) return { label: "Borderline", cls: "warn" };
  return                                                        { label: "Critical ⚠️", cls: "low" };
}

/** Builds a percent bar HTML snippet */
function pctBar(pct) {
  const cls = pctClass(pct);
  return `
    <div class="pct-cell">
      <div class="pct-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${pct}% attendance">
        <div class="pct-bar-fill ${cls}" style="width:${Math.min(pct, 100)}%"></div>
      </div>
      <span class="pct-label ${cls}">${pct}%</span>
    </div>`;
}

/* =========================================================
   USER INTERFACE SETUP
   ========================================================= */
function setUserUI() {
  const avatarFallback = currentUser.role === "faculty"
    ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&auto=format&fit=crop&q=80"
    : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80";

  const avatar = currentUser.avatar || avatarFallback;
  const role   = currentUser.role === "faculty" ? "Faculty" : "Student";

  document.getElementById("sidebarAvatar").src  = avatar;
  document.getElementById("sidebarName").textContent = currentUser.name;
  document.getElementById("sidebarRole").textContent = role + " — " + currentUser.department;
  document.getElementById("topbarAvatar").src   = avatar;
  document.getElementById("topbarName").textContent  = currentUser.name;
  document.getElementById("topbarRole").textContent  = role;

  // Low-attendance notification badge
  if (currentUser.role === "faculty") {
    const metrics = StorageService.getFacultyMetrics();
    const lowCount = metrics.studentStats.filter(s => s.isLow).length;
    const notifBadge = document.getElementById("notifBadge");
    if (lowCount > 0) notifBadge.style.display = "block";
    else notifBadge.style.display = "none";
  }
}

/* =========================================================
   NAVIGATION ROUTER
   ========================================================= */
function navigate(pageId) {
  currentPage = pageId;

  // Update active state in sidebar
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.page === pageId);
  });

  // Hide all pages, show target
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById("page-" + pageId);
  if (target) target.classList.add("active");

  // Update topbar title
  const titles = {
    "faculty-dashboard":  ["📊 Dashboard",           "Dashboard"],
    "mark-attendance":    ["✅ Mark Attendance",      "Mark Attendance"],
    "attendance-history": ["📅 Attendance History",   "Attendance History"],
    "students":           ["👥 Student Directory",    "Students"],
    "aws-arch":           ["☁️ AWS Architecture",     "AWS Architecture"],
    "reports":            ["📤 Export Reports",       "Reports"],
    "student-dashboard":  ["📊 My Attendance",        "Dashboard"],
    "student-subjects":   ["📚 Subject-wise",         "Subjects"],
    "student-history":    ["📅 History",              "History"]
  };
  const info = titles[pageId] || [pageId, pageId];
  document.getElementById("topbarTitle").textContent       = info[0];
  document.getElementById("topbarBreadcrumb").textContent  = info[1];

  // Close mobile sidebar if open
  closeMobileSidebar();

  // Render the appropriate page content
  renderPage(pageId);
}

/** Renders a page's dynamic content */
function renderPage(pageId) {
  switch (pageId) {
    case "faculty-dashboard":  renderFacultyDashboard();  break;
    case "mark-attendance":    renderMarkAttendance();    break;
    case "attendance-history": renderHistoryPage();       break;
    case "students":           renderStudentTable();      break;
    case "reports":            renderReportsPage();       break;
    case "aws-arch":           /* static content */       break;
    case "student-dashboard":  renderStudentDashboard();  break;
    case "student-subjects":   renderStudentSubjects();   break;
    case "student-history":    renderStudentHistory();    break;
  }
}

function refreshCurrentPage() {
  renderPage(currentPage);
  showToast("info", "Refreshed", "Data refreshed from local storage.");
}

/* =========================================================
   SIDEBAR TOGGLE
   ========================================================= */
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle("mobile-open");
    document.getElementById("sidebarOverlay").classList.toggle("visible", sidebar.classList.contains("mobile-open"));
  } else {
    sidebar.classList.toggle("collapsed");
    const mainArea = document.getElementById("mainArea");
    mainArea.style.marginLeft = sidebar.classList.contains("collapsed")
      ? "var(--sidebar-collapsed)"
      : "var(--sidebar-w)";
  }
}

function closeMobileSidebar() {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.remove("mobile-open");
  document.getElementById("sidebarOverlay").classList.remove("visible");
}

/* =========================================================
   MODAL HELPERS
   ========================================================= */
function openModal(id) {
  document.getElementById(id).classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
  document.body.style.overflow = "";
}

/** Generic confirm dialog */
function showConfirm(title, sub, msg, btnLabel, onConfirm) {
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmSub").textContent   = sub;
  document.getElementById("confirmMsg").textContent   = msg;
  const btn = document.getElementById("confirmOkBtn");
  btn.textContent = btnLabel;
  confirmCallback = onConfirm;
  btn.onclick = function () {
    closeModal("confirmModal");
    if (confirmCallback) confirmCallback();
  };
  openModal("confirmModal");
}

/* =========================================================
   TOAST NOTIFICATIONS
   ========================================================= */
function showToast(type, title, msg) {
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.setAttribute("role", "alert");
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || "📢"}</span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-msg">${msg}</div>
    </div>
    <button class="toast-close" aria-label="Dismiss notification" onclick="this.parentElement.remove()">×</button>
  `;
  container.appendChild(toast);
  setTimeout(() => { if (toast.parentElement) toast.remove(); }, 5000);
}

/* =========================================================
   LOGOUT
   ========================================================= */
function logoutConfirm() {
  showConfirm(
    "Sign Out",
    "You are about to sign out of your session.",
    "Are you sure you want to log out?",
    "🚪 Sign Out",
    () => {
      StorageService.logout();
      window.location.href = "login.html";
    }
  );
}

/* =========================================================
   SUBJECT DROPDOWNS — populate across all pages
   ========================================================= */
function populateSubjectDropdowns() {
  const subjects = StorageService.getSubjects();

  ["attSubjectSelect", "histSubjectFilter", "exportSubject", "stuHistSubFilter"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    // keep first option, clear rest
    while (el.options.length > 1) el.remove(1);
    subjects.forEach(sub => {
      const opt = document.createElement("option");
      opt.value = sub.code;
      opt.textContent = `${sub.code} — ${sub.name}`;
      el.appendChild(opt);
    });
  });
}

/* =========================================================
   FACULTY DASHBOARD
   ========================================================= */
function renderFacultyDashboard() {
  const metrics = StorageService.getFacultyMetrics();

  // Welcome message
  document.getElementById("facWelcome").textContent =
    `Welcome back, ${currentUser.name.split(" ")[0]}! Here's the latest attendance overview for your class.`;

  // KPI cards
  const lowCount = metrics.studentStats.filter(s => s.isLow).length;
  document.getElementById("statTotalStudents").textContent = metrics.totalStudents;
  document.getElementById("statPresentToday").textContent  = metrics.presentToday;
  document.getElementById("statAbsentToday").textContent   = metrics.absentToday;
  document.getElementById("statLowStudents").textContent   = lowCount;
  document.getElementById("statOverallPct").textContent    = metrics.overallAveragePct + "%";

  document.getElementById("statTrendLow").textContent = lowCount > 0 ? `${lowCount} critical` : "All good";

  // Weekly chart
  renderWeeklyChart(metrics.weeklyTrend);

  // Donut chart
  renderDonutChart(metrics.presentToday, metrics.absentToday);

  // Recent activity feed
  renderActivityFeed(metrics.recentActivity);

  // Student table
  renderFacultyStudentTable(metrics.studentStats);
}

/* ─ Charts ─────────────────────────────────────────────── */

function renderWeeklyChart(weeklyData) {
  const ctx = document.getElementById("weeklyChart").getContext("2d");
  if (chartWeekly) chartWeekly.destroy();

  chartWeekly = new Chart(ctx, {
    type: "line",
    data: {
      labels: weeklyData.map(d => d.displayDate),
      datasets: [{
        label: "Attendance %",
        data: weeklyData.map(d => d.percentage),
        borderColor: "#6366f1",
        backgroundColor: "rgba(99,102,241,.12)",
        borderWidth: 2.5,
        pointBackgroundColor: "#6366f1",
        pointRadius: 5,
        pointHoverRadius: 7,
        tension: 0.35,
        fill: true
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.parsed.y.toFixed(1)}% attendance`
          }
        }
      },
      scales: {
        y: {
          min: 0, max: 100,
          ticks: {
            callback: v => v + "%",
            font: { size: 11 }
          },
          grid: { color: "rgba(0,0,0,.05)" }
        },
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 } }
        }
      }
    }
  });
}

function renderDonutChart(present, absent) {
  const ctx = document.getElementById("donutChart").getContext("2d");
  if (chartDonut) chartDonut.destroy();

  chartDonut = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Present", "Absent"],
      datasets: [{
        data: [present || 0, absent || 0],
        backgroundColor: ["#10b981", "#ef4444"],
        hoverBackgroundColor: ["#059669", "#dc2626"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      cutout: "70%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { padding: 16, font: { size: 12, weight: "600" } }
        },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed}`
          }
        }
      }
    }
  });
}

/* ─ Recent Activity Feed ────────────────────────────────── */
function renderActivityFeed(activities) {
  const container = document.getElementById("recentActivity");
  if (!activities || activities.length === 0) {
    container.innerHTML = `<div class="empty-state"><span class="empty-icon">📋</span><p>No attendance sessions recorded yet.</p></div>`;
    return;
  }
  container.innerHTML = activities.map(a => `
    <div class="activity-item">
      <div class="activity-dot present"></div>
      <div class="activity-content">
        <div class="activity-title">
          <strong>${a.subjectName}</strong> (${a.subjectCode}) — ${formatDate(a.date)} &middot; ${a.timeSlot}
        </div>
        <div class="activity-time">
          ✅ ${a.presentCount} present &nbsp;|&nbsp; ❌ ${a.absentCount} absent &nbsp;|&nbsp; ${a.percentage}% attendance &nbsp;&middot;&nbsp; Marked at ${formatDateTime(a.markedAt)}
        </div>
      </div>
    </div>
  `).join("");
}

/* ─ Faculty Student Table ───────────────────────────────── */
let _facStudentData = [];  // holds full dataset for client-side filtering

function renderFacultyStudentTable(studentStats) {
  _facStudentData = studentStats;
  filterFacultyTable();
}

function filterFacultyTable() {
  const searchVal  = (document.getElementById("facStudentSearch").value || "").toLowerCase();
  const deptFilter = document.getElementById("facDeptFilter").value;
  const statusFilter = document.getElementById("facStatusFilter").value;

  let filtered = _facStudentData.filter(s => {
    const matchSearch = !searchVal ||
      s.name.toLowerCase().includes(searchVal) ||
      s.regNo.toLowerCase().includes(searchVal) ||
      s.email.toLowerCase().includes(searchVal);
    const matchDept   = !deptFilter   || s.department === deptFilter;
    const matchStatus = !statusFilter || (statusFilter === "low" ? s.isLow : !s.isLow);
    return matchSearch && matchDept && matchStatus;
  });

  const tbody = document.getElementById("facStudentTbody");
  document.getElementById("facTableCount").textContent = `${filtered.length} student${filtered.length !== 1 ? "s" : ""}`;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="8">
        <div class="empty-state">
          <span class="empty-icon">🔍</span>
          <p>No students match your search criteria.</p>
        </div>
      </td></tr>`;
    return;
  }

  const badge = (s) => {
    const b = pctBadge(s.percentage);
    return `<span class="badge ${b.cls}">${b.label}</span>`;
  };

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td>
        <div class="student-info-cell">
          <img src="${s.avatar || ''}" alt="${s.name}" class="student-mini-avatar"
            onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80'" />
          <div>
            <div class="sname">${s.name}</div>
            <div class="semail">${s.email}</div>
          </div>
        </div>
      </td>
      <td class="font-mono" style="font-size:.85rem">${s.regNo}</td>
      <td><span class="badge good">${s.department}</span></td>
      <td>${s.year} / ${s.section}</td>
      <td>${s.attendedClasses} / ${s.totalClasses}</td>
      <td>${pctBar(s.percentage)}</td>
      <td>${badge(s)}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon" title="View history" aria-label="View history for ${s.name}" onclick="viewStudentDetail('${s.regNo}')">📋</button>
          <button class="btn-icon" title="Edit student" aria-label="Edit ${s.name}" onclick="openEditStudentModal('${s.regNo}')">✏️</button>
          <button class="btn-icon danger" title="Delete student" aria-label="Delete ${s.name}" onclick="deleteStudent('${s.regNo}', '${s.name.replace(/'/g, "\\'")}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");
}

/* =========================================================
   MARK ATTENDANCE PAGE
   ========================================================= */
function renderMarkAttendance() {
  // Set today's date if not already set
  if (!document.getElementById("attDatePicker").value) {
    document.getElementById("attDatePicker").value = todayStr();
  }
  const students = StorageService.getStudents();
  attStudentsList = students;
  pendingAttendance = {};

  // Default all to Present
  students.forEach(s => { pendingAttendance[s.regNo] = "Present"; });
  updateLiveBar();

  renderAttTable(students);
  checkDuplicate();
}

function renderAttTable(students) {
  const tbody = document.getElementById("attTbody");

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">
      <div class="empty-state"><span class="empty-icon">👥</span><p>No students found. Add students first.</p></div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = students.map((s, i) => {
    const isPresentSelected = pendingAttendance[s.regNo] === "Present";
    const isAbsentSelected  = pendingAttendance[s.regNo] === "Absent";
    return `
      <tr id="attrow-${s.regNo}">
        <td style="font-weight:600;color:var(--gray-400)">${i + 1}</td>
        <td>
          <div class="student-info-cell">
            <img src="${s.avatar || ''}" alt="${s.name}" class="student-mini-avatar"
              onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80'" />
            <div>
              <div class="sname">${s.name}</div>
              <div class="semail">${s.email}</div>
            </div>
          </div>
        </td>
        <td class="font-mono" style="font-size:.85rem">${s.regNo}</td>
        <td>${s.department} / ${s.section}</td>
        <td>
          <div class="att-toggle" role="group" aria-label="Mark attendance for ${s.name}">
            <button
              class="att-btn present-btn ${isPresentSelected ? 'selected' : ''}"
              onclick="markStudent('${s.regNo}', 'Present')"
              aria-pressed="${isPresentSelected}"
              aria-label="Mark ${s.name} present"
            >✅ Present</button>
            <button
              class="att-btn absent-btn ${isAbsentSelected ? 'selected' : ''}"
              onclick="markStudent('${s.regNo}', 'Absent')"
              aria-pressed="${isAbsentSelected}"
              aria-label="Mark ${s.name} absent"
            >❌ Absent</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

/** Mark a single student in the pending map and update buttons */
function markStudent(regNo, status) {
  pendingAttendance[regNo] = status;
  const row = document.getElementById("attrow-" + regNo);
  if (row) {
    const presentBtn = row.querySelector(".present-btn");
    const absentBtn  = row.querySelector(".absent-btn");
    presentBtn.classList.toggle("selected", status === "Present");
    presentBtn.setAttribute("aria-pressed", status === "Present");
    absentBtn.classList.toggle("selected",  status === "Absent");
    absentBtn.setAttribute("aria-pressed",  status === "Absent");
  }
  updateLiveBar();
}

/** Mark all students as Present */
function markAllPresent() {
  attStudentsList.forEach(s => { pendingAttendance[s.regNo] = "Present"; });
  renderAttTable(attStudentsList);
  updateLiveBar();
}

/** Mark all students as Absent */
function markAllAbsent() {
  attStudentsList.forEach(s => { pendingAttendance[s.regNo] = "Absent"; });
  renderAttTable(attStudentsList);
  updateLiveBar();
}

/** Update the live count bar */
function updateLiveBar() {
  const vals  = Object.values(pendingAttendance);
  const pres  = vals.filter(v => v === "Present").length;
  const abs   = vals.filter(v => v === "Absent").length;
  document.getElementById("livePresent").textContent = pres;
  document.getElementById("liveAbsent").textContent  = abs;
  document.getElementById("liveTotal").textContent   = vals.length;
}

/** Filter the attendance sheet table by search */
function filterAttTable() {
  const val = (document.getElementById("attSearch").value || "").toLowerCase();
  const filtered = attStudentsList.filter(s =>
    !val || s.name.toLowerCase().includes(val) || s.regNo.toLowerCase().includes(val)
  );
  renderAttTable(filtered);
}

/** Check for duplicate session when subject/date changes */
function onAttSubjectChange() { checkDuplicate(); }
function onAttDateChange()    { checkDuplicate(); }

function checkDuplicate() {
  const subjectCode = document.getElementById("attSubjectSelect").value;
  const date        = document.getElementById("attDatePicker").value;
  const warning     = document.getElementById("duplicateWarning");
  const msgEl       = document.getElementById("duplicateWarningMsg");

  if (!subjectCode || !date) {
    warning.classList.add("hidden");
    return;
  }

  const existing = StorageService.findDuplicateSession(subjectCode, date);
  if (existing) {
    msgEl.textContent = `Attendance for "${subjectCode}" on ${formatDate(date)} was already marked (${existing.presentCount} present, ${existing.absentCount} absent). Saving will overwrite it.`;
    warning.classList.remove("hidden");
  } else {
    warning.classList.add("hidden");
  }
}

/** Save the current attendance session */
function saveAttendanceSession() {
  const subjectCode = document.getElementById("attSubjectSelect").value;
  const date        = document.getElementById("attDatePicker").value;
  const timeSlot    = document.getElementById("attTimeSlot").value;

  if (!subjectCode) {
    showToast("warning", "Missing Subject", "Please select a subject before saving.");
    return;
  }
  if (!date) {
    showToast("warning", "Missing Date", "Please select an attendance date.");
    return;
  }
  if (Object.keys(pendingAttendance).length === 0) {
    showToast("warning", "No Students", "No students found to mark attendance for.");
    return;
  }

  const subject  = StorageService.getSubjectByCode(subjectCode);
  const isDuplicate = StorageService.findDuplicateSession(subjectCode, date);

  const doSave = () => {
    try {
      const btn = document.getElementById("saveAttBtn");
      btn.classList.add("btn-loading");
      btn.innerHTML = `<span class="btn-spinner"></span> Saving…`;

      setTimeout(() => {
        StorageService.saveAttendanceSession({
          subjectCode: subjectCode,
          subjectName: subject ? subject.name : subjectCode,
          facultyId:   currentUser.id,
          date:        date,
          timeSlot:    timeSlot,
          attendance:  { ...pendingAttendance }
        }, true /* overwrite if duplicate */);

        btn.classList.remove("btn-loading");
        btn.innerHTML = "💾 Save Attendance";
        const pres = Object.values(pendingAttendance).filter(v => v === "Present").length;
        const abs  = Object.values(pendingAttendance).filter(v => v === "Absent").length;
        showToast("success", "Attendance Saved ✅", `${pres} present, ${abs} absent recorded for ${subjectCode} on ${formatDate(date)}.`);
        checkDuplicate(); // Update duplicate banner
      }, 600);
    } catch (err) {
      showToast("error", "Save Failed", err.message);
    }
  };

  if (isDuplicate) {
    showConfirm(
      "Overwrite Existing Record?",
      `${subjectCode} — ${formatDate(date)}`,
      `Attendance for this subject on this date already exists. Do you want to overwrite the existing record?`,
      "✅ Yes, Overwrite",
      doSave
    );
  } else {
    showConfirm(
      "Save Attendance?",
      `${subject ? subject.name : subjectCode} — ${formatDate(date)}`,
      `You are about to save attendance for ${Object.keys(pendingAttendance).length} students. This action cannot be easily undone. Proceed?`,
      "💾 Save",
      doSave
    );
  }
}

/* =========================================================
   ATTENDANCE HISTORY PAGE (FACULTY)
   ========================================================= */
function renderHistoryPage() {
  const records    = StorageService.getAttendanceRecords();
  const subFilter  = document.getElementById("histSubjectFilter").value;
  const dateFilter = document.getElementById("histDateFilter").value;

  let filtered = records;
  if (subFilter)  filtered = filtered.filter(r => r.subjectCode === subFilter);
  if (dateFilter) filtered = filtered.filter(r => r.date === dateFilter);

  const container = document.getElementById("historyContainer");

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><span class="empty-icon">📅</span><p>No attendance sessions match the selected filters.</p></div>`;
    return;
  }

  // Group by date
  const byDate = {};
  filtered.forEach(r => {
    if (!byDate[r.date]) byDate[r.date] = [];
    byDate[r.date].push(r);
  });

  const dates = Object.keys(byDate).sort((a, b) => new Date(b) - new Date(a));

  container.innerHTML = dates.map(date => `
    <div class="table-card" style="margin-bottom:16px">
      <div class="table-header">
        <h3>📅 ${formatDate(date)}</h3>
        <span style="font-size:.8rem;color:var(--gray-400)">${byDate[date].length} session${byDate[date].length !== 1 ? "s" : ""}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Time Slot</th>
              <th>Present</th>
              <th>Absent</th>
              <th>Total</th>
              <th>Att. %</th>
              <th>Marked At</th>
            </tr>
          </thead>
          <tbody>
            ${byDate[date].map(r => {
              const pct = r.totalStudents === 0 ? 0 : Number(((r.presentCount / r.totalStudents) * 100).toFixed(1));
              return `
                <tr>
                  <td><strong>${r.subjectCode}</strong><br/><small style="color:var(--gray-400)">${r.subjectName}</small></td>
                  <td>${r.timeSlot}</td>
                  <td style="color:var(--success);font-weight:700">✅ ${r.presentCount}</td>
                  <td style="color:var(--danger);font-weight:700">❌ ${r.absentCount}</td>
                  <td>${r.totalStudents}</td>
                  <td>${pctBar(pct)}</td>
                  <td style="font-size:.75rem;color:var(--gray-400)">${formatDateTime(r.markedAt)}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `).join("");
}

function clearHistoryFilters() {
  document.getElementById("histSubjectFilter").value = "";
  document.getElementById("histDateFilter").value    = "";
  renderHistoryPage();
}

/* =========================================================
   STUDENT DIRECTORY (FACULTY)
   ========================================================= */
let _stuTableData = [];

function renderStudentTable() {
  const students = StorageService.getStudents();
  _stuTableData  = students.map(s => {
    const m = StorageService.getStudentMetrics(s.regNo);
    return { ...s, percentage: m.overallPercentage, isLow: m.isBelowThreshold };
  });
  filterStudentTable();
}

function filterStudentTable() {
  const searchVal  = (document.getElementById("stuSearch").value || "").toLowerCase();
  const deptFilter = document.getElementById("stuDeptFilter").value;
  const yearFilter = document.getElementById("stuYearFilter").value;

  const filtered = _stuTableData.filter(s =>
    (!searchVal || s.name.toLowerCase().includes(searchVal) || s.regNo.toLowerCase().includes(searchVal)) &&
    (!deptFilter || s.department === deptFilter) &&
    (!yearFilter || s.year === yearFilter)
  );

  document.getElementById("stuTableCount").textContent = `${filtered.length} student${filtered.length !== 1 ? "s" : ""}`;
  const tbody = document.getElementById("studentTbody");

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><span class="empty-icon">🔍</span><p>No matching students.</p></div></td></tr>`;
    return;
  }

  const badge = s => {
    const b = pctBadge(s.percentage);
    return `<span class="badge ${b.cls}">${b.label}</span>`;
  };

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td>
        <div class="student-info-cell">
          <img src="${s.avatar || ''}" alt="${s.name}" class="student-mini-avatar"
            onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80'" />
          <div>
            <div class="sname">${s.name}</div>
            <div class="semail">${s.email}</div>
          </div>
        </div>
      </td>
      <td class="font-mono" style="font-size:.85rem">${s.regNo}</td>
      <td><span class="badge good">${s.department}</span></td>
      <td>${s.year} / Sec ${s.section}</td>
      <td>${pctBar(s.percentage)}</td>
      <td>${badge(s)}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon" title="View attendance history" aria-label="View history for ${s.name}" onclick="viewStudentDetail('${s.regNo}')">📋</button>
          <button class="btn-icon" title="Edit student" aria-label="Edit ${s.name}" onclick="openEditStudentModal('${s.regNo}')">✏️</button>
          <button class="btn-icon danger" title="Delete student" aria-label="Delete ${s.name}" onclick="deleteStudent('${s.regNo}', '${s.name.replace(/'/g, "\\'")}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");
}

/** View a student's individual attendance history (brief faculty view) */
function viewStudentDetail(regNo) {
  const stu     = StorageService.getStudentByRegNo(regNo);
  const metrics = StorageService.getStudentMetrics(regNo);

  if (!stu) { showToast("error", "Not Found", "Student not found."); return; }

  const recent = metrics.history.slice(0, 8);
  const rows   = recent.map(h => `
    <tr>
      <td>${formatDate(h.date)}</td>
      <td>${h.subjectCode}</td>
      <td><span class="badge ${h.status === 'Present' ? 'present' : 'absent'}">${h.status}</span></td>
    </tr>
  `).join("") || `<tr><td colspan="3" style="text-align:center;color:var(--gray-400)">No records found</td></tr>`;

  document.getElementById("confirmTitle").textContent = `📋 ${stu.name}'s Attendance`;
  document.getElementById("confirmSub").textContent   = `${stu.regNo} — ${stu.department} / ${stu.year}`;
  document.getElementById("confirmMsg").innerHTML = `
    <div style="margin-bottom:12px">
      <strong>Overall:</strong> ${metrics.overallPercentage}% &nbsp;|&nbsp;
      <strong>Attended:</strong> ${metrics.totalAttended} / ${metrics.totalConducted} classes
      ${metrics.isBelowThreshold ? `<br/><span style="color:var(--danger);font-weight:700">⚠️ Below 75% threshold!</span>` : ""}
    </div>
    <table class="data-table" style="font-size:.8rem">
      <thead><tr><th>Date</th><th>Subject</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
  document.getElementById("confirmOkBtn").style.display = "none";
  document.getElementById("confirmOkBtn").style.display = "none";
  // Repurpose OK button as close
  const btn = document.getElementById("confirmOkBtn");
  btn.style.display = "inline-flex";
  btn.textContent = "Close";
  btn.className = "btn btn-secondary";
  btn.onclick = () => {
    closeModal("confirmModal");
    btn.className = "btn btn-danger"; // reset
  };
  openModal("confirmModal");
}

/* ─ ADD / EDIT STUDENT MODAL ──────────────────────────── */

function openAddStudentModal() {
  editingStudentRegNo = null;
  document.getElementById("studentModalTitle").textContent = "➕ Add New Student";
  resetStudentForm();
  openModal("studentModal");
}

function openEditStudentModal(regNo) {
  const stu = StorageService.getStudentByRegNo(regNo);
  if (!stu) { showToast("error", "Not Found", "Student not found."); return; }

  editingStudentRegNo = regNo;
  document.getElementById("studentModalTitle").textContent = `✏️ Edit — ${stu.name}`;

  document.getElementById("sf-name").value    = stu.name;
  document.getElementById("sf-reg").value     = stu.regNo;
  document.getElementById("sf-reg").disabled  = true; // RegNo is immutable once created
  document.getElementById("sf-email").value   = stu.email;
  document.getElementById("sf-phone").value   = stu.phone || "";
  document.getElementById("sf-dept").value    = stu.department;
  document.getElementById("sf-sem").value     = stu.semester;
  document.getElementById("sf-year").value    = stu.year;
  document.getElementById("sf-section").value = stu.section;
  document.getElementById("sf-gender").value  = stu.gender || "Other";
  document.getElementById("sf-pass").value    = stu.password || "student123";

  openModal("studentModal");
}

function resetStudentForm() {
  document.getElementById("studentForm").reset();
  document.getElementById("sf-reg").disabled = false;
  document.querySelectorAll("#studentForm .err-msg").forEach(el => el.textContent = "");
  document.querySelectorAll("#studentForm .err").forEach(el => el.classList.remove("err"));
}

function saveStudentForm() {
  // Validate
  const name  = document.getElementById("sf-name").value.trim();
  const reg   = document.getElementById("sf-reg").value.trim();
  const email = document.getElementById("sf-email").value.trim();
  let valid = true;

  if (!name) {
    document.getElementById("sf-name-err").textContent = "Name is required.";
    document.getElementById("sf-name").classList.add("err");
    valid = false;
  } else {
    document.getElementById("sf-name-err").textContent = "";
    document.getElementById("sf-name").classList.remove("err");
  }

  if (!reg) {
    document.getElementById("sf-reg-err").textContent = "Register number is required.";
    document.getElementById("sf-reg").classList.add("err");
    valid = false;
  } else {
    document.getElementById("sf-reg-err").textContent = "";
    document.getElementById("sf-reg").classList.remove("err");
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById("sf-email-err").textContent = "A valid email is required.";
    document.getElementById("sf-email").classList.add("err");
    valid = false;
  } else {
    document.getElementById("sf-email-err").textContent = "";
    document.getElementById("sf-email").classList.remove("err");
  }

  if (!valid) return;

  const data = {
    name:       name,
    regNo:      reg,
    email:      email,
    phone:      document.getElementById("sf-phone").value.trim() || "+91 98765 00000",
    department: document.getElementById("sf-dept").value,
    semester:   parseInt(document.getElementById("sf-sem").value),
    year:       document.getElementById("sf-year").value,
    section:    document.getElementById("sf-section").value,
    gender:     document.getElementById("sf-gender").value,
    password:   document.getElementById("sf-pass").value.trim() || "student123"
  };

  try {
    if (editingStudentRegNo) {
      StorageService.updateStudent(editingStudentRegNo, data);
      showToast("success", "Student Updated ✅", `${name}'s profile has been updated.`);
    } else {
      StorageService.addStudent(data);
      showToast("success", "Student Added ✅", `${name} (${reg}) has been added to the directory.`);
    }
    closeModal("studentModal");
    renderStudentTable();
    renderFacultyDashboard(); // Refresh counts
  } catch (err) {
    showToast("error", "Error", err.message);
  }
}

function deleteStudent(regNo, name) {
  showConfirm(
    "Delete Student?",
    `Register No: ${regNo}`,
    `Are you sure you want to permanently delete ${name}? All their attendance records will remain but their profile will be removed.`,
    "🗑️ Delete",
    () => {
      try {
        StorageService.deleteStudent(regNo);
        showToast("success", "Deleted", `${name} has been removed from the directory.`);
        renderStudentTable();
        renderFacultyDashboard();
      } catch (err) {
        showToast("error", "Error", err.message);
      }
    }
  );
}

/* =========================================================
   EXPORT REPORTS
   ========================================================= */
function renderReportsPage() {
  const subjects = StorageService.getSubjects();
  const exportSub = document.getElementById("exportSubject");
  while (exportSub.options.length > 1) exportSub.remove(1);
  subjects.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.code;
    opt.textContent = `${s.code} — ${s.name}`;
    exportSub.appendChild(opt);
  });
}

function exportCSV() {
  const subFilter  = document.getElementById("exportSubject")?.value  || "ALL";
  const dateFilter = document.getElementById("exportDate")?.value     || "ALL";
  const csvStr     = StorageService.exportAttendanceCSV(subFilter, dateFilter);

  const blob     = new Blob([csvStr], { type: "text/csv" });
  const url      = URL.createObjectURL(blob);
  const a        = document.createElement("a");
  a.href         = url;
  a.download     = `Apex_Attendance_${subFilter}_${dateFilter || "all"}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("success", "CSV Downloaded", "Attendance report downloaded successfully.");
}

/* =========================================================
   STUDENT DASHBOARD
   ========================================================= */
function renderStudentDashboard() {
  const stu     = currentUser;
  const metrics = StorageService.getStudentMetrics(stu.regNo);

  // Profile card
  renderStudentProfileCard(stu, metrics);

  // Alert banner
  renderAlertBanner(metrics, "stuAlertBanner");

  // Stats
  renderStudentStats(metrics);

  // Charts
  renderStudentBarChart(metrics.subjectBreakdown);
  renderStudentDonutChart(metrics.totalAttended, metrics.totalMissed);

  // Recent activity (last 6 items)
  const recentFeed = document.getElementById("stuRecentFeed");
  const recent = metrics.history.slice(0, 6);
  if (recent.length === 0) {
    recentFeed.innerHTML = `<div class="empty-state"><span class="empty-icon">📅</span><p>No attendance records found yet.</p></div>`;
  } else {
    recentFeed.innerHTML = recent.map(h => `
      <div class="activity-item">
        <div class="activity-dot ${h.status.toLowerCase()}"></div>
        <div class="activity-content">
          <div class="activity-title"><strong>${h.subjectName}</strong> (${h.subjectCode})</div>
          <div class="activity-time">${formatDate(h.date)} &middot; ${h.timeSlot} &middot; <span style="color:${h.status === 'Present' ? 'var(--success)' : 'var(--danger)'};font-weight:700">${h.status}</span></div>
        </div>
      </div>
    `).join("");
  }
}

function renderStudentProfileCard(stu, metrics) {
  const pct = metrics.overallPercentage;
  // SVG ring: circumference = 2π×36 ≈ 226.2
  const CIRC = 226;
  const dashOffset = CIRC - (pct / 100) * CIRC;
  const ringClass = pct < 75 ? "low" : pct < 80 ? "warn" : "";

  document.getElementById("stuProfileCard").innerHTML = `
    <div class="stu-profile-card">
      <img
        src="${stu.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'}"
        alt="${stu.name}"
        class="stu-avatar-lg"
        onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'"
      />
      <div class="stu-profile-info">
        <h2>${stu.name}</h2>
        <div class="stu-meta">
          <div class="stu-meta-chip">🎓 ${stu.regNo}</div>
          <div class="stu-meta-chip">🏛️ ${stu.department}</div>
          <div class="stu-meta-chip">📚 ${stu.year} · Sem ${stu.semester}</div>
          <div class="stu-meta-chip">🔤 Section ${stu.section}</div>
          <div class="stu-meta-chip">📧 ${stu.email}</div>
        </div>
      </div>
      <div class="stu-pct-ring" aria-label="Overall attendance ${pct}%">
        <svg width="90" height="90" viewBox="0 0 90 90" aria-hidden="true">
          <circle class="ring-bg"   cx="45" cy="45" r="36" />
          <circle class="ring-fill ${ringClass}" cx="45" cy="45" r="36"
            stroke-dashoffset="${dashOffset}" />
        </svg>
        <div class="stu-pct-label">
          <span class="pct-val">${pct}%</span>
          <span class="pct-sub">Attendance</span>
        </div>
      </div>
    </div>`;
}

function renderAlertBanner(metrics, containerId) {
  const container = document.getElementById(containerId);
  const pct = metrics.overallPercentage;

  if (pct < APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE && metrics.totalConducted > 0) {
    container.innerHTML = `
      <div class="alert-banner danger" role="alert">
        <span class="alert-icon">🚨</span>
        <div>
          <div class="alert-title">Attendance Below 75% — Examination Risk!</div>
          <div class="alert-msg">
            Your current attendance is <strong>${pct}%</strong>, which is below the mandatory ${APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE}% threshold.
            You need to attend at least <strong>${metrics.classesNeededFor75} consecutive classes</strong> to become eligible.
            Contact your faculty or Head of Department immediately.
          </div>
        </div>
      </div>`;
  } else if (pct < APP_CONFIG.THRESHOLDS.WARNING_PERCENTAGE && metrics.totalConducted > 0) {
    container.innerHTML = `
      <div class="alert-banner warning" role="alert">
        <span class="alert-icon">⚠️</span>
        <div>
          <div class="alert-title">Attendance Warning — Approaching Minimum Threshold</div>
          <div class="alert-msg">
            Your attendance is <strong>${pct}%</strong>. You can safely miss <strong>${metrics.safeClassesToSkip} more class${metrics.safeClassesToSkip !== 1 ? "es" : ""}</strong> before falling below 75%.
            Attend regularly to maintain eligibility.
          </div>
        </div>
      </div>`;
  } else {
    container.innerHTML = "";
  }
}

function renderStudentStats(metrics) {
  document.getElementById("stuStatsGrid").innerHTML = `
    <div class="stat-card success-card">
      <div class="stat-card-top">
        <div class="stat-icon green">✅</div>
      </div>
      <div class="stat-value">${metrics.totalAttended}</div>
      <div class="stat-label">Classes Attended</div>
    </div>
    <div class="stat-card danger-card">
      <div class="stat-card-top">
        <div class="stat-icon red">❌</div>
      </div>
      <div class="stat-value">${metrics.totalMissed}</div>
      <div class="stat-label">Classes Missed</div>
    </div>
    <div class="stat-card">
      <div class="stat-card-top">
        <div class="stat-icon indigo">📚</div>
      </div>
      <div class="stat-value">${metrics.totalConducted}</div>
      <div class="stat-label">Total Classes Held</div>
    </div>
    <div class="stat-card ${metrics.isBelowThreshold ? 'danger-card' : 'success-card'}">
      <div class="stat-card-top">
        <div class="stat-icon ${metrics.isBelowThreshold ? 'red' : 'green'}">📊</div>
      </div>
      <div class="stat-value">${metrics.overallPercentage}%</div>
      <div class="stat-label">Overall Attendance</div>
    </div>`;
}

function renderStudentBarChart(subjectBreakdown) {
  const ctx = document.getElementById("stuBarChart").getContext("2d");
  if (chartStuBar) chartStuBar.destroy();

  const colors = subjectBreakdown.map(s => {
    if (s.percentage >= APP_CONFIG.THRESHOLDS.EXCELLENT_PERCENTAGE) return "#10b981";
    if (s.percentage >= APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE)  return "#f59e0b";
    return "#ef4444";
  });

  chartStuBar = new Chart(ctx, {
    type: "bar",
    data: {
      labels: subjectBreakdown.map(s => s.code),
      datasets: [{
        label: "Attendance %",
        data: subjectBreakdown.map(s => s.percentage),
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (ctx) => {
              const sub = subjectBreakdown[ctx[0].dataIndex];
              return sub ? sub.name : "";
            },
            label: ctx => ` ${ctx.parsed.y.toFixed(1)}% attendance`
          }
        }
      },
      scales: {
        y: {
          min: 0, max: 100,
          ticks: { callback: v => v + "%" },
          grid: { color: "rgba(0,0,0,.05)" }
        },
        x: { grid: { display: false } }
      }
    }
  });
}

function renderStudentDonutChart(attended, missed) {
  const ctx = document.getElementById("stuDonutChart").getContext("2d");
  if (chartStuDonut) chartStuDonut.destroy();

  chartStuDonut = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Attended", "Missed"],
      datasets: [{
        data: [attended || 0, missed || 0],
        backgroundColor: ["#6366f1", "#e2e8f0"],
        hoverBackgroundColor: ["#4338ca", "#cbd5e1"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      cutout: "72%",
      plugins: {
        legend: { position: "bottom", labels: { padding: 16, font: { size: 12, weight: "600" } } }
      }
    }
  });
}

/* =========================================================
   STUDENT SUBJECTS PAGE
   ========================================================= */
function renderStudentSubjects() {
  const metrics    = StorageService.getStudentMetrics(currentUser.regNo);
  const breakdown  = metrics.subjectBreakdown;

  // Subject cards
  const cardsGrid  = document.getElementById("subjectCardsGrid");
  cardsGrid.innerHTML = breakdown.map(sub => {
    const cls = pctClass(sub.percentage);
    return `
      <div class="subject-card">
        <div class="subject-card-top">
          <div class="subject-code">${sub.code}</div>
          <div class="subject-name">${sub.name}</div>
          <div class="subject-faculty">👨‍🏫 ${sub.facultyName || "Faculty"}</div>
        </div>
        <div style="margin-bottom:10px">
          <div class="pct-bar" style="height:8px" role="progressbar" aria-valuenow="${sub.percentage}" aria-valuemin="0" aria-valuemax="100">
            <div class="pct-bar-fill ${cls}" style="width:${Math.min(sub.percentage, 100)}%"></div>
          </div>
        </div>
        <div class="subject-pct-row">
          <span class="spct ${cls}">${sub.percentage}%</span>
          <span class="badge ${pctBadge(sub.percentage).cls}">${pctBadge(sub.percentage).label}</span>
        </div>
        <div style="font-size:.75rem;color:var(--gray-400);margin-top:8px">
          ✅ ${sub.attended} attended &middot; ❌ ${sub.missed} missed &middot; Total: ${sub.total}
        </div>
      </div>`;
  }).join("");

  if (breakdown.length === 0) {
    cardsGrid.innerHTML = `<div class="empty-state"><span class="empty-icon">📚</span><p>No subjects found for your profile.</p></div>`;
  }

  // Detailed table
  const tbody = document.getElementById("subjectBreakdownTbody");
  tbody.innerHTML = breakdown.map(sub => `
    <tr>
      <td class="font-mono" style="font-weight:700;color:var(--indigo-600)">${sub.code}</td>
      <td>${sub.name}</td>
      <td style="text-align:center">${sub.credits}</td>
      <td style="text-align:center">${sub.total}</td>
      <td style="text-align:center;color:var(--success);font-weight:700">${sub.attended}</td>
      <td style="text-align:center;color:var(--danger);font-weight:700">${sub.missed}</td>
      <td>${pctBar(sub.percentage)}</td>
      <td><span class="badge ${pctBadge(sub.percentage).cls}">${pctBadge(sub.percentage).label}</span></td>
    </tr>
  `).join("") || `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--gray-400)">No data available.</td></tr>`;
}

/* =========================================================
   STUDENT HISTORY PAGE
   ========================================================= */
function renderStudentHistory() {
  const metrics   = StorageService.getStudentMetrics(currentUser.regNo);
  const subFilter = document.getElementById("stuHistSubFilter").value;
  const statusFilter = document.getElementById("stuHistStatusFilter").value;

  let hist = metrics.history;
  if (subFilter) hist = hist.filter(h => h.subjectCode === subFilter);
  if (statusFilter) hist = hist.filter(h => h.status === statusFilter);

  document.getElementById("stuHistCount").textContent = `${hist.length} record${hist.length !== 1 ? "s" : ""}`;
  const tbody = document.getElementById("stuHistTbody");

  if (hist.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><span class="empty-icon">📅</span><p>No attendance records found for the selected filters.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = hist.map(h => `
    <tr>
      <td style="font-weight:600">${formatDate(h.date)}</td>
      <td>${h.timeSlot}</td>
      <td class="font-mono">${h.subjectCode}</td>
      <td style="font-size:.85rem">${h.subjectName}</td>
      <td><span class="badge ${h.status === 'Present' ? 'present' : 'absent'}">${h.status === 'Present' ? '✅ Present' : '❌ Absent'}</span></td>
    </tr>
  `).join("");
}

/* =========================================================
   KEYBOARD SHORTCUTS
   ========================================================= */
document.addEventListener("keydown", function (e) {
  // Close modal with Escape
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-overlay.open").forEach(m => {
      m.classList.remove("open");
      document.body.style.overflow = "";
    });
  }
});
