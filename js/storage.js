/**
 * CloudAttendance - Storage & State Management Engine
 * 
 * Manages all client-side data persistence with LocalStorage, handles business logic,
 * attendance percentage calculations, duplicate prevention, and college threshold calculations.
 */

const StorageService = {
    /**
     * Initialize LocalStorage with seed data if empty
     */
    init: function() {
        if (!localStorage.getItem(APP_CONFIG.STORAGE_KEYS.STUDENTS)) {
            this.resetToDefault();
        }
    },

    /**
     * Resets application data back to fresh realistic seed data
     */
    resetToDefault: function() {
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.STUDENTS, JSON.stringify(SEED_DATA.students));
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.SUBJECTS, JSON.stringify(SEED_DATA.subjects));
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.FACULTY, JSON.stringify(SEED_DATA.faculty));
        
        const initialAttendance = SEED_DATA.generateInitialAttendance();
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.ATTENDANCE, JSON.stringify(initialAttendance));
        console.log("CloudAttendance: LocalStorage initialized with fresh seed data.");
    },

    // ==========================================
    // AUTHENTICATION & SESSION MANAGEMENT
    // ==========================================

    getCurrentUser: function() {
        const userJson = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.CURRENT_USER);
        if (!userJson) return null;
        try {
            return JSON.parse(userJson);
        } catch (e) {
            return null;
        }
    },

    setCurrentUser: function(user) {
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    },

    logout: function() {
        localStorage.removeItem(APP_CONFIG.STORAGE_KEYS.CURRENT_USER);
    },

    /**
     * Authenticates a user against local demo faculty/student records
     */
    authenticateDemo: function(identifier, password, role) {
        const cleanId = (identifier || "").trim().toLowerCase();
        const cleanPass = (password || "").trim();

        if (role === "faculty") {
            const facultyList = this.getFaculty();
            const found = facultyList.find(f => 
                (f.email.toLowerCase() === cleanId || f.id.toLowerCase() === cleanId) &&
                f.password === cleanPass
            );
            return found || null;
        } else {
            const studentList = this.getStudents();
            const found = studentList.find(s => 
                (s.regNo.toLowerCase() === cleanId || s.email.toLowerCase() === cleanId) &&
                s.password === cleanPass
            );
            return found || null;
        }
    },

    // ==========================================
    // STUDENT DIRECTORY CRUD
    // ==========================================

    getStudents: function() {
        const data = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.STUDENTS);
        return data ? JSON.parse(data) : [];
    },

    getStudentByRegNo: function(regNo) {
        const students = this.getStudents();
        return students.find(s => s.regNo.toUpperCase() === regNo.toUpperCase()) || null;
    },

    addStudent: function(newStudent) {
        const students = this.getStudents();
        
        // Validate uniqueness of Register Number
        const duplicateReg = students.some(s => s.regNo.toUpperCase() === newStudent.regNo.trim().toUpperCase());
        if (duplicateReg) {
            throw new Error(`Register Number "${newStudent.regNo}" is already assigned to an existing student.`);
        }

        // Validate uniqueness of Email
        const duplicateEmail = students.some(s => s.email.toLowerCase() === newStudent.email.trim().toLowerCase());
        if (duplicateEmail) {
            throw new Error(`Email address "${newStudent.email}" is already registered.`);
        }

        const student = {
            id: `STU${Date.now().toString().slice(-4)}`,
            regNo: newStudent.regNo.trim().toUpperCase(),
            name: newStudent.name.trim(),
            email: newStudent.email.trim().toLowerCase(),
            password: newStudent.password || "student123",
            role: "student",
            department: newStudent.department || "CSE",
            semester: parseInt(newStudent.semester) || 5,
            year: newStudent.year || "3rd Year",
            section: newStudent.section || "A",
            phone: newStudent.phone || "+91 98765 00000",
            gender: newStudent.gender || "Other",
            avatar: newStudent.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80"
        };

        students.push(student);
        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.STUDENTS, JSON.stringify(students));
        return student;
    },

    updateStudent: function(regNo, updatedFields) {
        const students = this.getStudents();
        const index = students.findIndex(s => s.regNo.toUpperCase() === regNo.toUpperCase());
        if (index === -1) {
            throw new Error(`Student with Register No "${regNo}" not found.`);
        }

        // Check if updating email clashes with someone else
        if (updatedFields.email) {
            const emailClash = students.some((s, idx) => 
                idx !== index && s.email.toLowerCase() === updatedFields.email.trim().toLowerCase()
            );
            if (emailClash) {
                throw new Error(`Email "${updatedFields.email}" is already used by another student.`);
            }
        }

        students[index] = {
            ...students[index],
            ...updatedFields,
            regNo: students[index].regNo // Keep original regNo immutable for data integrity
        };

        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.STUDENTS, JSON.stringify(students));
        return students[index];
    },

    deleteStudent: function(regNo) {
        const students = this.getStudents();
        const initialCount = students.length;
        const filtered = students.filter(s => s.regNo.toUpperCase() !== regNo.toUpperCase());
        
        if (filtered.length === initialCount) {
            throw new Error(`Student with Register No "${regNo}" not found.`);
        }

        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.STUDENTS, JSON.stringify(filtered));
        return true;
    },

    // ==========================================
    // SUBJECTS & FACULTY DIRECTORY
    // ==========================================

    getSubjects: function() {
        const data = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.SUBJECTS);
        return data ? JSON.parse(data) : [];
    },

    getSubjectByCode: function(code) {
        const subjects = this.getSubjects();
        return subjects.find(s => s.code.toUpperCase() === code.toUpperCase()) || null;
    },

    getFaculty: function() {
        const data = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.FACULTY);
        return data ? JSON.parse(data) : [];
    },

    // ==========================================
    // ATTENDANCE SESSIONS & DUPLICATE CHECKS
    // ==========================================

    getAttendanceRecords: function() {
        const data = localStorage.getItem(APP_CONFIG.STORAGE_KEYS.ATTENDANCE);
        return data ? JSON.parse(data) : [];
    },

    /**
     * Duplicate Prevention:
     * Checks if attendance has already been recorded for this exact Subject and Date.
     * Prevents accidental double marking on the same day.
     */
    findDuplicateSession: function(subjectCode, date) {
        const records = this.getAttendanceRecords();
        return records.find(r => 
            r.subjectCode.toUpperCase() === subjectCode.toUpperCase() && 
            r.date === date
        ) || null;
    },

    /**
     * Saves or updates an attendance session
     */
    saveAttendanceSession: function(sessionData, overwriteExisting = false) {
        const records = this.getAttendanceRecords();
        const existingIndex = records.findIndex(r => 
            r.subjectCode.toUpperCase() === sessionData.subjectCode.toUpperCase() &&
            r.date === sessionData.date
        );

        if (existingIndex !== -1 && !overwriteExisting) {
            throw new Error(`Attendance for ${sessionData.subjectCode} on ${sessionData.date} already exists. Please confirm to update the existing record.`);
        }

        const presentCount = Object.values(sessionData.attendance).filter(v => v === "Present").length;
        const absentCount = Object.values(sessionData.attendance).filter(v => v === "Absent").length;
        const totalCount = Object.keys(sessionData.attendance).length;

        const recordToSave = {
            id: (existingIndex !== -1) ? records[existingIndex].id : `REC-${Date.now()}`,
            subjectCode: sessionData.subjectCode,
            subjectName: sessionData.subjectName || sessionData.subjectCode,
            facultyId: sessionData.facultyId || "FAC101",
            date: sessionData.date,
            timeSlot: sessionData.timeSlot || "09:30 AM - 10:30 AM",
            attendance: sessionData.attendance,
            markedAt: new Date().toISOString(),
            totalStudents: totalCount,
            presentCount: presentCount,
            absentCount: absentCount,
            remarks: sessionData.remarks || ""
        };

        if (existingIndex !== -1) {
            records[existingIndex] = recordToSave;
        } else {
            records.unshift(recordToSave);
        }

        localStorage.setItem(APP_CONFIG.STORAGE_KEYS.ATTENDANCE, JSON.stringify(records));
        return recordToSave;
    },

    // ==========================================
    // ATTENDANCE CALCULATIONS & ANALYTICS
    // ==========================================

    /**
     * Calculates comprehensive attendance metrics for a specific student
     */
    getStudentMetrics: function(regNo) {
        const records = this.getAttendanceRecords();
        const subjects = this.getSubjects();
        const upperReg = regNo.toUpperCase();

        let totalConducted = 0;
        let totalAttended = 0;
        let totalMissed = 0;

        // Subject-wise tracking
        const subjectMap = {};
        subjects.forEach(sub => {
            subjectMap[sub.code] = {
                code: sub.code,
                name: sub.name,
                credits: sub.credits,
                facultyName: sub.facultyName,
                total: 0,
                attended: 0,
                missed: 0,
                percentage: 0
            };
        });

        // History log items
        const history = [];

        records.forEach(session => {
            if (session.attendance && session.attendance.hasOwnProperty(upperReg)) {
                const status = session.attendance[upperReg];
                totalConducted++;

                if (status === "Present") {
                    totalAttended++;
                } else {
                    totalMissed++;
                }

                // Add to subject stats
                if (!subjectMap[session.subjectCode]) {
                    subjectMap[session.subjectCode] = {
                        code: session.subjectCode,
                        name: session.subjectName,
                        credits: 3,
                        facultyName: "Faculty",
                        total: 0,
                        attended: 0,
                        missed: 0,
                        percentage: 0
                    };
                }

                subjectMap[session.subjectCode].total++;
                if (status === "Present") {
                    subjectMap[session.subjectCode].attended++;
                } else {
                    subjectMap[session.subjectCode].missed++;
                }

                // Append to history
                history.push({
                    id: session.id,
                    date: session.date,
                    timeSlot: session.timeSlot,
                    subjectCode: session.subjectCode,
                    subjectName: session.subjectName,
                    status: status,
                    markedAt: session.markedAt
                });
            }
        });

        // Compute overall percentage
        const overallPercentage = totalConducted === 0 
            ? 0 
            : Number(((totalAttended / totalConducted) * 100).toFixed(1));

        // Compute subject percentages and ratings
        const subjectBreakdown = Object.values(subjectMap).map(sub => {
            const pct = sub.total === 0 ? 0 : Number(((sub.attended / sub.total) * 100).toFixed(1));
            let statusBadge = "normal";
            if (pct >= APP_CONFIG.THRESHOLDS.EXCELLENT_PERCENTAGE) statusBadge = "excellent";
            else if (pct < APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE) statusBadge = "critical";
            else if (pct < APP_CONFIG.THRESHOLDS.WARNING_PERCENTAGE) statusBadge = "warning";

            return {
                ...sub,
                percentage: pct,
                statusBadge: statusBadge
            };
        });

        // Smart Attendance Threshold Advisor (Classes to attend / Safe to skip)
        // Formula: P = (A + x) / (T + x) >= 0.75  =>  x = ceil((0.75*T - A) / 0.25) = ceil(3*T - 4*A)
        // If already >= 75%: Safe skips y = floor(A/0.75 - T) = floor(4*A / 3 - T)
        let classesNeededFor75 = 0;
        let safeClassesToSkip = 0;

        if (totalConducted > 0) {
            if (overallPercentage < APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE) {
                const rawNeeded = Math.ceil((0.75 * totalConducted - totalAttended) / 0.25);
                classesNeededFor75 = Math.max(1, rawNeeded);
            } else {
                const rawSkips = Math.floor((totalAttended / 0.75) - totalConducted);
                safeClassesToSkip = Math.max(0, rawSkips);
            }
        }

        // Sort history by date descending
        history.sort((a, b) => new Date(b.date) - new Date(a.date));

        return {
            regNo: upperReg,
            totalConducted: totalConducted,
            totalAttended: totalAttended,
            totalMissed: totalMissed,
            overallPercentage: overallPercentage,
            isBelowThreshold: overallPercentage < APP_CONFIG.THRESHOLDS.MANDATORY_PERCENTAGE,
            classesNeededFor75: classesNeededFor75,
            safeClassesToSkip: safeClassesToSkip,
            subjectBreakdown: subjectBreakdown,
            history: history
        };
    },

    /**
     * Calculates overall statistics for the Faculty Dashboard
     */
    getFacultyMetrics: function(selectedDate) {
        const students = this.getStudents();
        const records = this.getAttendanceRecords();

        // Calculate cumulative individual percentages for all students
        const studentStats = students.map(stu => {
            const metrics = this.getStudentMetrics(stu.regNo);
            return {
                ...stu,
                totalClasses: metrics.totalConducted,
                attendedClasses: metrics.totalAttended,
                percentage: metrics.overallPercentage,
                isLow: metrics.isBelowThreshold
            };
        });

        // Average overall attendance percentage across all students
        const studentsWithClasses = studentStats.filter(s => s.totalClasses > 0);
        const overallAveragePct = studentsWithClasses.length === 0 
            ? 0 
            : Number((studentsWithClasses.reduce((acc, curr) => acc + curr.percentage, 0) / studentsWithClasses.length).toFixed(1));

        // Find records for the selected date (default to latest date if not found)
        const targetDate = selectedDate || (records.length > 0 ? records[0].date : new Date().toISOString().split("T")[0]);
        const daySessions = records.filter(r => r.date === targetDate);

        let presentToday = 0;
        let absentToday = 0;

        if (daySessions.length > 0) {
            daySessions.forEach(session => {
                presentToday += session.presentCount || 0;
                absentToday += session.absentCount || 0;
            });
        } else {
            // If no sessions on target date, use the most recent recorded session for realistic showcase
            const latestSession = records[0];
            if (latestSession) {
                presentToday = latestSession.presentCount;
                absentToday = latestSession.absentCount;
            }
        }

        // Weekly trend calculation (last 5 distinct dates)
        const dateMap = {};
        records.forEach(r => {
            if (!dateMap[r.date]) {
                dateMap[r.date] = { date: r.date, present: 0, total: 0 };
            }
            dateMap[r.date].present += r.presentCount;
            dateMap[r.date].total += (r.presentCount + r.absentCount);
        });

        const weeklyTrend = Object.values(dateMap)
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(-6)
            .map(d => ({
                date: d.date,
                displayDate: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
                percentage: d.total === 0 ? 0 : Number(((d.present / d.total) * 100).toFixed(1))
            }));

        // Recent activity feed (last 5 sessions)
        const recentActivity = records.slice(0, 5).map(r => ({
            id: r.id,
            subjectCode: r.subjectCode,
            subjectName: r.subjectName,
            date: r.date,
            timeSlot: r.timeSlot,
            presentCount: r.presentCount,
            absentCount: r.absentCount,
            totalStudents: r.totalStudents,
            percentage: r.totalStudents === 0 ? 0 : Number(((r.presentCount / r.totalStudents) * 100).toFixed(1)),
            markedAt: r.markedAt
        }));

        return {
            totalStudents: students.length,
            presentToday: presentToday,
            absentToday: absentToday,
            overallAveragePct: overallAveragePct,
            studentStats: studentStats,
            weeklyTrend: weeklyTrend,
            recentActivity: recentActivity,
            targetDate: targetDate
        };
    },

    /**
     * Generates CSV string of attendance report
     */
    exportAttendanceCSV: function(filterSubject = "ALL", filterDate = "ALL") {
        const records = this.getAttendanceRecords();
        const students = this.getStudents();
        const studentMap = {};
        students.forEach(s => { studentMap[s.regNo] = s; });

        let filteredRecords = records;
        if (filterSubject !== "ALL") {
            filteredRecords = filteredRecords.filter(r => r.subjectCode === filterSubject);
        }
        if (filterDate !== "ALL") {
            filteredRecords = filteredRecords.filter(r => r.date === filterDate);
        }

        const rows = [
            ["Apex Institute of Engineering & Technology - Attendance Report"],
            [`Generated At: ${new Date().toLocaleString()}`, `Subject Filter: ${filterSubject}`, `Date Filter: ${filterDate}`],
            [],
            ["Date", "Time Slot", "Subject Code", "Subject Name", "Register No", "Student Name", "Department", "Semester", "Status"]
        ];

        filteredRecords.forEach(session => {
            Object.keys(session.attendance).forEach(regNo => {
                const stu = studentMap[regNo] || { name: "Unknown", department: "CSE", semester: 5 };
                const status = session.attendance[regNo];
                rows.push([
                    session.date,
                    session.timeSlot,
                    session.subjectCode,
                    `"${session.subjectName.replace(/"/g, '""')}"`,
                    regNo,
                    `"${stu.name.replace(/"/g, '""')}"`,
                    stu.department,
                    stu.semester,
                    status
                ]);
            });
        });

        return rows.map(r => r.join(",")).join("\n");
    }
};

// Initialize on script load
StorageService.init();

// Export to window
if (typeof window !== "undefined") {
    window.StorageService = StorageService;
}
