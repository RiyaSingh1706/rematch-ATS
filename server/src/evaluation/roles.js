const LAKH = 100_000;

// A few words for the grader, who can not know every tool. They are not used for any ranking.
const EXPLAINED = {
  "Node.js services in production": "Server code written in JavaScript",
  "PostgreSQL, including slow queries": "A database with tables. Also called Postgres",
  "Redis for caching": "Keeps often used data in memory, so pages load fast",
  "Docker": "Packs an app in a container, so it runs the same everywhere",
  "Kafka or another event queue": "Passes messages between services, so slow work can wait",
  "AWS": "Amazon's cloud: servers, files (S3) and databases",
  "React in production": "Building screens from components",
  "TypeScript in daily work": "JavaScript with types",
  "Modern CSS": "Layout and styles, for phones and large screens",
  "Automated tests with Jest": "Code that checks other code",
  "Accessibility": "Works with a keyboard and a screen reader",
  "Web performance": "Pages that load fast",
  "Python data pipelines": "Scripts that clean, join and move data",
  "Strong SQL": "Questions to a database, such as joins",
  "Scheduling jobs with Airflow": "Runs jobs in the right order, every night for example",
  "Spark": "Handles data that is too big for one computer",
  "dbt": "Keeps the data models of a warehouse in order, with tests",
  "Streaming with Kafka": "Data that arrives live, not once a night",
  "Kubernetes in production": "Runs and restarts many containers. EKS is Amazon's version",
  "Terraform": "Describes servers and networks as code",
  "CI/CD pipelines": "Tests and releases every change automatically",
  "Monitoring with Prometheus": "Measures services and sends alerts",
  "Leading incident response": "In charge when something is down",
  "User research": "Talking with users before building",
  "A/B testing": "Showing two versions and keeping the better one",
  "Product analytics": "Learning from numbers about what users do",
  "Roadmapping": "Deciding what gets built, and when",
  "SQL": "Getting numbers from a database",
  "Pricing": "Deciding what customers pay",
};

const must = (label, canonical, weight = 2) => ({ label, canonical, kind: "must", weight });
const nice = (label, canonical, weight = 1) => ({ label, canonical, kind: "nice", weight });

function defineRole({ key, pay, requirements, ...role }) {
  return {
    _id: key,
    key,
    ...role,
    compMin: pay[0] * LAKH,
    compMax: pay[1] * LAKH,
    currency: "INR",
    requirements: requirements.map((requirement, i) => ({ id: `${key}-${i + 1}`, ...requirement, explained: EXPLAINED[requirement.label] })),
  };
}

/**
 * The 5 roles of the evaluation. They were written before anyone was graded or ranked for them.
 * Do not change them afterwards: the grades belong to exactly these words.
 */
export const EVALUATION_ROLES = [
  defineRole({
    key: "backend",
    title: "Senior Backend Engineer",
    location: "Bengaluru",
    workMode: "hybrid",
    minYears: 4,
    maxYears: 9,
    pay: [28, 40],
    requirements: [
      must("Node.js services in production", "node.js", 3),
      must("PostgreSQL, including slow queries", "postgresql"),
      must("Redis for caching", "redis"),
      must("Docker", "docker"),
      nice("Kafka or another event queue", "kafka"),
      nice("AWS", "aws"),
    ],
  }),
  defineRole({
    key: "frontend",
    title: "Frontend Engineer",
    location: "India",
    workMode: "remote",
    minYears: 2,
    maxYears: 7,
    pay: [18, 30],
    requirements: [
      must("React in production", "react", 3),
      must("TypeScript in daily work", "typescript"),
      must("Modern CSS", "css"),
      nice("Automated tests with Jest", "jest"),
      nice("Accessibility", "accessibility"),
      nice("Web performance", "web performance"),
    ],
  }),
  defineRole({
    key: "data",
    title: "Data Engineer",
    location: "Pune",
    workMode: "onsite",
    minYears: 3,
    maxYears: 8,
    pay: [20, 34],
    requirements: [
      must("Python data pipelines", "python", 3),
      must("Strong SQL", "sql", 3),
      must("Scheduling jobs with Airflow", "airflow"),
      nice("Spark", "spark"),
      nice("dbt", "dbt"),
      nice("Streaming with Kafka", "kafka"),
    ],
  }),
  defineRole({
    key: "devops",
    title: "Platform Engineer",
    location: "Hyderabad",
    workMode: "hybrid",
    minYears: 3,
    maxYears: 10,
    pay: [24, 40],
    requirements: [
      must("Kubernetes in production", "kubernetes", 3),
      must("Terraform", "terraform"),
      must("AWS", "aws"),
      must("CI/CD pipelines", "ci/cd"),
      nice("Monitoring with Prometheus", "prometheus"),
      nice("Leading incident response", "incident response"),
    ],
  }),
  defineRole({
    key: "product",
    title: "Product Manager, Growth",
    location: "Mumbai",
    workMode: "hybrid",
    minYears: 4,
    maxYears: 10,
    pay: [26, 42],
    requirements: [
      must("User research", "user research", 3),
      must("A/B testing", "a/b testing"),
      must("Product analytics", "analytics"),
      must("Roadmapping", "roadmapping"),
      nice("SQL", "sql"),
      nice("Pricing", "pricing"),
    ],
  }),
];

export const findEvaluationRole = (key) => EVALUATION_ROLES.find((role) => role.key === key);
