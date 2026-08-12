# RecruitAI Candidate Ingestion Test Scenarios

This document contains a set of test scenarios and sample email templates designed to validate the **RecruitAI Ingestion Pipeline** (n8n workflow, Next.js API, and MongoDB).

---

## How to Run These Tests

1. **Option A (End-to-End Mailbox Test):**
   Send an email to the inbox monitored by your n8n workflow using one of the subjects and bodies below. Attach a sample resume file (PDF or DOCX) to trigger the attachment parsing steps.

2. **Option B (Direct API Webhook Ingestion):**
   Post the payload directly to the Next.js API Webhook `/api/n8n/webhook` using Postman, curl, or a script to test the backend scoring and database ingestion.

---

## Scenario 1: Java & Spring Boot Application

* **Goal:** Verify classification under the `Java` category, backend technology skill parsing, and numeric experience extraction.

### Email Subject
```text
Application: Senior Java Developer - Amit Sharma
```

### Email Body
```text
Dear HR Team,

I would like to apply for the Senior Java Developer position. I have extensive experience building scalable microservices and backend systems using Java and Spring Boot.

My details are:
Full Name: Amit Sharma
Mobile Number: 9876543210
Primary skill: Java
Total Experience: 6.5 years
Relevant Experience: 5 years
Current CTC: 15 LPA
Expected CTC: 20 LPA
Notice Period: 30 Days
Current Company: TechSolutions Corp
Current Location: Bangalore
```

### Expected Output Fields
* **Primary Technology:** `Java`
* **Technology Category:** `Java`
* **Skills Extracted:** `["java", "spring boot", "microservices"]`
* **Total Experience:** `6.5`
* **Recommendation:** `SHORTLIST` (based on experience > 2 years and overall score >= 70)

---

## Scenario 2: Pega Systems Architect (with Certifications)

* **Goal:** Validate classification under the `Pega` category and test parsing of multiple certifications (e.g. CSA, CSSA).

### Email Subject
```text
Application: Pega Certified CSSA - Priya Nair
```

### Email Body
```text
Dear Hiring Team,

I am applying for the Pega Lead System Architect role. I am a Pega Certified Senior System Architect (CSSA) with solid experience in Pega PRPC rules development, case management framework, and decisioning.

My details are:
Full Name: Priya Nair
Mobile Number: 8765432109
Primary skill: Pega
Total Experience: 8 years
Relevant Experience: 8 years
Current CTC: 22 LPA
Expected CTC: 28 LPA
Notice Period: 15 Days
Current Company: Global BPM Services
Current Location: Hyderabad
```

### Expected Output Fields
* **Primary Technology:** `Pega`
* **Technology Category:** `Pega`
* **Skills Extracted:** `["pega", "pegasystems", "case management framework", "cssa"]`
* **Certifications Extracted:** `["Pega Certified", "CSSA", "Pega Senior System Architect"]`
* **Total Experience:** `8`

---

## Scenario 3: React Frontend Engineer

* **Goal:** Validate classification under the `React` category and test frontend ecosystem skill extraction (React, Redux, Tailwind, TypeScript).

### Email Subject
```text
Application: React Frontend Developer - Rohan Joshi
```

### Email Body
```text
Hello Hiring Manager,

Please accept my application for the React Developer position. I specialize in building responsive user interfaces using ReactJS, Redux, TypeScript, and Tailwind CSS.

My details are:
Full Name: Rohan Joshi
Mobile Number: 7654321098
Primary skill: React
Total Experience: 4 years
Relevant Experience: 3.5 years
Current CTC: 12 LPA
Expected CTC: 16 LPA
Notice Period: 60 Days
Current Company: Innovate Web Labs
Current Location: Pune
```

### Expected Output Fields
* **Primary Technology:** `React`
* **Technology Category:** `React`
* **Skills Extracted:** `["react", "reactjs", "redux", "typescript", "tailwind"]`
* **Total Experience:** `4`

---

## Scenario 4: AI & ML Engineer

* **Goal:** Validate classification under the `AI & ML` category, Python toolsets parsing, and cloud computing certification matching.

### Email Subject
```text
Application: Machine Learning Specialist - Vikram Sen
```

### Email Body
```text
Hi HR,

I am interested in applying for the AI / ML Engineer vacancy. I have solid expertise in machine learning, deep learning, PyTorch, and NLP models. I am also Google Cloud Certified.

My details are:
Full Name: Vikram Sen
Mobile Number: 6543210987
Primary skill: AI & ML
Total Experience: 5.5 years
Relevant Experience: 4.5 years
Current CTC: 24 LPA
Expected CTC: 30 LPA
Notice Period: 90 Days
Current Company: AI Research Labs
Current Location: Mumbai
```

### Expected Output Fields
* **Primary Technology:** `AI & ML`
* **Technology Category:** `AI & ML`
* **Skills Extracted:** `["machine learning", "deep learning", "pytorch", "nlp", "python"]`
* **Certifications Extracted:** `["Google Cloud Certified"]`
* **Total Experience:** `5.5`

---

## Scenario 5: Duplicate Candidate Ingestion

* **Goal:** Verify that sending another email using an existing candidate's email address marks `isDuplicate: true` on the new candidate record, updates their scores, and links them, without duplicating the base record.

### Steps to Test
1. Send **Scenario 3 (Rohan Joshi)** email.
2. Send the updated email body below shortly after using the **same candidate email address** (e.g. from the same sender email address, or specifying the exact same email `rohan.joshi@example.com` in the text fields), but with modified CTC/Notice Period details.

### Email Subject
```text
Updated Application: React Frontend Developer - Rohan Joshi
```

### Email Body
```text
Dear Hiring Manager,

I am sending an updated profile as I have recently completed my notice period.

My details are:
Full Name: Rohan Joshi
Mobile Number: 7654321098
Primary skill: React
Total Experience: 4.2 years
Relevant Experience: 3.8 years
Current CTC: 12 LPA
Expected CTC: 15 LPA
Notice Period: Immediate
Current Company: Innovate Web Labs
Current Location: Pune
```

### Expected Output Fields
* **isDuplicate:** `true`
* **duplicateOf:** [Object ID of candidate created in Step 1]
* **Dashboard Update:** Shows updated status or timeline event under the original candidate Rohan Joshi's profile page without creating a duplicate candidate entry in the pipeline.
