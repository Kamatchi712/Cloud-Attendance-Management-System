/**
 * CloudAttendance - Application Configuration
 * 
 * Provides centralized settings for AWS Cloud Integration and Local Demo Mode.
 * To connect to a live AWS EC2 / API Gateway backend, toggle USE_AWS_BACKEND to true
 * and update API_BASE_URL to your deployed AWS API endpoint.
 */

const APP_CONFIG = {
    // Application Info
    APP_NAME: "Apex CloudAttendance",
    COLLEGE_NAME: "Apex Institute of Engineering & Technology",
    COLLEGE_CODE: "AIET-2026",
    ACADEMIC_YEAR: "2025-2026 (Even Semester)",
    
    // AWS Cloud Integration Settings
    // Set to true to route API calls to the AWS EC2 / API Gateway backend
    // Set to false to use client-side LocalStorage simulation (Demo Mode)
    USE_AWS_BACKEND: false,
    
    // Configurable API base URL for AWS EC2 or API Gateway
    API_BASE_URL: "http://localhost:5000/api",
    
    // AWS Cloud Services Reference (displayed in architecture status)
    AWS_SERVICES: {
        S3_BUCKET: "apex-cloud-attendance-frontend-prod",
        DYNAMODB_ATTENDANCE_TABLE: "College_Attendance_Records",
        DYNAMODB_STUDENTS_TABLE: "College_Students_Directory",
        REGION: "us-east-1",
        EC2_INSTANCE_TYPE: "t3.small",
        CLOUDWATCH_LOG_GROUP: "/aws/ec2/apex-attendance-api"
    },

    // Attendance Policy Thresholds
    THRESHOLDS: {
        MANDATORY_PERCENTAGE: 75.0, // Minimum attendance required for university exam eligibility
        WARNING_PERCENTAGE: 80.0,   // Early warning zone
        EXCELLENT_PERCENTAGE: 90.0  // Distinction/Honors level
    },

    // Storage Keys for LocalStorage Persistence
    STORAGE_KEYS: {
        STUDENTS: "apex_attendance_students",
        SUBJECTS: "apex_attendance_subjects",
        FACULTY: "apex_attendance_faculty",
        ATTENDANCE: "apex_attendance_records",
        CURRENT_USER: "apex_attendance_user",
        CONFIG_OVERRIDE: "apex_attendance_cloud_mode"
    }
};

// Export to window
if (typeof window !== "undefined") {
    window.APP_CONFIG = APP_CONFIG;
}
