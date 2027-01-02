/**
 * New sentences for round 3, one set for each skill that a role asks for. The other skills of a person use the sentences
 * of the normal pool.
 * Ranges such as {20-60} become a random number. "plain" says the same work without the name of the skill, as in real resumes.
 */
export const WORK_LINES = {
  backend: {
    "node.js": { name: "Node.js", lines: ["Wrote the Node.js service behind sign-up and login for {2-9} lakh users", "Fixed a memory leak in a Node.js server that used to restart every {2-6} days"], plain: "Built the server code for the orders API in JavaScript, used by {3-12} other teams" },
    postgresql: { name: "PostgreSQL", lines: ["Found missing indexes in PostgreSQL and made the order page {3-9} times faster", "Moved {20-90} million rows to a new PostgreSQL table while the shop stayed open"], plain: "Rewrote slow database queries on the Postgres tables for orders" },
    redis: { name: "Redis", lines: ["Stored sessions in Redis so users stay signed in during a release", "Put product prices in Redis and took {40-70}% of the reads off the database"], plain: "Added a cache in memory, so popular pages load in under {100-300} ms" },
    docker: { name: "Docker", lines: ["Wrote the Docker setup for {4-12} services, for local work and for releases", "Replaced a long install guide with one Docker Compose file"], plain: "Put each service in its own container, so every computer runs the same version" },
    kafka: { name: "Kafka", lines: ["Sent payment events through Kafka to billing and email", "Made Kafka consumers safe to run twice, which ended double invoices"], plain: "Moved slow work to an event queue, so checkout no longer waits for email" },
    aws: { name: "AWS", lines: ["Moved file uploads to S3 on AWS with links that expire", "Set up AWS alarms that warn before the disk is full"], plain: "Ran the service on EC2 and S3 and did the monthly cost review" },
  },
  frontend: {
    react: { name: "React", lines: ["Built the booking flow in React, from first sketch to release", "Split a large React page into {12-40} smaller components with clear props"], plain: "Built {15-50} shared components with hooks and JSX for the customer app" },
    typescript: { name: "TypeScript", lines: ["Moved {30-120} files from JavaScript to TypeScript, one folder at a time", "Wrote TypeScript types for every API answer, which caught {10-40} bugs early"], plain: "Added strict types to the shared code, so wrong data shows up before release" },
    css: { name: "CSS", lines: ["Rebuilt the product page with CSS grid for phones and large screens", "Cleaned up {5-20} thousand lines of CSS without changing how pages look"], plain: "Made every screen work from small phones to wide monitors with grid and flexbox" },
    jest: { name: "Jest", lines: ["Wrote {80-300} Jest tests for the cart and the discount rules", "Made Jest run on every pull request and fixed the slow tests"], plain: "Wrote automated tests for the checkout code before changing it" },
    accessibility: { name: "Accessibility", lines: ["Led accessibility work on the forms, with labels, focus and clear errors", "Tested accessibility with a screen reader before each release"], plain: "Made the whole booking flow work with only a keyboard and a screen reader" },
    "web performance": { name: "Web Performance", lines: ["Worked on web performance and cut load time from {5-9} to 2 seconds", "Checked web performance in every release and stopped {4-12} slow ones"], plain: "Loaded images later and split the bundle, so the first page opens {2-4} times faster" },
  },
  data: {
    python: { name: "Python", lines: ["Wrote a Python pipeline that joins sales files from {10-60} shops every night", "Replaced a manual Excel process with a tested Python script"], plain: "Wrote scripts with pandas that clean and load {2-20} million rows a day" },
    sql: { name: "SQL", lines: ["Wrote the SQL for the daily stock report, used by {20-90} managers", "Made a slow SQL report {4-15} times faster by changing how tables are joined"], plain: "Wrote the queries behind the monthly finance numbers, with joins over {6-14} tables" },
    airflow: { name: "Airflow", lines: ["Set up Airflow to run {15-70} jobs in the right order", "Added retries and alerts in Airflow, so failed jobs are fixed before morning"], plain: "Planned the nightly jobs as DAGs, with retries and alerts" },
    spark: { name: "Spark", lines: ["Used Spark to process {1-8} TB of click data each week", "Fixed a Spark job that ran out of memory every month end"], plain: "Ran large jobs on a cluster with PySpark when one machine was too slow" },
    dbt: { name: "dbt", lines: ["Built {30-140} dbt models with tests for missing and double rows", "Used dbt so that analysts can change reports with a code review"], plain: "Kept all warehouse models in version control, with tests and documentation" },
    kafka: { name: "Kafka", lines: ["Read orders from Kafka and showed them in a live dashboard", "Moved a nightly import to Kafka, so data arrives within {1-5} minutes"], plain: "Built a live stream of app events into the warehouse" },
  },
  devops: {
    kubernetes: { name: "Kubernetes", lines: ["Moved {10-45} services to Kubernetes with no downtime", "Looked after {2-6} Kubernetes clusters in production"], plain: "Ran {20-80} containers on EKS with autoscaling and rolling releases" },
    terraform: { name: "Terraform", lines: ["Described the whole test environment in Terraform, so it can be rebuilt in {15-50} minutes", "Reviewed every Terraform change before it reached production"], plain: "Kept all cloud resources as code, so nobody changes them by hand" },
    aws: { name: "AWS", lines: ["Set up AWS accounts, networks and access for {3-12} teams", "Lowered the AWS bill by {10-35}% by removing unused servers"], plain: "Ran {30-120} servers on EC2 and the databases on RDS" },
    "ci/cd": { name: "CI/CD", lines: ["Built CI/CD for {8-35} projects, from tests to release", "Made the CI/CD pipeline stop a release when a check fails"], plain: "Set up GitHub Actions that test, build and release every change" },
    prometheus: { name: "Prometheus", lines: ["Set up Prometheus and Grafana for {15-60} services", "Wrote Prometheus alerts that found {3-12} problems before customers did"], plain: "Built dashboards and alerts for errors, speed and disk space" },
    "incident response": { name: "Incident Response", lines: ["Led incident response during {6-25} outages", "Wrote the incident response guide that the on-call team follows"], plain: "Was the person in charge during outages, and wrote down what we learned after each one" },
  },
  product: {
    "user research": { name: "User Research", lines: ["Did user research with {15-60} shop owners before the first design", "Used user research to stop a feature that nobody needed"], plain: "Spoke with {3-8} customers every week and shared the recordings with the team" },
    "a/b testing": { name: "A/B Testing", lines: ["Planned {6-25} rounds of A/B testing for the sign-up page", "Used A/B testing to choose between two checkout designs"], plain: "Showed two versions of the home page to different users and kept the better one" },
    analytics: { name: "Analytics", lines: ["Used product analytics to find where {20-50}% of new users stop", "Set up analytics for the mobile app and a weekly report"], plain: "Followed sign-ups and returning users each week, and chose the work from those numbers" },
    roadmapping: { name: "Roadmapping", lines: ["Did the roadmapping for two teams and explained every choice", "Led roadmapping each quarter with sales, support and engineering"], plain: "Decided what {2-4} teams build each quarter, and what they do not build" },
    sql: { name: "SQL", lines: ["Used SQL to answer my own questions about customers", "Wrote SQL to check which users a change would affect"], plain: "Took numbers straight from the database instead of waiting for the data team" },
    pricing: { name: "Pricing", lines: ["Led the change to three pricing plans, with {5-18}% more income", "Interviewed {10-30} customers about pricing before raising it"], plain: "Worked out what small and large customers should pay, and launched the new plans" },
  },
};

// Work that says nothing about any skill of a role.
export const OTHER_LINES = [
  "Worked closely with the design and support teams",
  "Helped {2-5} new colleagues settle in",
  "Wrote handover notes that the next team still uses",
  "Took part in planning and weekly reviews",
  "Answered questions from other teams and kept the backlog tidy",
  "Presented finished work to the whole company every month",
];
