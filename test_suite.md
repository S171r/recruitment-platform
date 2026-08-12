# RecruitAI Comprehensive Ingestion Test Suite

This document contains a complete set of test scenarios. For each scenario, we provide:
1. **Email Metadata** (Subject & Body)
2. **Resume Attachment Content** in Markdown (which you can use to create test PDF/DOCX files)
3. **Expected Pipeline Results** (extracted skills, certifications, category, and experience)

---

## Scenario 1: Java & Spring Boot Developer (Amit Sharma)

### ✉️ Email Details
* **Subject:** `Application: Senior Java Developer - Amit Sharma`
* **Body:**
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

### 📄 Resume Attachment (`amit_sharma_resume.md`)
```markdown
# AMIT SHARMA
**Senior Java Developer**

* Email: amit.sharma@example.com
* Phone: +91 9876543210
* Location: Bangalore, India
* GitHub: github.com/amit-sharma-java

---

## PROFESSIONAL SUMMARY
Senior Software Engineer with 6.5 years of experience specializing in Java, backend engineering, and distributed microservices architecture. Strong expertise in building REST APIs using Spring Boot, managing data persistence with Hibernate and JPA, and orchestrating containers with Docker.

---

## TECHNICAL SKILLS
* **Backend:** Java 11, Java 17, Spring Boot, Spring MVC, Spring Security, Hibernate, JPA, J2EE
* **Microservices:** Spring Cloud, Eureka, API Gateway, REST APIs
* **Database & Caching:** PostgreSQL, MySQL, Redis
* **Build & Dev Tools:** Maven, Gradle, Git, JUnit, Tomcat, Log4j
* **Containerization & CI/CD:** Docker, Jenkins

---

## PROFESSIONAL EXPERIENCE

### **Senior Software Engineer** | TechSolutions Corp
*Bangalore, India* | *August 2021 – Present*
* Designed and built 12 high-performance microservices using **Spring Boot** and **Spring Cloud**, handling over 5,000 requests/sec.
* Leveraged **Hibernate** and **JPA** for relational mapping, optimizing database query times by 30%.
* Set up **Eureka** discovery service and **Zuul** API Gateway for microservice routing and authentication.
* Configured CI/CD pipelines using **Jenkins** and **Docker**, reducing deployment cycles by 40%.

### **Software Engineer** | GlobalTech Systems
*Chennai, India* | *Jan 2020 – July 2021*
* Developed backend RESTful services using **Java 8**, **Spring MVC**, and **Tomcat**.
* Maintained unit test coverage (>90%) using **JUnit** and Mockito.
* Documented API endpoints with Swagger, simplifying front-end integration.

---

## EDUCATION
* **Master of Technology (M.Tech) in Software Engineering**
  *BITS Pilani* | *Graduated: 2019*
* **Bachelor of Engineering (B.E.) in Computer Science**
  *VTU Belgaum* | *Graduated: 2017*
```

### 🔮 Expected Ingestion Outcome
* **Technology Category:** `Java`
* **Skills Extracted:** `["java", "spring boot", "microservices", "hibernate", "jpa", "maven"]`
* **Total Experience:** `6.5`
* **AI Recommendation:** `SHORTLIST`

---

## Scenario 2: Pega Certified System Architect (Priya Nair)

### ✉️ Email Details
* **Subject:** `Application: Pega Certified CSSA - Priya Nair`
* **Body:**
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

### 📄 Resume Attachment (`priya_nair_resume.md`)
```markdown
# PRIYA NAIR
**Lead Pega System Architect (CSSA)**

* Email: priya.nair@example.com
* Phone: +91 8765432109
* Location: Hyderabad, India
* Certifications: Certified Senior System Architect (CSSA), Certified System Architect (CSA)

---

## PROFESSIONAL SUMMARY
Results-oriented Certified Senior System Architect (CSSA) with 8 years of specialized experience designing and implementing business process automation using the Pega Platform. Skilled in PRPC rules configurations, data modeling, case management, decisioning, and integrations.

---

## TECHNICAL SKILLS
* **Pega Suite:** Pega Platform v8.x, Pega PRPC, Pega BPM, Pega Decisioning, Pega Customer Service
* **Pega Frameworks:** Case Management Framework, Customer Process Manager (CPM)
* **Pega Rules:** Data Transforms, Activities, Declarative Rules, User Interfaces (Harness, Sections)
* **Certifications:** Pega System Architect (CSA), Pega Senior System Architect (CSSA)
* **Databases & Integrations:** Oracle SQL, Connect-REST, Connect-SOAP

---

## PROFESSIONAL EXPERIENCE

### **Lead Pega Consultant** | Global BPM Services
*Hyderabad, India* | *Nov 2021 – Present*
* Designed enterprise class structures and case designs in **Pega Platform v8.6** for high-volume banking applications.
* Led a team of 4 CSSAs and CSAs to build robust Connect-REST integrations to legacy core systems.
* Implemented complex business logic using **Pega Decisioning** and customer flows.
* Conducted guardrails compliance checks, ensuring application score remained above **90**.

### **Senior Pega Developer** | TechBPM Solutions
*Hyderabad, India* | *June 2018 – Oct 2021*
* Configured case management rules, data flows, and routing logic on **Pega PRPC**.
* Created declarative rules, data transforms, and custom harness layouts.
* Resolved production issues and performance bottlenecks using Tracer and PAL.

---

## CERTIFICATIONS
* **Pega Certified Senior System Architect (CSSA)** — Pegasystems (2021)
* **Pega Certified System Architect (CSA)** — Pegasystems (2018)

---

## EDUCATION
* **Bachelor of Technology (B.Tech) in Information Technology**
  *JNTU Hyderabad* | *Graduated: 2018*
```

### 🔮 Expected Ingestion Outcome
* **Technology Category:** `Pega`
* **Skills Extracted:** `["pega", "pegasystems", "pega platform", "case management framework", "cssa", "csa"]`
* **Certifications Extracted:** `["Pega Certified", "CSSA", "CSA", "Pega System Architect", "Pega Senior System Architect"]`
* **Total Experience:** `8`

---

## Scenario 3: React Frontend Engineer (Rohan Joshi)

### ✉️ Email Details
* **Subject:** `Application: React Frontend Developer - Rohan Joshi`
* **Body:**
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

### 📄 Resume Attachment (`rohan_joshi_resume.md`)
```markdown
# ROHAN JOSHI
**React Frontend Developer**

* Email: rohan.joshi@example.com
* Phone: +91 7654321098
* Location: Pune, India
* GitHub: github.com/rohanjoshi-react

---

## PROFESSIONAL SUMMARY
Passionate Frontend Developer with 4 years of professional experience building responsive, user-friendly, and modern web applications. Specialized in React ecosystem including Redux, React Hooks, Next.js, and CSS styling frameworks like Tailwind.

---

## TECHNICAL SKILLS
* **Frontend:** React, React.js, React Hooks, JSX, TypeScript, JavaScript (ES6+), Redux Toolkit, TSX
* **Frameworks:** Next.js, Gatsby
* **Styling & UI:** Tailwind CSS, PostCSS, HTML5, CSS3, Responsive Design
* **Version Control & Tools:** Git, GitHub, npm, Webpack, Vite

---

## PROFESSIONAL EXPERIENCE

### **Senior Web Developer** | Innovate Web Labs
*Pune, India* | *August 2022 – Present*
* Re-architected core web portals into modular **React.js** components using **TypeScript** and **Tailwind CSS**, increasing page speeds by 35%.
* Implemented state management logic using **Redux Toolkit** to handle complex user transaction streams.
* Guided transition to **Next.js** SSR architecture, significantly improving SEO scores.
* Integrated third-party APIs and auth systems with clean typescript types.

### **Frontend Developer** | WebCraft Technologies
*Mumbai, India* | *June 2020 – July 2022*
* Created responsive custom landing pages using **React** and CSS.
* Maintained code cleanliness and styled components to match Figma designs.
* Monitored and fixed UI rendering bugs on various mobile browsers.

---

## EDUCATION
* **Bachelor of Computer Applications (BCA)**
  *Savitribai Phule Pune University* | *Graduated: 2020*
```

### 🔮 Expected Ingestion Outcome
* **Technology Category:** `React`
* **Skills Extracted:** `["react", "react.js", "redux", "next.js", "typescript", "javascript", "tailwind"]`
* **Total Experience:** `4`

---

## Scenario 4: AI & ML Engineer (Vikram Sen)

### ✉️ Email Details
* **Subject:** `Application: Machine Learning Specialist - Vikram Sen`
* **Body:**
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

### 📄 Resume Attachment (`vikram_sen_resume.md`)
```markdown
# VIKRAM SEN
**AI & Machine Learning Engineer**

* Email: vikram.sen@example.com
* Phone: +91 6543210987
* Location: Mumbai, India
* GitHub: github.com/vikramsen-ml

---

## PROFESSIONAL SUMMARY
Dedicated AI and Machine Learning Specialist with 5.5 years of industry experience developing and deploying statistical models. Extensive expertise in Deep Learning, Natural Language Processing (NLP), and PyTorch. Google Cloud Certified ML Engineer.

---

## TECHNICAL SKILLS
* **AI/ML Core:** Machine Learning, ML, Deep Learning, NLP, Generative AI
* **Frameworks & Libraries:** PyTorch, TensorFlow, Scikit-learn, Pandas, NumPy
* **Cloud & Tools:** Google Cloud Platform (GCP), Git, Docker
* **Languages:** Python, SQL

---

## PROFESSIONAL EXPERIENCE

### **Machine Learning Engineer** | AI Research Labs
*Mumbai, India* | *March 2022 – Present*
* Trained and optimized transformer-based **NLP** and **Deep Learning** models using **PyTorch**, improving classification accuracy by 15%.
* Developed predictive tabular classification models using **Scikit-learn** and Pandas.
* Configured automated pipeline workflows on **Google Cloud Platform (GCP)** to host models.
* Managed package structures, Docker containers, and CI/CD pipelines.

### **ML Analyst** | Smart Analytics Solutions
*Bangalore, India* | *August 2020 – Feb 2022*
* Cleaned and pre-processed unstructured raw text data using **Python** NLTK.
* Built classification and clustering engines for customer segmentation reports.

---

## CERTIFICATIONS
* **Google Cloud Certified** — Professional Machine Learning Engineer (2023)

---

## EDUCATION
* **Master of Science (M.Sc.) in Computer Science**
  *University of Pune* | *Graduated: 2020*
* **Bachelor of Science (B.Sc.) in Statistics**
  *University of Pune* | *Graduated: 2018*
```

### 🔮 Expected Ingestion Outcome
* **Technology Category:** `AI & ML`
* **Skills Extracted:** `["machine learning", "deep learning", "pytorch", "nlp", "python"]`
* **Certifications Extracted:** `["Google Cloud Certified"]`
* **Total Experience:** `5.5`
