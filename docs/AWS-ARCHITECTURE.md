# Apex CloudAttendance — AWS Cloud Architecture & Deployment Guide

> **⚠️ Demo Mode Notice:** The application currently runs fully in the browser using `localStorage` simulation.
> This guide explains **how to connect it to real AWS services** step by step.

---

## Architecture Overview

```
                   ┌──────────────────────────────────────┐
                   │           USER BROWSER               │
                   │  login.html  →  index.html           │
                   │  (S3 + CloudFront CDN delivery)      │
                   └─────────────┬────────────────────────┘
                                 │ HTTPS REST API calls
                                 │ (js/config.js → API_BASE_URL)
                   ┌─────────────▼────────────────────────┐
                   │      Amazon EC2 (t3.small)           │
                   │  Node.js / Express REST API          │
                   │  server/index.js                     │
                   │  IAM Role: apex-attendance-ec2-role  │
                   └─────────────┬────────────────────────┘
                        IAM Role │ (no hardcoded keys)
              ┌──────────────────┼──────────────────────┐
              ▼                  ▼                      ▼
   ┌──────────────────┐  ┌──────────────┐  ┌─────────────────────┐
   │  Amazon DynamoDB │  │  CloudWatch  │  │  Amazon S3          │
   │  4 Tables        │  │  Logs/Alarms │  │  Frontend Hosting   │
   └──────────────────┘  └──────────────┘  └─────────────────────┘
```

---

## Step 1 — Create DynamoDB Tables

Run these AWS CLI commands (or use the AWS Console):

```bash
# 1. Students Directory
aws dynamodb create-table \
  --table-name College_Students_Directory \
  --attribute-definitions \
    AttributeName=studentId,AttributeType=S \
    AttributeName=regNo,AttributeType=S \
    AttributeName=email,AttributeType=S \
    AttributeName=department,AttributeType=S \
    AttributeName=semester,AttributeType=N \
  --key-schema \
    AttributeName=studentId,KeyType=HASH \
  --global-secondary-indexes \
    "[{\"IndexName\":\"RegNo-GSI\",\"KeySchema\":[{\"AttributeName\":\"regNo\",\"KeyType\":\"HASH\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}},{\"IndexName\":\"Email-GSI\",\"KeySchema\":[{\"AttributeName\":\"email\",\"KeyType\":\"HASH\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}},{\"IndexName\":\"Dept-Sem-GSI\",\"KeySchema\":[{\"AttributeName\":\"department\",\"KeyType\":\"HASH\"},{\"AttributeName\":\"semester\",\"KeyType\":\"RANGE\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}}]" \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1

# 2. Attendance Records
aws dynamodb create-table \
  --table-name College_Attendance_Records \
  --attribute-definitions \
    AttributeName=sessionId,AttributeType=S \
    AttributeName=subjectDate,AttributeType=S \
    AttributeName=subjectCode,AttributeType=S \
    AttributeName=date,AttributeType=S \
  --key-schema \
    AttributeName=sessionId,KeyType=HASH \
  --global-secondary-indexes \
    "[{\"IndexName\":\"SubjectDate-GSI\",\"KeySchema\":[{\"AttributeName\":\"subjectDate\",\"KeyType\":\"HASH\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}},{\"IndexName\":\"Subject-Date-GSI\",\"KeySchema\":[{\"AttributeName\":\"subjectCode\",\"KeyType\":\"HASH\"},{\"AttributeName\":\"date\",\"KeyType\":\"RANGE\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}}]" \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1

# 3. Subjects
aws dynamodb create-table \
  --table-name College_Subjects \
  --attribute-definitions \
    AttributeName=subjectCode,AttributeType=S \
    AttributeName=department,AttributeType=S \
    AttributeName=semester,AttributeType=N \
  --key-schema \
    AttributeName=subjectCode,KeyType=HASH \
  --global-secondary-indexes \
    "[{\"IndexName\":\"Dept-Sem-GSI\",\"KeySchema\":[{\"AttributeName\":\"department\",\"KeyType\":\"HASH\"},{\"AttributeName\":\"semester\",\"KeyType\":\"RANGE\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}}]" \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1

# 4. Faculty Profiles
aws dynamodb create-table \
  --table-name College_Faculty_Profiles \
  --attribute-definitions \
    AttributeName=facultyId,AttributeType=S \
    AttributeName=email,AttributeType=S \
  --key-schema \
    AttributeName=facultyId,KeyType=HASH \
  --global-secondary-indexes \
    "[{\"IndexName\":\"Email-GSI\",\"KeySchema\":[{\"AttributeName\":\"email\",\"KeyType\":\"HASH\"}],\"Projection\":{\"ProjectionType\":\"ALL\"}}]" \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

---

## Step 2 — IAM Role for EC2 (Least-Privilege Policy)

Create an IAM role named `apex-attendance-ec2-role` and attach this inline policy.  
**Never embed AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY in frontend JavaScript.**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DynamoDBAttendanceTables",
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:UpdateItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:Scan",
        "dynamodb:BatchGetItem",
        "dynamodb:BatchWriteItem"
      ],
      "Resource": [
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Students_Directory",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Students_Directory/index/*",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Attendance_Records",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Attendance_Records/index/*",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Subjects",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Faculty_Profiles",
        "arn:aws:dynamodb:us-east-1:YOUR_ACCOUNT_ID:table/College_Faculty_Profiles/index/*"
      ]
    },
    {
      "Sid": "CloudWatchLogs",
      "Effect": "Allow",
      "Action": [
        "logs:CreateLogGroup",
        "logs:CreateLogStream",
        "logs:PutLogEvents"
      ],
      "Resource": "arn:aws:logs:us-east-1:YOUR_ACCOUNT_ID:log-group:/aws/ec2/apex-attendance-api:*"
    }
  ]
}
```

---

## Step 3 — Launch EC2 Instance

```bash
# Launch a t3.small with Amazon Linux 2023
# In AWS Console: EC2 → Launch Instance
# AMI: Amazon Linux 2023 AMI (x86_64)
# Instance type: t3.small
# IAM role: apex-attendance-ec2-role
# Security Group: allow HTTP (80), HTTPS (443), Custom TCP (5000) from your IP
# Key pair: create/select your keypair

# SSH into instance:
ssh -i your-keypair.pem ec2-user@YOUR_EC2_PUBLIC_IP

# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs

# Copy the server folder to EC2 and install dependencies:
# (from local machine)
scp -r -i your-keypair.pem ./server ec2-user@YOUR_EC2_PUBLIC_IP:~/apex-server

# On EC2:
cd ~/apex-server
npm install
npm start
```

---

## Step 4 — Update Frontend Config

In `js/config.js`, update these two settings:

```javascript
USE_AWS_BACKEND: true,   // Enable AWS backend routing
API_BASE_URL: "http://YOUR_EC2_PUBLIC_IP:5000/api",  // Your EC2 IP or domain
```

---

## Step 5 — Host Frontend on Amazon S3

```bash
# Create S3 bucket (bucket names must be globally unique)
aws s3 mb s3://apex-cloud-attendance-frontend --region us-east-1

# Enable static website hosting
aws s3 website s3://apex-cloud-attendance-frontend \
  --index-document login.html \
  --error-document login.html

# Upload all frontend files
aws s3 sync . s3://apex-cloud-attendance-frontend \
  --exclude "server/*" \
  --exclude "docs/*" \
  --exclude ".git/*" \
  --exclude "node_modules/*"

# Set public read policy
aws s3api put-bucket-policy \
  --bucket apex-cloud-attendance-frontend \
  --policy '{
    "Version":"2012-10-17",
    "Statement":[{
      "Sid":"PublicReadGetObject",
      "Effect":"Allow",
      "Principal":"*",
      "Action":"s3:GetObject",
      "Resource":"arn:aws:s3:::apex-cloud-attendance-frontend/*"
    }]
  }'
```

---

## Step 6 — CloudFront CDN Distribution

```bash
aws cloudfront create-distribution \
  --origin-domain-name apex-cloud-attendance-frontend.s3-website-us-east-1.amazonaws.com \
  --default-root-object login.html
```

> After deployment, your app will be accessible at:  
> `https://XXXXXXXXXXXX.cloudfront.net`

---

## Step 7 — CloudWatch Monitoring

```bash
# Create log group for EC2 API
aws logs create-log-group \
  --log-group-name /aws/ec2/apex-attendance-api \
  --region us-east-1

# Create alarms for API errors (5xx responses > 10 in 5 min)
aws cloudwatch put-metric-alarm \
  --alarm-name "apex-api-5xx-errors" \
  --metric-name "5XXError" \
  --namespace "AWS/ApiGateway" \
  --statistic Sum \
  --period 300 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1 \
  --alarm-actions arn:aws:sns:us-east-1:YOUR_ACCOUNT_ID:AlertTopic
```

---

## Security Checklist

| Item | Status |
|------|--------|
| No AWS keys in frontend JS | ✅ Enforced by architecture |
| EC2 uses IAM role (no hardcoded creds) | ✅ Required |
| DynamoDB access limited to 4 tables only | ✅ Least-privilege policy above |
| HTTPS via CloudFront + ACM | ⏳ Configure ACM certificate |
| Server-side role validation before attendance writes | ✅ In server/index.js |
| Input sanitization in backend | ✅ In server/index.js |
| CORS restricted to CloudFront domain | ⏳ Update CORS_ORIGIN in server |

---

## Estimated AWS Monthly Cost (Free Tier Eligible)

| Service | Tier | Est. Cost |
|---------|------|-----------|
| EC2 t3.small | ~730 hrs/mo | ~\$15/mo |
| DynamoDB | Pay-per-request (low traffic) | ~\$0–\$2/mo |
| S3 | < 1 GB frontend | ~\$0.023/GB |
| CloudFront | First 1TB free | ~\$0 |
| CloudWatch | First 10 metrics free | ~\$0 |

> **Total est.: ~\$15–18/mo** for a college-scale deployment.

---

*Generated by Apex CloudAttendance — Demo Mode. Last updated: October 2026.*
