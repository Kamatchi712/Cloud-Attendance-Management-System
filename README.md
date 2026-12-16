# ☁️ CloudAttendance – Cloud-Based Attendance Management System

## 📌 Project Overview

CloudAttendance is a web-based attendance management system designed to simplify student attendance tracking and management.

The project provides a user-friendly interface for managing student details, faculty information, subjects, and attendance records.

It includes a local demo mode and a Node.js backend designed for AWS cloud integration.

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- AWS Architecture
- Amazon DynamoDB (backend integration design)
- Amazon EC2
- Amazon S3
- Amazon CloudFront
- Amazon CloudWatch

## ✨ Features

### Student Management
- Add Student Details
- View Student Information
- Manage Student Records

### Attendance Management
- Mark Student Attendance
- View Attendance Records
- Calculate Attendance Percentage
- Track Present and Absent Students

### Faculty Management
- Faculty Login Interface
- Faculty Information Management

### Subject Management
- Manage Subject Details
- Organize Subjects by Department and Semester

### Cloud Integration Design
- Node.js REST API
- AWS DynamoDB Integration
- AWS EC2 Backend Deployment Design
- Amazon S3 Frontend Hosting Design
- CloudWatch Monitoring Design

## 📂 Project Structure

```text
Cloud-Attendance-Management-System/
│
├── css/
│   └── style.css
│
├── docs/
│   └── AWS-ARCHITECTURE.md
│
├── js/
│   ├── app.js
│   ├── config.js
│   ├── data.js
│   └── storage.js
│
├── server/
│   ├── index.js
│   └── package.json
│
├── index.html
├── login.html
└── README.md
```

## ▶️ How to Run the Project

### Frontend

1. Download or clone this repository.
2. Open the project folder.
3. Open `login.html` in your web browser.
4. Explore the attendance management interface.

### Backend Setup

1. Install Node.js (version 20 or above).
2. Open the terminal inside the server folder.
3. Install the dependencies:

```bash
npm install
```

4. Start the backend server:

```bash
npm start
```

The backend server runs on port 5000 by default.

## ☁️ AWS Cloud Architecture

The project includes documentation for integrating the following AWS services:

- Amazon EC2 – Backend server hosting
- Amazon DynamoDB – Database storage
- Amazon S3 – Frontend hosting
- Amazon CloudFront – Content delivery
- Amazon CloudWatch – Monitoring

Refer to `docs/AWS-ARCHITECTURE.md` for deployment instructions.

**Note:** AWS deployment is documented but is not included as a completed live deployment in this repository.

## 🎯 Project Objective

The main objective is to develop a digital attendance management solution that reduces manual attendance work and makes student attendance records easier to manage.

## 🚀 Future Enhancements

- Biometric Attendance Integration
- QR Code-Based Attendance
- AWS Cognito Authentication
- Automated Attendance Reports
- Email Notifications
- Live Cloud Database Integration

## 👩‍💻 Project Type

Cloud Computing / Web Development Mini Project

