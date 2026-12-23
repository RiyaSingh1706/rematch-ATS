// Everything here is made up. Ranges such as {20-60} become a random number.
 
export const FIRST_NAMES = [
  "Aarav", "Aditi", "Akash", "Ananya", "Arjun", "Bhavna", "Chetan", "Deepa", "Dev", "Divya",
  "Esha", "Farhan", "Gauri", "Harish", "Imran", "Isha", "Jaya", "Kabir", "Kavya", "Kiran",
  "Lakshmi", "Manish", "Meera", "Mohit", "Naina", "Neeraj", "Nikhil", "Pooja", "Pranav", "Rahul",
  "Ritu", "Rohan", "Sana", "Sandeep", "Shreya", "Tanvi", "Uday", "Varun", "Yash", "Zoya",
  "Daniel", "Elena", "Grace", "Hassan", "Julia", "Lucas", "Maria", "Noah", "Olivia", "Samuel",
];
 
export const LAST_NAMES = [
  "Agarwal", "Bansal", "Bhat", "Chandra", "Chopra", "Das", "Desai", "Dutta", "Fernandes", "Ghosh",
  "Gupta", "Iyer", "Jain", "Joshi", "Kapoor", "Khan", "Kulkarni", "Kumar", "Malhotra", "Mehta",
  "Menon", "Mishra", "Nair", "Patel", "Pillai", "Rao", "Reddy", "Saxena", "Shah", "Sharma",
  "Sinha", "Thomas", "Varma", "Verma", "Yadav", "Carter", "Garcia", "Kim", "Novak", "Okafor",
];
 
export const CITIES = [
  "Bengaluru", "Hyderabad", "Pune", "Mumbai", "Chennai", "Gurugram", "Noida", "Kolkata",
  "Ahmedabad", "Jaipur", "Kochi", "Indore",
];
 
export const COMPANIES = [
  "Kestrel Pay", "Bluefern Health", "Tidemark Logistics", "Oakline Retail", "Nimbus Ledger",
  "Marigold Travel", "Quillstack", "Harborlight Media", "Saffron Grid", "Copperleaf Foods",
  "Lumen Harvest", "Papertrail HR", "Vantage Loop", "Redwood Tutor", "Silverbrook Insurance",
  "Monsoon Mobility", "Pinecone Homes", "Atlas Orchard", "Fieldnote Labs", "Brightwharf",
];
 
export const COLLEGES = [
  "Westbridge Institute of Technology", "Lakeview University", "Deccan Valley College",
  "Northfield Engineering College", "Riverside University", "Hillcrest Institute of Design and Technology",
];
 
export const FAMILIES = {
  backend: {
    titles: ["Junior Backend Developer", "Backend Developer", "Senior Backend Engineer", "Lead Backend Engineer"],
    degree: "B.Tech in Computer Science",
    focus: ["payment and order systems", "internal platforms and APIs", "high-traffic consumer services", "booking and inventory systems"],
    skills: [
      ["Node.js", "node.js", ["Built {4-14} Node.js services that handle {2-9} million requests a day", "Moved a legacy PHP backend to Node.js and cut hosting cost by {15-40}%"]],
      ["Express", "express", ["Designed an Express API used by {3-9} internal teams", "Added request validation and shared error handling to {12-40} Express routes"]],
      ["Java", "java", ["Maintained a Java billing service that processes {20-90} thousand invoices a month", "Rewrote a Java batch job so it finished in {10-35} minutes instead of three hours"]],
      ["Spring Boot", "spring boot", ["Split a monolith into {3-8} Spring Boot services without downtime", "Built the refunds module in Spring Boot with full audit history"]],
      ["Python", "python", ["Wrote Python workers that import {1-6} million records every night", "Automated partner reconciliation in Python, saving {8-20} hours a week"]],
      ["PostgreSQL", "postgresql", ["Tuned PostgreSQL queries and cut the slowest report from {30-90} seconds to under 2", "Designed the PostgreSQL schema for orders, returns and stock"]],
      ["MongoDB", "mongodb", ["Modelled the product catalogue in MongoDB for {2-8} million items", "Added compound indexes in MongoDB that reduced read load by {30-60}%"]],
      ["Redis", "redis", ["Added Redis caching that brought p95 latency down to {80-200} ms", "Used Redis locks to stop duplicate payouts"]],
      ["Kafka", "kafka", ["Introduced Kafka to publish order events to {4-11} consumers", "Built a Kafka retry flow that recovered {90-99}% of failed messages"]],
      ["Docker", "docker", ["Packaged {5-15} services with Docker so new developers can start in one command", "Cut Docker image size by {40-75}% for faster releases"]],
      ["AWS", "aws", ["Ran production workloads on AWS using ECS, SQS and RDS", "Reduced the monthly AWS bill by {12-35}% through right-sizing"]],
      ["Kubernetes", "kubernetes", ["Deployed {6-18} services to Kubernetes with health checks and autoscaling", "Fixed memory limits in Kubernetes that had caused weekly restarts"]],
    ],
  },
  frontend: {
    titles: ["Junior Frontend Developer", "Frontend Developer", "Senior Frontend Engineer", "Lead Frontend Engineer"],
    degree: "B.E. in Information Technology",
    focus: ["customer-facing web apps", "design systems and shared components", "checkout and onboarding flows", "data-heavy dashboards"],
    skills: [
      ["React", "react", ["Built the customer dashboard in React, now used by {20-90} thousand people a month", "Led a move from class components to modern React across {60-200} files"]],
      ["TypeScript", "typescript", ["Introduced TypeScript and reduced runtime errors by {25-55}%", "Typed the shared API client in TypeScript for {3-8} product teams"]],
      ["JavaScript", "javascript", ["Wrote a JavaScript widget embedded on {40-150} partner sites", "Removed {100-400} KB of unused JavaScript from the main bundle"]],
      ["Next.js", "next.js", ["Rebuilt the marketing site in Next.js and raised organic traffic by {15-45}%", "Used Next.js server rendering to bring first paint under {1-2} seconds"]],
      ["CSS", "css", ["Rewrote the layout with modern CSS and dropped {8-20} breakpoint hacks", "Built a dark theme with CSS variables across {30-90} screens"]],
      ["Tailwind CSS", "tailwind css", ["Set up Tailwind CSS with shared design tokens for {2-6} apps", "Replaced {4-10} thousand lines of old styles with Tailwind CSS"]],
      ["Redux", "redux", ["Simplified the checkout state in Redux and removed {20-45}% of the code", "Built an offline cart with Redux and local storage"]],
      ["Vue", "vue", ["Shipped an admin portal in Vue for {100-600} support agents", "Upgraded a large Vue 2 app to Vue 3 in {3-7} months"]],
      ["Jest", "jest", ["Raised unit test coverage with Jest from {15-35}% to {70-90}%", "Added Jest tests for pricing rules that had broken twice in production"]],
      ["Accessibility", "accessibility", ["Fixed {40-120} accessibility issues and passed an external WCAG AA audit", "Ran accessibility reviews with screen reader users every quarter"]],
      ["GraphQL", "graphql", ["Moved {10-30} screens to GraphQL and halved the number of requests", "Added GraphQL fragments so teams could share data needs"]],
      ["Web Performance", "web performance", ["Improved web performance and moved the Lighthouse score from {40-60} to {88-98}", "Set web performance budgets that block slow releases"]],
    ],
  },
  data: {
    titles: ["Junior Data Analyst", "Data Engineer", "Senior Data Engineer", "Lead Data Engineer"],
    degree: "B.Sc. in Statistics",
    focus: ["reporting and data pipelines", "customer and revenue analytics", "machine learning data platforms", "supply chain forecasting"],
    skills: [
      ["Python", "python", ["Built Python pipelines that clean {5-40} million rows a day", "Wrote a Python library for data checks used by {3-9} analysts"]],
      ["SQL", "sql", ["Wrote the SQL models behind the weekly revenue report", "Replaced {20-60} manual spreadsheets with tested SQL views"]],
      ["Spark", "spark", ["Rewrote a nightly job in Spark and cut run time from {5-9} hours to 50 minutes", "Tuned Spark partitions and saved {20-45}% of cluster cost"]],
      ["Airflow", "airflow", ["Scheduled {30-120} jobs in Airflow with alerts and clear ownership", "Moved old cron scripts into Airflow and ended silent failures"]],
      ["dbt", "dbt", ["Set up dbt with {80-250} tested models and written documentation", "Used dbt to give finance and sales one definition of revenue"]],
      ["Snowflake", "snowflake", ["Moved the warehouse to Snowflake for {40-160} users", "Set up Snowflake roles so that personal data stays restricted"]],
      ["Tableau", "tableau", ["Built Tableau dashboards that leaders open every Monday", "Cut {15-50} overlapping Tableau dashboards down to 6"]],
      ["Pandas", "pandas", ["Used Pandas to find a pricing error worth {5-30} lakh rupees", "Built a Pandas tool that compares supplier files in minutes"]],
      ["Machine Learning", "machine learning", ["Trained a machine learning model that cut churn by {5-14}%", "Put a machine learning demand forecast into daily use at {20-90} warehouses"]],
      ["Kafka", "kafka", ["Streamed click events through Kafka into the warehouse within {1-5} minutes", "Built Kafka consumers that flag fraud signals in near real time"]],
      ["Statistics", "statistics", ["Applied statistics to design {10-35} A/B tests a year", "Taught a short statistics course to {20-60} colleagues"]],
      ["BigQuery", "bigquery", ["Reduced BigQuery spend by {25-55}% with partitioned tables", "Combined web and sales data in BigQuery for the first time"]],
    ],
  },
  devops: {
    titles: ["Junior DevOps Engineer", "DevOps Engineer", "Senior DevOps Engineer", "Lead Platform Engineer"],
    degree: "B.Tech in Electronics and Communication",
    focus: ["cloud infrastructure and releases", "reliability and incident response", "developer platforms", "secure and cost-aware cloud setups"],
    skills: [
      ["Kubernetes", "kubernetes", ["Ran {3-9} Kubernetes clusters serving {40-150} services", "Upgraded Kubernetes across all environments with no customer downtime"]],
      ["Docker", "docker", ["Standardised Docker base images for {10-30} teams", "Scanned Docker images in every build and closed {50-200} known risks"]],
      ["Terraform", "terraform", ["Moved {60-100}% of cloud resources into Terraform", "Wrote reusable Terraform modules adopted by {4-12} teams"]],
      ["AWS", "aws", ["Designed a multi-account AWS setup with central logging", "Cut AWS spend by {18-42}% using reserved capacity and cleanup jobs"]],
      ["Azure", "azure", ["Moved {15-50} workloads from a data centre to Azure", "Set up Azure identity and network rules for a regulated client"]],
      ["CI/CD", "ci/cd", ["Rebuilt the CI/CD pipeline and brought release time from {60-120} to 12 minutes", "Added automatic rollback to CI/CD for {20-60} services"]],
      ["Linux", "linux", ["Managed {80-400} Linux servers with automated patching", "Solved a Linux kernel setting that had limited traffic for months"]],
      ["Prometheus", "prometheus", ["Set up Prometheus alerts tied to service goals and cut noise by {40-70}%", "Collected metrics from {50-180} services with Prometheus"]],
      ["Ansible", "ansible", ["Automated server setup with Ansible, from two days to {20-45} minutes", "Used Ansible to keep {100-300} machines on one standard setup"]],
      ["Python", "python", ["Wrote Python tools that remove unused cloud resources every night", "Built a Python bot that gathers logs when an incident starts"]],
      ["Incident Response", "incident response", ["Led incident response for {25-70} major incidents and ran blameless reviews", "Improved incident response and cut recovery time by {30-60}%"]],
      ["Networking", "networking", ["Redesigned cloud networking for {3-8} regions", "Fixed a networking fault that had dropped {1-4}% of requests"]],
    ],
  },
  product: {
    titles: ["Associate Product Manager", "Product Manager", "Senior Product Manager", "Group Product Manager"],
    degree: "MBA in Product and Strategy",
    focus: ["growth and onboarding", "business software", "payments and lending products", "marketplace products"],
    skills: [
      ["Product Strategy", "product strategy", ["Set the product strategy for a line earning {4-30} crore rupees a year", "Wrote a product strategy that moved the team from custom work to one shared product"]],
      ["Roadmapping", "roadmapping", ["Owned roadmapping for {2-5} squads and shared progress every month", "Changed roadmapping from feature lists to customer outcomes"]],
      ["User Research", "user research", ["Ran user research with {30-90} customers before the redesign", "Set up weekly user research calls that the whole team joins"]],
      ["A/B Testing", "a/b testing", ["Used A/B testing to raise sign-up completion by {8-24}%", "Ran {12-40} A/B testing rounds a year and published the failures too"]],
      ["SQL", "sql", ["Wrote my own SQL to size problems before asking for engineering time", "Built a SQL funnel report that showed where {20-45}% of users left"]],
      ["Analytics", "analytics", ["Set up product analytics with clear event names across web and mobile", "Used analytics to retire {5-14} features that almost nobody used"]],
      ["Agile", "agile", ["Ran agile planning for a team of {7-14} across two cities", "Trimmed agile meetings by {25-50}% while still releasing weekly"]],
      ["Stakeholder Management", "stakeholder management", ["Handled stakeholder management between sales, legal and engineering", "Improved stakeholder management with one short weekly update"]],
      ["Pricing", "pricing", ["Launched a new pricing model that raised average revenue by {6-19}%", "Tested pricing with {15-50} customers before the public launch"]],
      ["Go-to-Market", "go-to-market", ["Led the go-to-market plan for {2-6} launches in new cities", "Built go-to-market material with sales that shortened deals by {10-25} days"]],
      ["Product Discovery", "product discovery", ["Used product discovery to drop two large projects before any code was written", "Trained {3-8} product managers in product discovery"]],
      ["API Products", "api products", ["Managed API products used by {50-300} partner developers", "Rewrote onboarding for API products and halved support tickets"]],
    ],
  },
  design: {
    titles: ["Junior Product Designer", "Product Designer", "Senior Product Designer", "Lead Product Designer"],
    degree: "B.Des in Interaction Design",
    focus: ["mobile and web products", "complex tools for expert users", "design systems", "service and onboarding design"],
    skills: [
      ["Figma", "figma", ["Built the team library in Figma with {80-240} components", "Moved {5-15} designers to Figma and set shared file rules"]],
      ["Design Systems", "design systems", ["Created design systems used by {4-12} product teams", "Kept design systems and code in step through a weekly review"]],
      ["User Research", "user research", ["Planned user research with {20-70} people in {3-6} cities", "Turned user research into a journey map that changed the roadmap"]],
      ["Prototyping", "prototyping", ["Used prototyping to test {3-9} checkout ideas in two weeks", "Built prototyping kits so that product managers can try ideas alone"]],
      ["Interaction Design", "interaction design", ["Led interaction design for a claims tool used by {200-900} staff", "Reworked interaction design for search and cut task time by {20-45}%"]],
      ["Visual Design", "visual design", ["Refreshed the visual design of an app with {1-5} million downloads", "Set visual design rules for type, spacing and colour"]],
      ["Usability Testing", "usability testing", ["Ran usability testing every sprint and fixed {30-90} issues before launch", "Set up remote usability testing with {10-35} regular participants"]],
      ["Accessibility", "accessibility", ["Checked colour contrast and focus order as part of accessibility reviews", "Wrote accessibility notes for every hand-off, which cut rework by {15-40}%"]],
      ["Information Architecture", "information architecture", ["Rebuilt the information architecture of a help centre with {300-900} articles", "Used card sorting to fix information architecture in the main menu"]],
      ["UX Writing", "ux writing", ["Took over UX writing for errors and cut support contacts by {8-22}%", "Wrote a short UX writing guide used by {10-40} people"]],
      ["Motion Design", "motion design", ["Added motion design that explains loading and saving states", "Defined motion design timings for mobile and web"]],
      ["HTML and CSS", "css", ["Built coded prototypes in HTML and CSS to test real content", "Fixed small HTML and CSS issues directly in the product code"]],
    ],
  },
};
 