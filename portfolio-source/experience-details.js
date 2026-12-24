/* Experience metadata kept separate from the descriptive CV entries.
   "direct" lists evidenced role activities/tools; "related" lists additional
   skills from the CV which fit the role, not claims of deployment there.
   Stable IDs provide shareable links from the home page. */
const experienceDetails = [
  {id:'workday', url:'https://www.workday.com/', direct:'Python · Multi-agent orchestration · Threat modelling · Adversarial testing · Security control validation · MITRE ATLAS · OWASP · MAESTRO', related:'LangGraph · LangChain · OpenAI Agents SDK · Tool calling · Persistent memory · Structured outputs · Human-in-the-loop approvals · FastAPI · REST APIs · Pydantic · PostgreSQL · OAuth 2.0 · JWT · RBAC · NetworkX · Garak · LLMFuzzer · pytest · GitHub Actions · Docker · Terraform · AWS · OpenTelemetry · Claude · Cursor · Application security · Threat intelligence · Automated security testing · CI/CD · Git · mypy · Bandit · AWS IAM · GuardDuty · CloudWatch · SIEM platforms · Wireshark · Linux · Agile/Scrum · Jira · Confluence'},
  {id:'ml-labs', url:'https://www.ml-labs.ie/', direct:'Python · PyTorch · scikit-learn · Cuckoo Sandbox · MITRE ATT&CK · Malware analysis · Explainable AI · SHAP · LIME · Multimodal learning · Time-aware evaluation · Dataset engineering · Experimental design · CPU/GPU experimentation · Scientific writing', related:'TensorFlow · Adversarial ML · IDA Pro · PEStudio · VirusTotal API · Honeypots · Ubuntu · Windows · macOS · Matplotlib · Seaborn · LaTeX typesetting and publishing'},
  {id:'rit', url:'https://www.rit.edu/', direct:'Python · GPT-4 · Llama · Gemini · LLM evaluation · Natural language processing · Phishing analysis · Research methodology', related:'Statistical modelling · Experimental design · Adversarial ML'},
  {id:'mastercard', url:'https://www.mastercard.com/', direct:'Python · XGBoost · SQL · GCP · BigQuery · Blockchain analytics · CipherTrace · Blockchain APIs · Transaction feature engineering', related:'Data engineering · Hadoop · MySQL · SQLite · HSQLDB · Quantitative risk analytics'},
  {id:'brighter-futures', direct:'Python · R · Excel · Tableau · Power BI · Predictive modelling · Exploratory data analysis · Technical training', related:'SAS · Matplotlib · Seaborn'},
  {id:'saipal', direct:'Business data analysis · Functional and non-functional software testing', related:'Python · SQL · R · Tableau · SPSS · JavaScript · HTML · CSS · Lotus Notes'},
  {id:'masterpiece', direct:'Python · R · SPSS · EViews · Excel · Quantitative and qualitative analysis · Technical reporting', related:'SAS · Statistical modelling · Quantitative risk analytics'}
];
const lecturerDetails = {id:'nci', url:'https://www.ncirl.ie/', direct:'AI/ML in Cybersecurity · Cloud DevOpsSec · Research Methods · Blockchain application development · Information systems management · Secure applications · Authentication · Access control · Monitoring · Automated testing · Research supervision', related:'Python · scikit-learn · TensorFlow · AWS · Docker · Git · CI/CD · JavaScript · HTML · CSS · Teaching, assessment and curriculum development'};
const ventureDetails = [
  {id:'photonetica', direct:'Technology strategy · Energy-efficient electro-photonic computing · AI research commercialisation'},
  {id:'arc-hub', url:'https://ict.archub.ie/', direct:'Translational research · Market validation · Intellectual property · Business model design'},
  {id:'conception-x', url:'https://www.conceptionx.org/', direct:'Customer discovery · Market validation · Business model development · Investor engagement'}
];
