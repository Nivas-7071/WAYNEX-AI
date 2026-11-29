/**
 * WAYNEX AI - Built-in Fallback Sample Data
 * Used automatically when no Gemini API key is configured or if an API call fails.
 * Matches the official hackathon PDF examples.
 */

const FallbackData = {
  // Demo Student Profile (matches official PDF example 1 & 3)
  demoProfile: {
    name: "Aarav Sharma",
    degree: "B.Tech",
    branch: "CSE",
    year: "2nd Year",
    skills: ["Python", "Basic Maths"],
    interests: ["AI", "Problem Solving"],
    goal: "Not sure",
    weeklyHours: 10,
    targetWeeks: 12
  },

  // Career Exploration Fallback
  getCareers(profile) {
    const skillsText = (profile.skills || []).join(", ").toLowerCase();
    const isWeb = skillsText.includes("html") || skillsText.includes("javascript") || (profile.goal || "").toLowerCase().includes("full stack");

    if (isWeb) {
      return {
        recommended: [
          {
            title: "Full Stack Developer",
            matchPercent: 93,
            whyItFits: "Your foundation in HTML, CSS, and JavaScript maps directly to modern web engineering.",
            requiredSkills: ["React", "Backend", "APIs", "Databases", "Git"]
          },
          {
            title: "Frontend Engineer",
            matchPercent: 88,
            whyItFits: "You already understand core web markup and scripting, ideal for interactive UI systems.",
            requiredSkills: ["React", "TypeScript", "State Management", "Responsive CSS", "Testing"]
          },
          {
            title: "Backend Developer",
            matchPercent: 79,
            whyItFits: "Great next step if you enjoy logic, APIs, and database architecture.",
            requiredSkills: ["Node.js", "REST APIs", "SQL/NoSQL", "Authentication", "Git"]
          }
        ],
        suggestedNextStep: "Focus on React for frontend architecture, then learn Node.js APIs and Databases.",
        suggestedAction: "Build a beginner Full Stack Task Manager with REST APIs and Git version control.",
        otherRoles: [
          { title: "AI/ML Engineer", tag: "AI & Data" },
          { title: "Cloud Engineer", tag: "Infrastructure" },
          { title: "DevOps Engineer", tag: "Automation" },
          { title: "UI/UX Engineer", tag: "Design + Code" },
          { title: "Cybersecurity Analyst", tag: "Security" }
        ]
      };
    }

    // Default matches PDF Example 1: B.Tech CSE 2nd year, AI + problem solving, Python + basic maths
    return {
      recommended: [
        {
          title: "AI/ML Engineer",
          matchPercent: 94,
          whyItFits: "Your Python and basic maths skills combined with AI & problem-solving interests are an ideal match.",
          requiredSkills: ["Python", "Statistics", "Linear Algebra", "ML Fundamentals"]
        },
        {
          title: "Data Scientist",
          matchPercent: 89,
          whyItFits: "Strong alignment with problem solving, mathematical reasoning, and Python data workflows.",
          requiredSkills: ["Python", "Statistics", "Data Analysis", "Machine Learning"]
        },
        {
          title: "Full Stack Developer",
          matchPercent: 78,
          whyItFits: "A versatile software engineering path where you can build and deploy AI-powered web apps.",
          requiredSkills: ["HTML/CSS", "JavaScript", "React", "Backend", "APIs", "Databases", "Git"]
        }
      ],
      suggestedNextStep: "Strengthen Python, Statistics, Linear Algebra, and ML Fundamentals.",
      suggestedAction: "Start a beginner AI project such as a Student Score or Iris Classifier using Python.",
      otherRoles: [
        { title: "Cloud Engineer", tag: "Infrastructure" },
        { title: "Cybersecurity Analyst", tag: "Security" },
        { title: "DevOps Engineer", tag: "Automation" },
        { title: "Mobile App Developer", tag: "Mobile" },
        { title: "UI/UX Engineer", tag: "Design + Code" }
      ]
    };
  },

  // 5-Question Skill Assessment Fallback
  getQuiz(careerTitle) {
    const title = (careerTitle || "").toLowerCase();
    if (title.includes("full stack") || title.includes("frontend") || title.includes("web")) {
      return [
        {
          question: "Which HTTP method is typically used to update an existing resource partially or completely via a REST API?",
          options: ["GET", "PUT / PATCH", "DELETE", "HEAD"],
          correctIndex: 1,
          topic: "APIs"
        },
        {
          question: "In React, what hook is used to manage local component state?",
          options: ["useEffect", "useState", "useRef", "useMemo"],
          correctIndex: 1,
          topic: "React"
        },
        {
          question: "What does Git command `git checkout -b feature-login` do?",
          options: ["Deletes a branch", "Creates and switches to a new branch", "Merges into main", "Pushes code to GitHub"],
          correctIndex: 1,
          topic: "Git"
        },
        {
          question: "Which database type stores data in tables with fixed schemas and relationships?",
          options: ["Relational (SQL)", "Key-Value Store", "Document DB", "Graph DB"],
          correctIndex: 0,
          topic: "Databases"
        },
        {
          question: "What is the purpose of CORS in web backend development?",
          options: ["Compressing CSS files", "Controlling cross-origin browser requests", "Encrypting passwords", "Caching images"],
          correctIndex: 1,
          topic: "Backend"
        }
      ];
    }

    // Default AI/ML & Data quiz
    return [
      {
        question: "Which Python library is most commonly used for numerical arrays and linear algebra operations?",
        options: ["Flask", "NumPy", "BeautifulSoup", "Pytest"],
        correctIndex: 1,
        topic: "Python"
      },
      {
        question: "In Machine Learning, what is 'overfitting'?",
        options: [
          "The model performs well on training data but poorly on unseen test data",
          "The model is too simple to capture patterns",
          "The dataset has too many rows",
          "Training finishes too quickly"
        ],
        correctIndex: 0,
        topic: "ML Fundamentals"
      },
      {
        question: "Which metric measures the spread of data values around the mean?",
        options: ["Mode", "Median", "Standard Deviation", "Range only"],
        correctIndex: 2,
        topic: "Statistics"
      },
      {
        question: "What does a dot product of two vectors measure in Linear Algebra?",
        options: [
          "The similarity/projection between two vectors",
          "The number of rows in a CSV",
          "The sorting order of a list",
          "The memory size of a variable"
        ],
        correctIndex: 0,
        topic: "Linear Algebra"
      },
      {
        question: "Which step should come BEFORE training a Machine Learning model on raw data?",
        options: [
          "Deploying to production",
          "Data cleaning and train-test splitting",
          "Writing a mobile app",
          "Deleting all numeric columns"
        ],
        correctIndex: 1,
        topic: "Data Analysis"
      }
    ];
  },

  // Combined Skill Gap Analysis + Project Recommendations (matches PDF Example 2 & AI/ML)
  getGapsAndProjects(profile, careerTitle) {
    const title = (careerTitle || "").toLowerCase();
    if (title.includes("full stack")) {
      return {
        existingSkills: profile.skills && profile.skills.length ? profile.skills : ["HTML", "CSS", "JavaScript"],
        skillsToDevelop: [
          { skill: "React", priority: "High" },
          { skill: "Backend (Node.js / Express)", priority: "High" },
          { skill: "APIs (REST & JSON)", priority: "High" },
          { skill: "Databases (PostgreSQL / MongoDB)", priority: "Medium" },
          { skill: "Git & GitHub Workflows", priority: "Medium" }
        ],
        biggestGap: "Connecting a modern React frontend to a persistent Backend API and Database.",
        nextStep: "Build a small full-stack CRUD app using React, an Express REST API, and Git.",
        skillChart: [
          { skill: "HTML/CSS/JS", current: 65, required: 85 },
          { skill: "React", current: 20, required: 80 },
          { skill: "Backend & APIs", current: 15, required: 80 },
          { skill: "Databases", current: 15, required: 75 },
          { skill: "Git", current: 30, required: 75 }
        ],
        projects: [
          {
            title: "Developer Portfolio & Blog",
            description: "Responsive personal site with dynamic project filtering and contact form.",
            difficulty: "Beginner",
            skills: ["HTML/CSS", "JavaScript", "Git"],
            hours: 10
          },
          {
            title: "TaskFlow Full-Stack Kanban",
            description: "Drag-and-drop task board backed by a REST API and database persistence.",
            difficulty: "Intermediate",
            skills: ["React", "APIs", "Backend", "Databases"],
            hours: 18
          },
          {
            title: "Campus Event Finder",
            description: "Searchable event directory with user RSVP and authentication.",
            difficulty: "Intermediate",
            skills: ["React", "Node.js", "Databases"],
            hours: 20
          },
          {
            title: "API Rate-Limited URL Shortener",
            description: "Backend service generating short links with click analytics.",
            difficulty: "Beginner",
            skills: ["Backend", "APIs", "Databases"],
            hours: 12
          }
        ]
      };
    }

    // Default AI/ML Engineer & Data Science
    return {
      existingSkills: profile.skills && profile.skills.length ? profile.skills : ["Python", "Basic Maths"],
      skillsToDevelop: [
        { skill: "Statistics & Probability", priority: "High" },
        { skill: "Linear Algebra", priority: "High" },
        { skill: "ML Fundamentals (Scikit-Learn)", priority: "High" },
        { skill: "Data Analysis (NumPy & Pandas)", priority: "Medium" },
        { skill: "Model Evaluation & Deployment", priority: "Low" }
      ],
      biggestGap: "Translating Python & basic maths into end-to-end Data Analysis and ML model pipelines.",
      nextStep: "Practice NumPy/Pandas on a real dataset and build a beginner AI prediction project.",
      skillChart: [
        { skill: "Python", current: 60, required: 85 },
        { skill: "Maths & Statistics", current: 45, required: 80 },
        { skill: "Data Analysis", current: 20, required: 75 },
        { skill: "ML Fundamentals", current: 15, required: 80 },
        { skill: "Practical AI Apps", current: 10, required: 70 }
      ],
      projects: [
        {
          title: "Student Performance Predictor",
          description: "Predict exam scores from study habits using linear regression and Scikit-Learn.",
          difficulty: "Beginner",
          skills: ["Python", "Pandas", "ML Fundamentals"],
          hours: 8
        },
        {
          title: "Exploratory Data Analysis on Tech Salaries",
          description: "Clean and visualize real-world salary trends using Pandas and Matplotlib.",
          difficulty: "Beginner",
          skills: ["Python", "Statistics", "Data Analysis"],
          hours: 10
        },
        {
          title: "Movie Recommendation Engine",
          description: "Content-based recommender using cosine similarity and linear algebra.",
          difficulty: "Intermediate",
          skills: ["Python", "Linear Algebra", "Scikit-Learn"],
          hours: 14
        },
        {
          title: "Spam Email Classifier",
          description: "Text classification pipeline with TF-IDF and Naive Bayes / Logistic Regression.",
          difficulty: "Intermediate",
          skills: ["Python", "NLP Basics", "ML Fundamentals"],
          hours: 15
        },
        {
          title: "Customer Churn Prediction Dashboard",
          description: "End-to-end classification model with feature importance and evaluation metrics.",
          difficulty: "Intermediate",
          skills: ["Statistics", "ML Fundamentals", "Evaluation"],
          hours: 18
        }
      ]
    };
  },

  // Personalised Roadmap Fallback (matches official PDF Example 3)
  getRoadmap(profile, careerTitle) {
    const weeks = Number(profile.targetWeeks) || 12;
    const hours = Number(profile.weeklyHours) || 10;

    return {
      summaryTable: [
        {
          timeline: "Weeks 1–3",
          focus: "Python and Mathematics",
          activity: "Master Python data structures, NumPy, Linear Algebra vectors/matrices, and core Statistics."
        },
        {
          timeline: "Weeks 4–6",
          focus: "Data Analysis",
          activity: "Clean, transform, and visualize real datasets using Pandas and Matplotlib."
        },
        {
          timeline: "Weeks 7–9",
          focus: "Machine Learning",
          activity: "Build regression and classification models with Scikit-Learn and practice model evaluation."
        },
        {
          timeline: "Weeks 10–12",
          focus: "Practical Application",
          activity: "Complete a capstone project for " + (careerTitle || "AI/ML Engineer") + ", document on GitHub, and prep interviews."
        }
      ],
      weeks: [
        {
          week: 1,
          phase: "Python and Mathematics",
          title: `Week 1: Python Foundations (${hours}h)`,
          milestone: "Write clean Python scripts with functions, lists, and dictionaries",
          resources: ["Python lists, dicts, comprehensions", "File I/O and virtual environments"],
          tasks: [
            { id: "w1-t1", text: "Review Python functions, loops, and dictionaries", done: false },
            { id: "w1-t2", text: "Solve 10 beginner Python problem-solving exercises", done: false },
            { id: "w1-t3", text: "Set up Git and push your first practice repo", done: false }
          ]
        },
        {
          week: 2,
          phase: "Python and Mathematics",
          title: `Week 2: NumPy & Linear Algebra (${hours}h)`,
          milestone: "Understand vectors, matrices, and array broadcasting",
          resources: ["NumPy arrays and vectorization", "Vectors, matrices, and dot products"],
          tasks: [
            { id: "w2-t1", text: "Practice NumPy array indexing and matrix multiplication", done: false },
            { id: "w2-t2", text: "Revise dot product and matrix transpose concepts", done: false }
          ]
        },
        {
          week: 3,
          phase: "Python and Mathematics",
          title: `Week 3: Probability & Statistics (${hours}h)`,
          milestone: "Apply mean, variance, and distributions to sample data",
          resources: ["Descriptive statistics & standard deviation", "Conditional probability basics"],
          tasks: [
            { id: "w3-t1", text: "Compute mean, median, variance, and correlation in Python", done: false },
            { id: "w3-t2", text: "Complete a short statistics mini-quiz", done: false }
          ]
        },
        {
          week: 4,
          phase: "Data Analysis",
          title: `Week 4: Pandas DataFrames (${hours}h)`,
          milestone: "Load, filter, and group CSV datasets confidently",
          resources: ["Pandas DataFrame filtering and groupby", "Handling missing values"],
          tasks: [
            { id: "w4-t1", text: "Load a CSV dataset and inspect missing/null values", done: false },
            { id: "w4-t2", text: "Practice groupby aggregations on student or sales data", done: false }
          ]
        },
        {
          week: 5,
          phase: "Data Analysis",
          title: `Week 5: Data Visualization (${hours}h)`,
          milestone: "Create clear charts to uncover dataset insights",
          resources: ["Matplotlib line, bar, and scatter plots", "Histograms and correlation heatmaps"],
          tasks: [
            { id: "w5-t1", text: "Plot distributions and scatter charts for 1 dataset", done: false },
            { id: "w5-t2", text: "Write 3 data-backed observations from your charts", done: false }
          ]
        },
        {
          week: 6,
          phase: "Data Analysis",
          title: `Week 6: Exploratory Data Analysis Project (${hours}h)`,
          milestone: "Publish an end-to-end EDA notebook on GitHub",
          resources: ["EDA checklist & storytelling with data", "GitHub README documentation"],
          tasks: [
            { id: "w6-t1", text: "Complete the Tech Salaries or Student EDA mini-project", done: false },
            { id: "w6-t2", text: "Push notebook and summary README to GitHub", done: false }
          ]
        },
        {
          week: 7,
          phase: "Machine Learning",
          title: `Week 7: Supervised Learning — Regression (${hours}h)`,
          milestone: "Train and evaluate your first Linear Regression model",
          resources: ["Train-test split concept", "Linear Regression & RMSE/MAE metrics"],
          tasks: [
            { id: "w7-t1", text: "Implement train-test split using Scikit-Learn", done: false },
            { id: "w7-t2", text: "Train a Linear Regression model and measure error", done: false }
          ]
        },
        {
          week: 8,
          phase: "Machine Learning",
          title: `Week 8: Classification & Overfitting (${hours}h)`,
          milestone: "Build a classifier and evaluate precision/recall",
          resources: ["Logistic Regression & Decision Trees", "Confusion matrix & overfitting"],
          tasks: [
            { id: "w8-t1", text: "Train Logistic Regression and Decision Tree classifiers", done: false },
            { id: "w8-t2", text: "Compare accuracy, precision, and recall", done: false }
          ]
        },
        {
          week: 9,
          phase: "Machine Learning",
          title: `Week 9: Feature Engineering & Tuning (${hours}h)`,
          milestone: "Improve model accuracy with scaling and cross-validation",
          resources: ["Feature scaling & one-hot encoding", "K-Fold cross-validation"],
          tasks: [
            { id: "w9-t1", text: "Apply StandardScaler and OneHotEncoder in a pipeline", done: false },
            { id: "w9-t2", text: "Run 5-fold cross-validation to tune parameters", done: false }
          ]
        },
        {
          week: 10,
          phase: "Practical Application",
          title: `Week 10: Capstone Build — Part 1 (${hours}h)`,
          milestone: "Scope and build data pipeline for capstone project",
          resources: ["Project scoping & dataset selection", "Clean modular Python code"],
          tasks: [
            { id: "w10-t1", text: "Select one recommended project and prepare the dataset", done: false },
            { id: "w10-t2", text: "Build baseline model and log initial metrics", done: false }
          ]
        },
        {
          week: 11,
          phase: "Practical Application",
          title: `Week 11: Capstone Build — Part 2 (${hours}h)`,
          milestone: "Finalize model, test edge cases, and write docs",
          resources: ["Model error analysis", "Writing clear technical READMEs"],
          tasks: [
            { id: "w11-t1", text: "Improve model performance and test edge cases", done: false },
            { id: "w11-t2", text: "Publish capstone project with clear README on GitHub", done: false }
          ]
        },
        {
          week: weeks,
          phase: "Practical Application",
          title: `Week ${weeks}: Portfolio & Interview Prep (${hours}h)`,
          milestone: "Resume updated and ready for internship/junior interviews",
          resources: ["Technical resume bullet points", "Mock interview practice"],
          tasks: [
            { id: "w12-t1", text: "Add your projects to your resume with measurable outcomes", done: false },
            { id: "w12-t2", text: "Practice all 8 Interview Prep questions on WAYNEX AI", done: false }
          ]
        }
      ].slice(0, Math.max(4, Math.min(weeks, 12)))
    };
  },

  // Interview Prep Fallback
  getInterviewPrep(careerTitle) {
    const role = careerTitle || "AI/ML Engineer";
    return {
      questions: [
        {
          q: `Why do you want to pursue a career as an ${role}?`,
          tip: "Connect your academic background, problem-solving interest, and a specific project you built."
        },
        {
          q: "What is the difference between supervised and unsupervised learning?",
          tip: "Mention labeled vs unlabeled data, and give one example of each (e.g., Regression vs K-Means)."
        },
        {
          q: "How do you detect and prevent overfitting in a model?",
          tip: "Discuss train/test split, cross-validation, regularization, and simplifying features."
        },
        {
          q: "Explain the bias-variance tradeoff in simple terms.",
          tip: "High bias = underfitting (too simple); high variance = overfitting (memorizing noise)."
        },
        {
          q: "How do you handle missing values in a dataset?",
          tip: "Explain dropping vs imputing (mean/median/mode) depending on data distribution and size."
        },
        {
          q: "Why is feature scaling important for certain algorithms?",
          tip: "Distance-based and gradient-descent algorithms (KNN, SVM, Linear Regression) are sensitive to feature scales."
        },
        {
          q: "Walk me through a technical project you built and a challenge you solved.",
          tip: "Use the STAR method: Situation, Task, Action (your code/model), and Result (metrics)."
        },
        {
          q: "Accuracy is 95% on an imbalanced dataset. Is the model good?",
          tip: "Explain why accuracy can mislead on imbalanced classes and suggest Precision, Recall, and F1-Score."
        }
      ],
      tips: [
        "Lead with 2–3 hands-on projects on your resume rather than listing only coursework.",
        "Quantify your work: mention dataset size, accuracy/F1 improvement, or latency reduction.",
        "Keep every GitHub repository clean with a README, setup steps, and sample output.",
        "Tailor your skills section to match the exact keywords in the internship or job description.",
        "Practice explaining complex technical concepts in 60 seconds without heavy jargon."
      ]
    };
  },

  // AI Progress Insight Fallback
  getProgressInsight(stats, careerTitle) {
    if (stats.percent === 0) {
      return `You are ready to launch your ${careerTitle} journey! Start by checking off your Week 1 tasks and picking one beginner project to build momentum.`;
    }
    if (stats.percent < 40) {
      return `Great start (${stats.percent}% complete)! You have completed ${stats.doneTasks} of ${stats.totalTasks} tasks. Stay consistent with your weekly hours and focus on finishing your current phase milestone.`;
    }
    if (stats.percent < 80) {
      return `Strong momentum at ${stats.percent}%! You are well past the foundation stage. Now is the best time to start a portfolio project and review the Interview Prep page.`;
    }
    return `Outstanding progress (${stats.percent}%)! You have nearly completed your ${careerTitle} roadmap. Polish your GitHub READMEs and run through the 8 Interview Prep questions.`;
  }
};
