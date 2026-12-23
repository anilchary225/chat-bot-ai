import unittest

from app import resume
from app.documents import extract_text


JD = """Technology Architect
Must have skills: Azure Stack
Good to have skills: Microsoft Windows Server Administration, Linux
Professional and Technical Skills
- Must To Have Skills: Proficiency in Azure Stack.
"""

SOURCE = """SUMMARY
Early-career Python and ReactJS developer.
SKILLS
Cloud: AWS, Azure Stack, Windows Server, Linux
PROJECTS
Movie Watchlist. Built a ReactJS interface backed by a movie API.
EXPERIENCE
Web Development Intern
Example Studio
• Improved UI responsiveness by 30%.
"""


class ResumeEvidenceTests(unittest.TestCase):
    def test_job_description_extracts_named_skills_but_not_ordinary_phrases(self):
        requirements = resume.job_requirements(
            "Must-have skills: Kafka, Tableau, system design, Agile.\n"
            "Responsibilities: communicate with teams and solve problems."
        )
        found = {option for item in requirements for option in item["options"]}
        self.assertEqual(found, {"Kafka", "Tableau", "System Design", "Agile"})

    def test_target_projection_counts_database_alternatives_once(self):
        job = "Must have skills: Python\nMust have skills: MySQL or PostgreSQL\nMust have skills: Testing"
        source = """Sample Candidate
candidate@example.com | +1 415 555 0182 | https://example.com
EDUCATION
Engineering
SKILLS
Python
EXPERIENCE
- Built a Python service.
"""
        before = resume.analyze(source, job)
        self.assertLess(before["score"], 81)
        projection = before["target_projection"]
        self.assertIn("MySQL or PostgreSQL", projection["keywords"])
        self.assertIn("Testing", projection["keywords"])

        after_source = source.replace("Python\nEXPERIENCE", "Python, PostgreSQL, Testing\nEXPERIENCE")
        after = resume.analyze(after_source, job)
        self.assertGreater(after["score"], before["score"])
        self.assertGreater(after["score"], 80)
        self.assertEqual(after["score"], projection["with_keywords"])

        sparse = resume.analyze("Python", job)
        self.assertLess(sparse["target_projection"]["with_all_keywords"], 81)

    def test_job_role_suggestions_accept_labels_prose_and_responsibilities(self):
        self.assertEqual(resume.suggest_roles("", "**Project Role:** Technology Architect")[0]["title"], "Technology Architect")
        self.assertEqual(resume.suggest_roles("", "We're hiring a QA Automation Engineer with Python.")[0]["title"], "QA Automation Engineer")
        responsibilities = "Build machine learning models in Python with TensorFlow and measure model performance."
        self.assertEqual(resume.suggest_roles("", responsibilities)[0]["title"], "Machine Learning Engineer")
        self.assertEqual(resume.suggest_roles("", "We are hiring for a new position."), [])

    def test_resume_role_suggestions_require_skills_from_each_group(self):
        roles = resume.suggest_roles("Built a ReactJS dashboard. Integrated REST APIs with MySQL. Used Git.")
        self.assertEqual(roles[0]["title"], "Full Stack Developer")
        self.assertIn("MySQL", roles[0]["signals"])
        self.assertNotIn("Machine Learning Engineer", [role["title"] for role in roles])
        self.assertEqual(resume.suggest_roles("Interested in becoming a Full Stack Developer."), [])

    def test_objective_uses_target_role_and_keeps_education_in_its_section(self):
        draft = resume.clean_resume({
            "education": [{"degree": "B.Tech in Computer Science", "school": "Example College"}],
            "projects": [{"name": "Search App", "bullets": ["Built a React search form backed by a REST API."]}],
        })
        source = "OBJECTIVE\nB.Tech in Computer Science seeking a Data Analyst role.\nEDUCATION\nExample College"
        resume.ground_summary(draft, source, target_role="Full Stack Developer")
        self.assertEqual(draft["summary"],
                         "Entry-level Full Stack Developer with skills in React and REST APIs. "
                         "For the Search App project, built a React search form backed by a REST API. "
                         "Looking to build on this experience in an entry-level role.")
        self.assertNotIn("B.Tech", draft["summary"])
        self.assertNotIn("Data Analyst", draft["summary"])
        self.assertIn("React", draft["summary"])
        self.assertIn("B.Tech", resume.resume_to_text(draft))

    def test_fresher_objective_connects_verified_work_to_gururo(self):
        source = (
            "PROJECTS\nHouse Price Prediction | Python, Scikit-learn, Pandas\n"
            "- Built a machine learning pipeline to predict house prices.\n"
            "- Implemented data preprocessing techniques to clean and prepare the housing dataset before training.\n"
            "SKILLS\nJupyter Notebook"
        )
        jd = (
            "Develop machine learning models.\nMust-Have Skills\nStrong Python programming skills.\n"
            "Experience with ML frameworks (Scikit-learn, TensorFlow, or PyTorch).\n"
            "Familiarity with Pandas."
        )
        draft = resume.clean_resume({
            "summary": "Deployed TensorFlow models on AWS.",
            "projects": [{"name": "House Price Prediction", "tech": "Python, Scikit-learn, Pandas, TensorFlow",
                          "bullets": ["Deployed TensorFlow models on AWS."]}],
        })
        analysis = resume.analyze(source, jd)
        resume.ground_projects(draft, source)
        resume.ground_summary(draft, source, jd, "AI/ML Engineer", analysis)
        resume.check_tailored_draft(draft, source, analysis, "AI/ML Engineer")
        self.assertEqual(draft["summary"],
                         "Entry-level AI/ML Engineer with skills in Python, Scikit-learn and Pandas. "
                         "For the House Price Prediction project, built a machine learning pipeline to predict house prices "
                         "and implemented data preprocessing techniques to clean and prepare the housing dataset before training. "
                         "Looking to apply this experience to machine learning work.")
        cleaned = resume.clean_resume(draft)
        pdf, _, one_page = resume.render_pdf(cleaned)
        self.assertTrue(one_page)
        objective = extract_text("resume.pdf", pdf)["text"].split("PROFESSIONAL SUMMARY\n", 1)[1].split("\nPROJECTS", 1)[0]
        self.assertEqual(len(objective.strip().splitlines()), 3)
        self.assertEqual(" ".join(objective.split()), draft["summary"])

    def test_fresher_objective_without_work_keeps_only_source_skills(self):
        draft = resume.clean_resume({"summary": "Built AWS systems.", "skills": ["AWS"]})
        resume.ground_summary(draft, "SKILLS\nPython\nPROJECTS\nSeeking an AWS project.",
                              "Required skills: Python, AWS", "AI/ML Engineer")
        self.assertEqual(draft["summary"], "Entry-level AI/ML Engineer with skills in Python.")

    def test_long_fresher_objective_wraps_to_at_most_five_pdf_lines(self):
        source = (
            "PROJECTS\nDocument Search | Python, TypeScript, PostgreSQL\n"
            "- Built a Python search interface that indexed uploaded documents and returned matching sections "
            "so volunteers could find information from their community resource collection in one place.\n"
        )
        draft = resume.clean_resume({
            "name": "Example Candidate",
            "projects": [{"name": "Document Search", "tech": "Python, TypeScript, PostgreSQL"}],
        })
        resume.ground_projects(draft, source)
        resume.ground_summary(draft, source, "Required skills: Python, TypeScript, PostgreSQL",
                              "Software Engineer for Document Search and Information Retrieval Systems")
        pdf, _, one_page = resume.render_pdf(resume.clean_resume(draft))
        text = extract_text("resume.pdf", pdf)["text"]
        objective = text.split("PROFESSIONAL SUMMARY\n", 1)[1].split("\nPROJECTS", 1)[0]
        self.assertTrue(one_page)
        self.assertNotIn("\n", draft["summary"])
        self.assertIn(len(objective.strip().splitlines()), range(3, 6))
        self.assertIn("Looking to apply this experience", " ".join(objective.split()))

    def test_experienced_summary_leads_with_held_role_and_documented_work(self):
        draft = resume.clean_resume({
            "summary": "Software Developer with 12 years of experience leading a team.",
            "experience": [{"title": "Software Developer", "company": "North Studio",
                            "bullets": ["Built a React dashboard for support staff.", "Integrated a REST API for ticket searches."]}],
        }, "experienced")
        source = (
            "PROFESSIONAL SUMMARY\n"
            "Software Developer with 4 years of experience. Eager to join a dynamic team.\n"
            "EXPERIENCE\nSoftware Developer | North Studio\n"
            "- Built a React dashboard for support staff.\n- Integrated a REST API for ticket searches.\n"
        )
        resume.ground_summary(draft, source, target_role="Platform Engineer")
        self.assertEqual(draft["summary_title"], "Professional Summary")
        self.assertTrue(draft["summary"].startswith("Software Developer with 4 years of experience building a React dashboard"))
        self.assertTrue(draft["summary"].endswith("Seeking a role as Platform Engineer."))
        self.assertNotIn("12 years", draft["summary"])
        self.assertNotIn("dynamic team", draft["summary"])
        self.assertEqual(draft["summary"].count("React dashboard"), 1)
        resume.ground_summary(draft, source.replace(" with 4 years of experience", ""), target_role="Software Developer")
        self.assertNotIn("years", draft["summary"])
        self.assertNotIn("Seeking a role as Software Developer", draft["summary"])

    def test_target_title_is_not_treated_as_a_held_skill(self):
        draft = resume.clean_resume({
            "projects": [{"name": "CSV Tool", "bullets": ["Built a Python tool for CSV imports."]}],
        })
        source = "PROJECTS\nCSV Tool\n- Built a Python tool for CSV imports."
        jd = "Required skills: Azure Stack"
        resume.ground_summary(draft, source, jd, "Azure Stack Engineer")
        resume.check_tailored_draft(draft, source, resume.analyze(source, jd), "Azure Stack Engineer")
        self.assertIn("Entry-level Azure Stack Engineer", draft["summary"])

    def test_projects_keep_purpose_and_outcome_and_only_source_live_link(self):
        source = """PROJECTS
Search App | Python | Live: https://example.com/search
Problem & Purpose: Students needed a way to find course notes
Implementation: Built a Python search page and indexed sample files
Outcome or Impact: Returned matching notes from the sample collection
"""
        draft = resume.clean_resume({"projects": [
            {"name": "Search App", "tech": "Python", "live_url": "https://invented.example.org"},
        ]})
        resume.ground_projects(draft, source)
        project = draft["projects"][0]
        self.assertEqual(project["live_url"], "https://example.com/search")
        self.assertEqual(project["bullets"], [
            "Students needed a way to find course notes",
            "Built a Python search page and indexed sample files",
            "Returned matching notes from the sample collection",
        ])
        self.assertIn("Live: https://example.com/search", resume.resume_to_text(draft))
        self.assertEqual(resume.clean_live_url("javascript:alert(1)"), "")
        self.assertEqual(resume.clean_live_url("https://account:password@example.com"), "")
        resume.ground_projects(draft, source.replace(" | Live: https://example.com/search", ""))
        self.assertEqual(draft["projects"][0]["live_url"], "")

    def test_confirmed_project_keeps_its_outcome_with_many_implementation_details(self):
        draft = resume.clean_resume({})
        resume.add_confirmed_project(
            draft, "Expense Tracker",
            "Purpose: Help students track spending.\n"
            "Implementation: Built a sign-in form. Added spending categories. Created a budget form. "
            "Built a chart. Added filters.\n"
            "Outcome: Displayed monthly totals in the sample dashboard.",
        )
        bullets = draft["projects"][0]["bullets"]
        self.assertEqual(len(bullets), 5)
        self.assertEqual(bullets[0], "Help students track spending.")
        self.assertEqual(bullets[-1], "Displayed monthly totals in the sample dashboard.")

    def test_project_orders_problem_fix_and_result_from_its_own_source(self):
        source = (
            "PROJECTS\nUpload Service | Python, FastAPI\n"
            "- Outcome: Preserved the 10 MiB upload limit.\n"
            "- Fix: Routed larger uploads directly to EC2.\n"
            "- Problem: Large uploads failed at the proxy.\n"
            "Search App | Python\n"
            "- Built a Python search page.\n"
            "- Outcome: Expected to cut search time by 50%.\n"
            "- Results: Achieved [RMSE].\n"
        )
        draft = resume.clean_resume({"projects": [
            {"name": "Upload Service", "bullets": ["Decreased errors by 90%."]},
            {"name": "Search App"},
        ]})
        resume.ground_projects(draft, source)
        resume.format_project_bullets(draft)
        upload, search = draft["projects"]
        self.assertEqual(upload["bullets"], [
            "Large uploads failed at the proxy.",
            "Routed larger uploads directly to EC2.",
            "Preserved the 10 MiB upload limit.",
        ])
        self.assertEqual(search["bullets"], ["Built a Python search page."])

    def test_draft_keeps_up_to_five_facts_per_entry_and_never_pads(self):
        source = """OBJECTIVE
Python developer interested in web applications.
PROJECTS
PDF Reader | Python
- Built a form for PDF uploads.
- Extracted text using PyPDF.
- Added a preview for parsed text.
- Processed user questions with LangChain.
- Tested the file upload flow.
- Documented the installation steps.
EXPERIENCE
Web Development Intern | Example Studio
- Built a React search view.
- Integrated REST APIs for the search feature.
- Tested error states.
- Updated labels for keyboard navigation.
- Wrote setup instructions.
- Maintained the demo project.
Data Intern
Second Studio
- Evaluated a classification model.
SKILLS
Python
"""
        draft = resume.clean_resume({
            "summary": "Managed a team of 50 people and built Azure Stack systems.",
            "projects": [{"name": "PDF Reader", "tech": "Python"}],
            "experience": [
                {"title": "Web Development Intern", "company": "Example Studio", "bullets": ["Invented a metric."]},
                {"title": "Data Intern", "company": "Second Studio", "bullets": ["Built a React search view."]},
                {"title": "Data Intern", "company": "Example Studio", "bullets": ["Built a React search view."]},
            ],
        })
        resume.ground_projects(draft, source)
        resume.ground_experience(draft, source)
        resume.ground_summary(draft, source, "Experience with REST APIs and Python.")
        self.assertEqual(len(draft["projects"][0]["bullets"]), 5)
        self.assertEqual([len(item["bullets"]) for item in draft["experience"]], [5, 1])
        self.assertNotIn("Invented a metric", resume.resume_to_text(draft))
        self.assertNotIn("Managed a team", draft["summary"])
        self.assertIn("REST APIs", draft["summary"])
        self.assertIn("Python", draft["summary"])

    def test_older_resume_without_experience_heading_can_still_ground_role(self):
        draft = resume.clean_resume({"experience": [{"title": "Web Developer", "company": "Example Studio"}]})
        resume.ground_experience(draft, "Web Developer\nExample Studio\n- Built a search form.\nSKILLS\nReact")
        self.assertEqual(draft["experience"][0]["bullets"], ["Built a search form."])

    def test_generated_projects_use_only_their_source_statements(self):
        source = """PROJECTS
PDF Reader. Tech: Python, PyPDF.
Built a PDF upload form and extracted document text.
Skipped Project. Tech: MongoDB.
Deployed MongoDB for customer data.
Model Pipeline | Python
- Cleaned housing data and evaluated model performance.
SKILLS
Python, MongoDB
"""
        draft = resume.clean_resume({"projects": [
            {"name": "Model Pipeline", "tech": "Python, MongoDB", "description": "Improved accuracy by 90%."},
            {"name": "PDF Reader", "tech": "MongoDB", "bullets": ["Deployed MongoDB for customer data."]},
            {"name": "Fake Project", "description": "Built a payment service."},
        ]})
        resume.ground_projects(draft, source)
        self.assertEqual([p["name"] for p in draft["projects"]], ["Model Pipeline", "PDF Reader"])
        self.assertEqual(draft["projects"][0]["tech"], "Python")
        self.assertEqual(draft["projects"][0]["bullets"], ["Cleaned housing data and evaluated model performance."])
        self.assertEqual(draft["projects"][1]["tech"], "Python, PyPDF")
        self.assertEqual(draft["projects"][1]["bullets"], ["Built a PDF upload form and extracted document text."])

    def test_project_bullets_survive_legacy_data_and_all_exports(self):
        for candidate_type in ("fresher", "experienced"):
            with self.subTest(candidate_type=candidate_type):
                draft = resume.clean_resume({
                    "projects": [{"name": "PDF Reader", "description": "Built a Python app. Tested document uploads."}],
                    "skills": ["Python"],
                }, candidate_type)
                resume.add_confirmed_project(draft, "PDF Reader", "Connected over SSH. Tested regular and streaming requests.")
                self.assertEqual(len(draft["projects"]), 1)
                self.assertEqual(draft["projects"][0]["bullets"], [
                    "Connected over SSH.", "Tested regular and streaming requests.", "Built a Python app.",
                    "Tested document uploads.",
                ])
                pdf, _, _ = resume.render_pdf(draft)
                texts = [
                    resume.resume_to_text(draft),
                    extract_text("resume.pdf", pdf)["text"],
                    extract_text("resume.docx", resume.render_docx(draft))["text"],
                ]
                first, second = ("SKILLS", "PROJECTS") if candidate_type == "fresher" else ("PROJECTS", "SKILLS")
                for text in texts:
                    self.assertLess(text.index(first), text.index(second))
                    self.assertIn("Connected over SSH.", text)
                self.assertIn("- Connected over SSH.", texts[1])

    def test_project_intro_uses_two_pdf_lines_and_keeps_supporting_facts(self):
        source = (
            "PROJECTS\nDocument Search | Python, PostgreSQL\n"
            "- Built a document search interface for volunteers to find community resources.\n"
            "- Indexed uploaded documents and returned matching sections in the search results.\n"
            "- Added filters so users could narrow results by resource category.\n"
            "- Tested searches with sample documents to check that matching sections were returned.\n"
        )
        draft = resume.clean_resume({
            "projects": [{"name": "Document Search", "tech": "Python, PostgreSQL"}],
        })
        resume.ground_projects(draft, source)
        resume.format_project_bullets(draft)
        bullets = draft["projects"][0]["bullets"]
        self.assertEqual(len(bullets), 3)
        self.assertEqual(len(bullets[0].split(". ")), 2)
        pdf, _, one_page = resume.render_pdf(resume.clean_resume(draft))
        text = extract_text("resume.pdf", pdf)["text"]
        intro = text.split("- Built a document search", 1)[1].split("\n- Added filters", 1)[0]
        self.assertTrue(one_page)
        self.assertEqual(len(intro.splitlines()), 2)
        self.assertIn("Tested searches with sample documents", text)

    def test_project_features_are_rewritten_as_actions_using_only_source_details(self):
        source = (
            "PROJECTS\nAskMyResume | Python, Streamlit, Ollama\n"
            "- Upload PDF resumes and automatically extract text and structured information.\n"
            "- Ask natural language questions about the uploaded resume and receive context-aware answers.\n"
            "- Uses Retrieval-Augmented Generation (RAG) to provide accurate responses from resume content.\n"
        )
        draft = resume.clean_resume({"projects": [{
            "name": "AskMyResume", "tech": "Python, Streamlit, Ollama, Pandas",
            "bullets": ["Deployed a chatbot on AWS."],
        }]})
        resume.ground_projects(draft, source)
        resume.format_project_bullets(draft)
        bullets = draft["projects"][0]["bullets"]
        self.assertEqual([bullet.split()[0] for bullet in bullets], ["Built", "Added", "Used"])
        self.assertIn("automatically extracts text and structured information", bullets[0])
        self.assertIn("context-aware answers", bullets[1])
        self.assertIn("Retrieval-Augmented Generation (RAG)", bullets[2])
        self.assertNotIn("The project used", " ".join(bullets))
        self.assertNotIn("Tools included", " ".join(bullets))
        self.assertNotIn("AWS", " ".join(bullets))
        self.assertNotIn("Pandas", " ".join(bullets))

    def test_unstructured_projects_retain_only_their_source_evidence(self):
        source = (
            "Fictional Candidate | B.Tech AI, 2025. Built a CI Failure Triage demo with Python, FastAPI, LangGraph, and Git. "
            "Implemented retrieval of past test failures using embeddings in pgvector/PostgreSQL; "
            "wrote SQL queries to fetch test runs. Created a 40-case labeled evaluation set and recorded error types "
            "(no accuracy figure). Added pytest integration tests and trained a scikit-learn baseline for failure labels. "
            "Second project: static event website."
        )
        draft = resume.clean_resume({"projects": [
            {"name": "CI Failure Triage Demo", "tech": "Python | LangGraph | pgvector | Docker",
             "bullets": ["Improved accuracy by 40%."]},
            {"name": "Static Event Website", "tech": "Python", "bullets": ["Built it in Python."]},
        ]})
        resume.ground_projects(draft, source)
        triage, website = draft["projects"]
        self.assertEqual(triage["tech"], "Python, LangGraph, pgvector")
        self.assertIn("40-case", triage["description"])
        self.assertNotIn("40%", triage["description"])
        self.assertEqual(website["tech"], "")
        self.assertEqual(website["bullets"], [])

    def test_unstructured_projects_handle_reordered_names_without_borrowing_skills(self):
        source = (
            "Fictional Candidate | B.Tech AI, 2025. Built a FastAPI inventory endpoint using Python and SQLite; "
            "wrote SQL queries, used Git, and tested validation and missing-item cases manually with Postman. "
            "Built React search and filters for a campus-events site. "
            "No LLM, agent framework, vector database, ML training, or QA automation was used."
        )
        draft = resume.clean_resume({"projects": [
            {"name": "FastAPI Inventory Endpoint", "tech": "Python, SQLite, Postman, React"},
            {"name": "Campus-Events Search and Filters", "tech": "React | Postman | LangGraph"},
            {"name": "LangGraph AI Agent", "tech": "LangGraph"},
        ]})
        resume.ground_projects(draft, source)
        api, site = draft["projects"]
        self.assertEqual(api["tech"], "Python, SQLite, Postman")
        self.assertIn("manually with Postman", api["description"])
        self.assertNotIn("React", api["description"])
        self.assertEqual(site["tech"], "React")
        self.assertNotIn("LangGraph", site["description"])

    def test_unstructured_project_stops_at_an_unmatched_project_or_other_section(self):
        source = (
            "Built a Campus Events Site with React. Built a separate API using Django. "
            "Tested the API with Postman.\nSKILLS\nPython. Built a Search Demo with Python."
        )
        draft = resume.clean_resume({"projects": [
            {"name": "Campus Events Site", "tech": "React, Django, Postman"},
            {"name": "Search Demo", "tech": "Python"},
        ]})
        resume.ground_projects(draft, source)
        self.assertEqual(len(draft["projects"]), 1)
        self.assertEqual(draft["projects"][0]["tech"], "React")
        self.assertNotIn("Postman", draft["projects"][0]["description"])

    def test_a_skill_heading_cannot_be_used_as_a_project(self):
        draft = resume.clean_resume({"projects": [{"name": "Python", "description": "Built a service."}]})
        resume.ground_projects(draft, "SKILLS\nPython\nEDUCATION\nCompleted a degree.")
        self.assertEqual(draft["projects"], [])

    def test_full_stack_prose_recognizes_skills_and_scores_alternatives_once(self):
        jd = (
            "Preferred candidate profile\n"
            "Good knowledge of any programming languages such as PHP, Java, Python, JavaScript, or similar.\n"
            "Knowledge of databases such as MySQL, PostgreSQL,\nor MongoDB.\n"
            "Familiarity with REST APIs, MVC architecture, and object-oriented programming.\n"
            "Knowledge of Git or other version control systems.\n"
            "Key Skills\nMySQL\nPython"
        )
        source = "PROJECTS\nBuilt a Python service using mysql and Git.\nSKILLS\nOOP"
        result = resume.analyze(source, jd)
        database = "MySQL or PostgreSQL or MongoDB"
        self.assertIn(database, result["matched"])
        self.assertNotIn("MySQL", result["matched"])
        self.assertNotIn("PostgreSQL", result["missing"])
        self.assertNotIn("MongoDB", result["missing"])
        self.assertIn("Git", result["matched"])
        self.assertIn("Object-oriented programming", result["matched"])
        self.assertIn("PHP or Java or Python or JavaScript", result["matched"])
        self.assertIn("REST APIs", result["missing"])
        self.assertNotIn("PHP", result["missing"])
        evidence = next(item for item in result["evidence"] if item["skill"] == database)
        self.assertEqual((evidence["priority"], evidence["status"], evidence["matched_option"]),
                         ("preferred", "covered", "MySQL"))
        multiple = resume.analyze(source.replace("mysql", "mysql, PostgreSQL and MongoDB"), jd)
        self.assertEqual(result["keyword_score"], multiple["keyword_score"])

    def test_explicit_alternatives_do_not_merge_separate_requirements(self):
        jd = "Required skills: MySQL, PostgreSQL, or MongoDB and Git"
        result = resume.analyze("SKILLS\nPostgres", jd)
        self.assertEqual(result["matched"], ["MySQL or PostgreSQL or MongoDB"])
        self.assertEqual(result["missing"], ["Git"])
        self.assertEqual(result["keyword_score"], 50)
        self.assertEqual(result["evidence"][0]["status"], "needs_evidence")
        self.assertEqual(result["evidence"][0]["matched_option"], "PostgreSQL")

    def test_gururo_frameworks_are_one_required_group_and_notebook_is_separate(self):
        jd = (
            "Build ML pipelines using tools like Scikit-learn, TensorFlow, PyTorch.\n"
            "Must-Have Skills\n"
            "Hands-on experience with one or more ML frameworks (Scikit-learn, TensorFlow, or PyTorch).\n"
            "Experience working with Jupyter Notebooks.\n"
            "Good to Have (Optional)\n"
            "Familiarity with Docker.\n"
            "Key Skills\nScikit-learn"
        )
        group = "Scikit-learn or TensorFlow or PyTorch"
        for framework in ("sklearn", "TensorFlow", "PyTorch", "Scikit-learn, TensorFlow, PyTorch"):
            for prefix in ("", "- "):
                with self.subTest(framework=framework, prefix=prefix):
                    posting = jd.replace("Hands-on", prefix + "Hands-on").replace(
                        "Experience working", prefix + "Experience working"
                    )
                    result = resume.analyze(f"Built a model with {framework} in Jupyter Notebook.", posting)
                    self.assertEqual(result["matched"], [group, "Jupyter Notebook"])
                    self.assertEqual(result["missing"], ["Docker"])
                    self.assertEqual(result["keyword_score"], 80)
                    self.assertEqual([item["priority"] for item in result["evidence"]],
                                     ["required", "required", "preferred"])
        missing = resume.analyze("Used a Jupyter Notebook.", jd)
        self.assertEqual(missing["missing"], [group, "Docker"])

    def test_one_alternative_does_not_authorize_the_others_in_tailoring(self):
        jd = "Knowledge of databases such as MySQL, PostgreSQL, or MongoDB."
        source = "SKILLS\nMySQL"
        before = resume.analyze(source, jd)
        supported = resume.clean_resume({"skills": ["MySQL"]})
        resume.check_tailored_draft(supported, source, before)
        self.assertEqual(supported["skills"][0]["items"], ["MySQL"])
        invented = resume.clean_resume({"summary": "Deployed MongoDB for customers."})
        with self.assertRaises(ValueError):
            resume.check_tailored_draft(invented, source, before)

    def test_prose_matches_relevant_aliases_without_confusing_distinct_skills(self):
        jd = "Develop AI ML software with frontend frameworks. Experience with Java and Ubuntu."
        result = resume.analyze("PROJECTS\nBuilt a React application for machine learning.\nSKILLS\nJavaScript, Linux", jd)
        self.assertEqual(result["matched"], ["AI/ML", "Frontend frameworks"])
        self.assertEqual(result["missing"], ["Java", "Ubuntu"])

    def test_job_skills_listed_without_work_stay_unsubstantiated(self):
        results = resume.evidence_checks(SOURCE, JD)
        self.assertEqual(
            [(item["skill"], item["priority"], item["status"]) for item in results],
            [
                ("Azure Stack", "required", "needs_evidence"),
                ("Microsoft Windows Server Administration", "preferred", "needs_evidence"),
                ("Linux", "preferred", "needs_evidence"),
            ],
        )

    def test_confirmed_ubuntu_work_does_not_cover_azure_stack(self):
        source = SOURCE.replace("AWS, Azure Stack, Windows Server, Linux", "AWS")
        notes = "Launched an Ubuntu instance on AWS EC2 and tested Bedrock streaming."
        results = {item["skill"]: item for item in resume.evidence_checks(source, JD, notes)}
        self.assertEqual(results["Azure Stack"]["status"], "not_yet")
        self.assertEqual(results["Linux"]["status"], "covered")
        self.assertEqual(results["Linux"]["excerpt"], notes)
        self.assertEqual(results["Linux"]["source"], "Confirmed project notes")

    def test_bulleted_required_skills_and_planned_work(self):
        jd = "Required skills:\n- Azure Stack\n- Python\n\nPreferred skills\n- Linux"
        source = "PROJECTS\nPlan to deploy with Azure Stack.\nBuilt a Python CLI."
        results = {item["skill"]: item["status"] for item in resume.evidence_checks(source, jd)}
        self.assertEqual(results, {"Azure Stack": "needs_evidence", "Python": "covered", "Linux": "not_yet"})

    def test_unsupported_skills_are_removed_and_new_claims_are_rejected(self):
        before = resume.analyze(SOURCE, JD)
        draft = resume.clean_resume({"skills": ["AWS", "Azure Stack", "Windows Server", "Kubernetes", "React"]})
        resume.check_tailored_draft(draft, SOURCE, before)
        self.assertEqual([group["items"][0] for group in draft["skills"]], ["AWS", "React"])
        for summary in ("Deployed Azure Stack for enterprise customers.", "Improved uptime by 85%."):
            with self.subTest(summary=summary), self.assertRaises(ValueError):
                resume.check_tailored_draft(resume.clean_resume({"summary": summary}), SOURCE, before)

    def test_existing_metric_cannot_be_matched_by_suffix(self):
        before = resume.analyze(SOURCE, JD)
        valid = resume.clean_resume({"summary": "Improved UI responsiveness by 30%."})
        resume.check_tailored_draft(valid, SOURCE, before)
        invalid = resume.clean_resume({"summary": "Improved UI responsiveness by 130%."})
        with self.assertRaises(ValueError):
            resume.check_tailored_draft(invalid, SOURCE, before)
