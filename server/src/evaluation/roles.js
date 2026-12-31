import { DEFAULT_WEIGHTS } from "../matching/finalFit.js";

const LAKH = 100_000;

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
    requirements: requirements.map((requirement, i) => ({ id: `${key}-${i + 1}`, ...requirement })),
    weights: DEFAULT_WEIGHTS,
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
