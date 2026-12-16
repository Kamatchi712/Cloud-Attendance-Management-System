/**
 * CloudAttendance - Realistic Seed Data
 * 
 * Fictional sample student, faculty, subject, and historical attendance data
 * for college demonstration. No real personal information is used.
 */

const SEED_DATA = {
    // Academic Departments
    departments: [
        { id: "CSE", name: "Computer Science & Engineering", code: "CSE" },
        { id: "IT", name: "Information Technology", code: "IT" },
        { id: "ECE", name: "Electronics & Communication Engineering", code: "ECE" },
        { id: "AIDS", name: "Artificial Intelligence & Data Science", code: "AI&DS" }
    ],

    // Subjects Taught This Semester
    subjects: [
        {
            code: "CS501",
            name: "Cloud Computing Architecture",
            credits: 4,
            department: "CSE",
            semester: 5,
            facultyId: "FAC101",
            facultyName: "Prof. Rajesh Sharma"
        },
        {
            code: "CS502",
            name: "Distributed Database Systems",
            credits: 4,
            department: "CSE",
            semester: 5,
            facultyId: "FAC102",
            facultyName: "Dr. Anita Roy"
        },
        {
            code: "CS503",
            name: "Advanced Computer Networks",
            credits: 3,
            department: "CSE",
            semester: 5,
            facultyId: "FAC101",
            facultyName: "Prof. Rajesh Sharma"
        },
        {
            code: "CS504",
            name: "Machine Learning & AI",
            credits: 4,
            department: "CSE",
            semester: 5,
            facultyId: "FAC103",
            facultyName: "Prof. Vikram Patel"
        },
        {
            code: "CS505",
            name: "Full Stack Web Engineering",
            credits: 3,
            department: "CSE",
            semester: 5,
            facultyId: "FAC102",
            facultyName: "Dr. Anita Roy"
        }
    ],

    // Faculty Profiles
    faculty: [
        {
            id: "FAC101",
            name: "Prof. Rajesh Sharma",
            email: "prof.sharma@apex.edu",
            password: "faculty123", // Demo password
            role: "faculty",
            designation: "Professor & Head of Department",
            department: "CSE",
            cabin: "Block A - Room 402",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
        },
        {
            id: "FAC102",
            name: "Dr. Anita Roy",
            email: "anita.roy@apex.edu",
            password: "faculty123",
            role: "faculty",
            designation: "Associate Professor",
            department: "CSE",
            cabin: "Block A - Room 408",
            avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
        },
        {
            id: "FAC103",
            name: "Prof. Vikram Patel",
            email: "vikram.patel@apex.edu",
            password: "faculty123",
            role: "faculty",
            designation: "Assistant Professor",
            department: "CSE",
            cabin: "Block B - Room 204",
            avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80"
        }
    ],

    // Student Profiles (16 realistic students with varied attendance rates)
    students: [
        {
            id: "STU101",
            regNo: "21CS042",
            name: "Aditi Rao",
            email: "aditi.rao@apex.edu",
            password: "student123", // Demo password
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43210",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU102",
            regNo: "21CS018",
            name: "Rohan Sharma",
            email: "rohan.sharma@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43211",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU103",
            regNo: "21CS005",
            name: "Priya Nair",
            email: "priya.nair@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43212",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU104",
            regNo: "21CS029",
            name: "Karthik Sundaram",
            email: "karthik.s@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43213",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU105",
            regNo: "21CS034",
            name: "Sneha Mukherjee",
            email: "sneha.m@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43214",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU106",
            regNo: "21CS011",
            name: "Arjun Verma",
            email: "arjun.verma@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43215",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU107",
            regNo: "21CS045",
            name: "Ananya Iyer",
            email: "ananya.iyer@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43216",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU108",
            regNo: "21CS052",
            name: "Vikas Joshi",
            email: "vikas.j@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43217",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU109",
            regNo: "21CS060",
            name: "Divya Balan",
            email: "divya.b@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43218",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU110",
            regNo: "21CS023",
            name: "Rahul Chawla",
            email: "rahul.c@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43219",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU111",
            regNo: "21CS037",
            name: "Meera Menon",
            email: "meera.m@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43220",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1548142813-c348350df52b?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU112",
            regNo: "21CS015",
            name: "Siddharth Sen",
            email: "sid.sen@apex.edu",
            password: "student123",
            role: "student",
            department: "CSE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43221",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU113",
            regNo: "21IT008",
            name: "Pooja Hegde",
            email: "pooja.h@apex.edu",
            password: "student123",
            role: "student",
            department: "IT",
            semester: 5,
            year: "3rd Year",
            section: "B",
            phone: "+91 98765 43222",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU114",
            regNo: "21IT014",
            name: "Nikhil Kulkarni",
            email: "nikhil.k@apex.edu",
            password: "student123",
            role: "student",
            department: "IT",
            semester: 5,
            year: "3rd Year",
            section: "B",
            phone: "+91 98765 43223",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU115",
            regNo: "21EC003",
            name: "Tanvi Saxena",
            email: "tanvi.s@apex.edu",
            password: "student123",
            role: "student",
            department: "ECE",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43224",
            gender: "Female",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80"
        },
        {
            id: "STU116",
            regNo: "21AD021",
            name: "Varun Reddy",
            email: "varun.r@apex.edu",
            password: "student123",
            role: "student",
            department: "AIDS",
            semester: 5,
            year: "3rd Year",
            section: "A",
            phone: "+91 98765 43225",
            gender: "Male",
            avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&auto=format&fit=crop&q=80"
        }
    ],

    /**
     * Initial Seed Attendance Sessions
     * A record session has:
     * - id: unique uuid
     * - subjectCode: e.g. "CS501"
     * - subjectName: e.g. "Cloud Computing Architecture"
     * - facultyId: "FAC101"
     * - date: "YYYY-MM-DD"
     * - timeSlot: "09:30 AM - 10:30 AM"
     * - attendance: { [regNo]: "Present" | "Absent" }
     * - markedAt: ISO timestamp
     */
    generateInitialAttendance: function() {
        // We will generate 8 days of realistic past classes across subjects
        const records = [];
        const baseDates = [
            "2026-10-06",
            "2026-10-07",
            "2026-10-08",
            "2026-10-09",
            "2026-10-12",
            "2026-10-13",
            "2026-10-14",
            "2026-10-15"
        ];

        // Specific profiles to simulate real college situations:
        // - Aditi Rao (21CS042): High attendance (~88%)
        // - Rohan Sharma (21CS018): Low attendance (~62%) -> TRIGGERS < 75% WARNING
        // - Priya Nair (21CS005): Excellent attendance (~95%)
        // - Arjun Verma (21CS011): Borderline attendance (~74%) -> TRIGGERS BORDERLINE WARNING
        
        const cseStudents = this.students.filter(s => s.department === "CSE");
        
        const schedule = [
            { subject: "CS501", slot: "09:30 AM - 10:30 AM", faculty: "FAC101" },
            { subject: "CS502", slot: "10:45 AM - 11:45 AM", faculty: "FAC102" },
            { subject: "CS503", slot: "01:30 PM - 02:30 PM", faculty: "FAC101" },
            { subject: "CS504", slot: "02:45 PM - 03:45 PM", faculty: "FAC103" }
        ];

        let counter = 100;
        baseDates.forEach(date => {
            schedule.forEach(item => {
                counter++;
                const attendanceMap = {};

                cseStudents.forEach(stu => {
                    let isPresent = true;

                    // Customize attendance behavior per student for realism
                    if (stu.regNo === "21CS018") {
                        // Rohan Sharma: Frequently absent (low attendance < 75%)
                        // Absent on odd numbered sessions
                        isPresent = (counter % 3 === 0);
                    } else if (stu.regNo === "21CS011") {
                        // Arjun Verma: Borderline attendance (~72%)
                        isPresent = (counter % 4 !== 0);
                    } else if (stu.regNo === "21CS005") {
                        // Priya Nair: Almost always present (~96%)
                        isPresent = (counter % 14 !== 0);
                    } else if (stu.regNo === "21CS042") {
                        // Aditi Rao: Good attendance (~88%)
                        isPresent = (counter % 8 !== 0);
                    } else {
                        // General random realism with ~85% average presence
                        isPresent = (Math.sin(counter * 31 + parseInt(stu.regNo.slice(-2))) > -0.65);
                    }

                    attendanceMap[stu.regNo] = isPresent ? "Present" : "Absent";
                });

                const subjObj = this.subjects.find(s => s.code === item.subject);

                records.push({
                    id: `REC-${counter}`,
                    subjectCode: item.subject,
                    subjectName: subjObj ? subjObj.name : item.subject,
                    facultyId: item.faculty,
                    date: date,
                    timeSlot: item.slot,
                    attendance: attendanceMap,
                    markedAt: `${date}T11:00:00.000Z`,
                    totalStudents: cseStudents.length,
                    presentCount: Object.values(attendanceMap).filter(v => v === "Present").length,
                    absentCount: Object.values(attendanceMap).filter(v => v === "Absent").length
                });
            });
        });

        return records;
    }
};

// Export to window
if (typeof window !== "undefined") {
    window.SEED_DATA = SEED_DATA;
}
