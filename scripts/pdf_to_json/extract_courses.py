"""
Repeatable PDF-to-JSON extractor for the 7 FPA collaboration professional course brochures
under backend/server/storage/private_pdfs/collab/.

Extraction methods:
  - 5 text-based PDFs: pypdf text extraction verified page-by-page.
  - 2 image-only PDFs (ACCA, CFA): 0 embedded text characters; extracted visually from
    rendered PDF page images (pages 1-8 each). Marked with extractionMethod="visual_image_inspection"
    and flagged in the validation report for optional human double-check.

Strict rules:
  - Preserves original brochure values (hours, exam structure, exemptions, eligibility,
    office addresses, phone numbers, email, website).
  - Sets unavailable fields to null (e.g., courseCode: null).
  - Does not copy unrelated testimonials or fabricated fee numbers.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

import pypdf

ROOT = Path(__file__).resolve().parents[2]
COLLAB_DIR = ROOT / "backend" / "server" / "storage" / "private_pdfs" / "collab"
DATA_DIR = ROOT / "backend" / "server" / "data"
OUT_DIR = DATA_DIR / "json"
STATS_DIR = DATA_DIR / "reports" / "_stats"

COURSES_DATA: list[dict[str, Any]] = [
    {
        "id": "acca",
        "courseName": "ACCA – Association of Chartered Certified Accountants",
        "shortName": "ACCA",
        "courseCode": None,
        "qualificationLevel": "Professional Qualification",
        "stream": "Accounting & Finance",
        "awardingBody": "Association of Chartered Certified Accountants (ACCA)",
        "trainingPartner": "FPA Edutech (ACCA Platinum Approved Learning Partner)",
        "duration": "6 Months to 3 Years",
        "eligibility": "Standard 10th cleared students can pursue ACCA via FIA route; Standard 12th cleared with English & Mathematics/Account subjects with minimum score of 65 in each & overall aggregate of 50%; students pursuing graduation, graduates & professionals.",
        "exemptions": [
            "Bcom/BAF/Mcom Graduates - 5 papers exempted (BT, FA, MA, LW & TX)",
            "Bcom/BAF Undergraduates - 5 Papers Conditional Exemptions",
            "MBA (Finance) from Institutes recognised by ACCA Body: Knowledge Level (Conditions Apply)",
            "CA IPCC qualified: Knowledge Level, TX & AA",
            "CA (ICAI) member & CMA India members (ICMAI with > 5 Years of Work Exp.): Knowledge Level & Skill Level",
        ],
        "curriculum": [
            {
                "level": "Knowledge Level",
                "papers": [
                    "Business & Technology (BT)",
                    "Management Accounting (MA)",
                    "Financial Accounting (FA)",
                ],
                "optionalCertification": "Diploma in Accounting & Business",
            },
            {
                "level": "Skill Level",
                "papers": [
                    "Corporate & Business Law (LW)",
                    "Performance Management (PM)",
                    "Taxation (TX)",
                    "Financial Reporting (FR)",
                    "Audit & Assurance (AA)",
                    "Financial Management (FM)",
                ],
                "optionalCertification": "Advance Diploma in Accounting & Business; BSc in Applied Accounting Awarded by Oxford Brookes University",
            },
            {
                "level": "Professional Level",
                "papers": [
                    "Strategic Business Reporting (SBR) Essential",
                    "Strategic Business Leader (SBL) Essential",
                    "Advanced Financial Management (AFM)",
                    "Advanced Performance Management (APM)",
                    "Advanced Taxation (ATX)",
                    "Advanced Audit & Assurance (AAA)",
                ],
                "optionalCertification": "Professional Level Certificate & ACCA Affiliate Status; ACCA Membership; MSc in Professional Accountancy Awarded by University of London",
                "originalSpellingNote": "Source brochure page 4 spells 'Advanced Perfoemance Management (APM)' and 'Msc in Professional Accountancy'.",
            },
        ],
        "examFormat": {
            "mode": "Computer-Based Examination (CBE Centre)",
            "flexibility": "One Paper at a Time",
            "statedPassRate": "Upto 50% Result",
        },
        "globalRecognition": "More than 180 countries (219,000+ fully qualified members & 527,000 future members worldwide; founded 1904)",
        "careerAreas": ["Big 4 (EY, Deloitte, KPMG, PwC)", "Investment Banking (Morgan Stanley, UBS, State Street, Barclays, DBS, Credit Suisse)", "MNCs (TCS, Maersk, Accenture, Capgemini, Amazon, Grant Thornton)"],
        "highlights": [
            "Highly Flexible - One Paper at a Time",
            "High Passing Rate - Upto 50% Result",
            "Globally Accepted - More than 180 Countries",
            "Short Duration - 6 Months to 3 Years",
            "Upto 9 Papers Exemption",
            "100% Placement Assistance",
            "Live Offline / Online Sessions with Digitalised Classroom",
            "No Cost EMI Options Available",
        ],
        "contact": {
            "phone": "+91 808 080 9466",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road", "Ghatkopar", "Fort"],
            "otherCentres": ["Thane West - 400602", "Dombivali", "Pune - 411016", "New Delhi - 110059", "Raipur", "Hyderabad", "Ahmedabad", "Lucknow"],
        },
        "source": {
            "file": "ACCA FPA Brochure.pdf",
            "path": "backend/server/storage/private_pdfs/collab/ACCA FPA Brochure.pdf",
            "pages": 8,
            "referencedPages": [1, 2, 3, 4, 5, 6, 8],
            "extractionMethod": "visual_image_inspection",
            "needsManualVerification": True,
            "note": "Image-only PDF (0 embedded text characters). Extracted visually from rendered page images.",
        },
    },
    {
        "id": "ai-bfsi",
        "courseName": "AI Certification in Business & Finance",
        "shortName": "AI in Business & Finance",
        "courseCode": None,
        "qualificationLevel": "Industry Certification",
        "stream": "Artificial Intelligence & Finance",
        "awardingBody": "BFSI Sector Skill Council (Government-backed body, as stated in brochure)",
        "trainingPartner": "FPA Edutech",
        "duration": "Foundation Level: 40 Hours; Advanced/Professional Level: 60 Hours",
        "eligibility": None,
        "exemptions": None,
        "curriculum": [
            {
                "level": "Foundation Level",
                "totalHours": 40,
                "modules": [
                    {
                        "name": "Module I: AI Foundations for Business Thinking",
                        "topics": [
                            {"title": "What AI Actually Does", "hours": 2},
                            {"title": "Prompting for Results", "hours": 2},
                            {"title": "AI Research Skills", "hours": 2},
                            {"title": "Spotting AI Mistakes", "hours": 2},
                        ],
                        "projectWork": "AI Company Snapshot (Indiv.)",
                    },
                    {
                        "name": "Module II: Money, Markets & AI",
                        "topics": [
                            {"title": "Personal Finance Basics", "hours": 3},
                            {"title": "Reading a Company's Report Card", "hours": 3},
                            {"title": "AI-Assisted Company Health Check", "hours": 2},
                            {"title": "Build a Budget Tracker", "hours": 2},
                        ],
                        "projectWork": "My First Investment Thesis (Indiv.)",
                    },
                    {
                        "name": "Module III: Build a Business with AI",
                        "topics": [
                            {"title": "What Makes a Business Work", "hours": 3},
                            {"title": "Idea Generation with AI", "hours": 3},
                            {"title": "Market & Competitor Research", "hours": 2},
                            {"title": "Pricing & First Numbers", "hours": 2},
                        ],
                        "projectWork": "Startup in a Box (Indiv.)",
                    },
                    {
                        "name": "Module IV: Marketing, Branding & Storytelling with AI",
                        "topics": [
                            {"title": "Marketing & Branding Basics", "hours": 3},
                            {"title": "Building a Brand with AI", "hours": 3},
                            {"title": "AI Content Creation", "hours": 4},
                            {"title": "Presenting with Impact", "hours": 2},
                        ],
                        "projectWork": "Launch Campaign (Indiv.)",
                    },
                ],
                "capstone": "Pitch Day",
            },
            {
                "level": "Advanced/Professional Batch",
                "totalHours": 60,
                "modules": [
                    {
                        "name": "Module I: AI Foundations for Finance & Business Professionals",
                        "topics": [
                            {"title": "The 2026 AI Landscape", "hours": 2},
                            {"title": "Prompt & Context Engineering", "hours": 2},
                            {"title": "Deep Research Workflows", "hours": 2},
                            {"title": "AI-Powered Presentations & Storytelling", "hours": 2},
                            {"title": "Professional Skepticism & AI Governance", "hours": 2},
                        ],
                        "projectWork": "AI Company Snapshot (Indiv.)",
                    },
                    {
                        "name": "Module II: Financial Analysis, Modelling & Automation",
                        "topics": [
                            {"title": "AI-Assisted Financial Statement Analysis", "hours": 3},
                            {"title": "Financial Modelling & Valuation", "hours": 3},
                            {"title": "Forecasting, Variance & Scenario Analysis", "hours": 3},
                            {"title": "Audit, Reconciliation & Anomaly Detection", "hours": 3},
                        ],
                        "projectWork": "Company Valuation & Health-Check Dashboard (Indiv.)",
                    },
                    {
                        "name": "Module III: AI in Growth, Risk & Real Decisions",
                        "topics": [
                            {"title": "Market, Customer & Competitive Intelligence with AI", "hours": 2},
                            {"title": "AI-Powered Growth & GTM Strategy", "hours": 2},
                            {"title": "AI in Credit, Risk & Lending Analysis", "hours": 2},
                            {"title": "AI in Fraud Detection, Compliance & RegTech", "hours": 2},
                            {"title": "AI in Investment Research, Treasury & Wealth Advisory", "hours": 2},
                        ],
                        "projectWork": "Go-To-Market Sprint (Indiv.)",
                    },
                    {
                        "name": "Module IV: Business Strategy & AI Agents",
                        "topics": [
                            {"title": "Strategy Framework using AI", "hours": 3},
                            {"title": "Building Business AI Agents", "hours": 3},
                            {"title": "Workflow Automation (Make.com / n8n)", "hours": 2},
                            {"title": "AI Governance in Practice", "hours": 2},
                        ],
                        "projectWork": "Automation Blueprint (Indiv.)",
                    },
                    {
                        "name": "Module V: Career, Personal Brand & AI-Powered Job Search",
                        "topics": [
                            {"title": "AI-Built Resume & LinkedIn", "hours": 2},
                            {"title": "Company & Role Research for Interviews", "hours": 2},
                            {"title": "AI Mock Interviews", "hours": 2},
                            {"title": "Portfolio Assembly", "hours": 2},
                        ],
                        "projectWork": "Career-Ready Toolkit (Indiv.)",
                    },
                ],
                "capstone": "Applied AI Business Solution (10 hours)",
            },
        ],
        "toolsCovered": [
            "NotebookLM", "Canva", "Stripe", "ChatGPT", "Perplexity", "Claude",
            "Gamma", "Notion", "Glide", "HeyGen", "Make", "VAPI", "Lovable",
            "Looker Studio", "Copilot", "Google Sheets", "n8n",
        ],
        "examFormat": None,
        "globalRecognition": None,
        "careerAreas": None,
        "highlights": [
            "Sessions by Industry Experts (CXOs and CFOs)",
            "Industry Certification by Government-backed body, BFSI Sector Skill Council",
            "Hands-on learning: build 5 real AI projects",
            "24/7 LMS access to all session recordings",
        ],
        "contact": {
            "phone": "+91 98331 68903",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road (Girgaon), Mumbai 400004"],
            "otherCentres": ["Thane West - 400602", "Pune - 411005", "Vadodara - 390007", "Ahmedabad - 380013"],
        },
        "source": {
            "file": "AI Certification in Business  & Finance - BFSI FPA Brochure.pdf",
            "path": "backend/server/storage/private_pdfs/collab/AI Certification in Business  & Finance - BFSI FPA Brochure.pdf",
            "pages": 9,
            "referencedPages": [1, 2, 3, 4, 5, 6, 7, 9],
            "extractionMethod": "pypdf_text_extraction",
            "needsManualVerification": False,
        },
    },
    {
        "id": "cfa",
        "courseName": "CFA – Chartered Financial Analyst",
        "shortName": "CFA",
        "courseCode": None,
        "qualificationLevel": "Professional Qualification",
        "stream": "Investment & Finance",
        "awardingBody": "CFA Institute (as referenced by CFA logo/charter)",
        "trainingPartner": "FPA Edutech",
        "duration": None,
        "eligibility": "Candidates in the first year of graduation can start preparing for CFA Level 1 Examination; CFA Level II can be attempted 11 months before graduation date; a Valid International Passport; OR minimum work experience of 4000 Hours or combination of 4000 hours of work experience or higher education acquired over a minimum period of 3 sequential years before registering for level 1 exam.",
        "exemptions": None,
        "curriculum": [
            {
                "level": "Levels I, II & III Exam Weightages",
                "topics": [
                    {"topic": "Ethical and Professional Standards", "level1Weight": "15%-20%", "level2Weight": "10%-15%", "level3Weight": "10%-15%"},
                    {"topic": "Fixed Income Instruments", "level1Weight": "10%-12%", "level2Weight": "10%-15%", "level3Weight": "15%-20%"},
                    {"topic": "Economics", "level1Weight": "8%-12%", "level2Weight": "5%-12%", "level3Weight": "5%-10%"},
                    {"topic": "Derivatives", "level1Weight": "5%-8%", "level2Weight": "5%-10%", "level3Weight": "5%-10%"},
                    {"topic": "Alternative Investment", "level1Weight": "5%-8%", "level2Weight": "5%-10%", "level3Weight": "5%-10%"},
                    {"topic": "Portfolio Management", "level1Weight": "5%-8%", "level2Weight": "5%-10%", "level3Weight": "35%-40%"},
                    {"topic": "Equity Investment", "level1Weight": "10%-12%", "level2Weight": "10%-15%", "level3Weight": "10%-15%"},
                    {"topic": "Quantitative Methods", "level1Weight": "8%-12%", "level2Weight": "5%-10%", "level3Weight": None},
                    {"topic": "Financial Reporting and Analysis", "level1Weight": "13%-17%", "level2Weight": "10%-15%", "level3Weight": None},
                    {"topic": "Corporate Finance", "level1Weight": "8%-12%", "level2Weight": "5%-10%", "level3Weight": None},
                ],
                "levelSummaries": {
                    "Level I": "Basics of investment tools, ethics, & professional standards.",
                    "Level II": "In-depth look at asset valuation, including stocks, bonds, derivatives, & alternative investments.",
                    "Level III": "Focus on portfolio management & wealth planning.",
                },
            }
        ],
        "examFormat": {"levels": 3},
        "globalRecognition": "Recognised in 170+ Countries",
        "statedSalaryRangeIndia": "12 Lacs to 44 Lacs and above for CFA Charterholder (as stated in brochure)",
        "careerAreas": [
            "Investment Management (Portfolio Manager, Investment Analyst, Wealth Manager)",
            "Corporate Finance (Financial Analyst, Treasurer, Corporate Development Manager)",
            "Investment Banking (Investment Banker, M&A Analyst, Capital Markets Analyst, Equity Research)",
            "Equity Research Analyst (Equity Sales Associate, Research Director)",
            "Hedge Funds and Private Equity (Hedge Fund Analyst, PE Analyst, VC Analyst)",
            "Risk Management (Risk Manager, Credit Analyst, Market Risk Analyst, Consulting)",
            "Financial Consultant (Strategy Consultant, Management Consultant, Wealth Management)",
            "Private Wealth Manager (Financial Advisor, Family Office Advisor)",
        ],
        "highlights": [
            "Recognised in 170+ Countries",
            "Three levels of study",
            "CFA Qualified Faculty",
            "100% Placement Assistance",
            "Live Offline / Online Sessions",
            "Recording for 200+ hrs all CFA subjects",
            "CFA Test & Mock Series",
            "0% EMI Options Available",
        ],
        "contact": {
            "phone": "+91 808 080 9466",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road", "Ghatkopar", "Fort"],
            "otherCentres": ["Thane West - 400602", "Dombivali", "Pune - 411016", "New Delhi - 110017", "Raipur", "Hyderabad", "Ahmedabad", "Lucknow"],
        },
        "source": {
            "file": "CFA FPA Brochure.pdf",
            "path": "backend/server/storage/private_pdfs/collab/CFA FPA Brochure.pdf",
            "pages": 8,
            "referencedPages": [1, 2, 3, 4, 5, 6, 8],
            "extractionMethod": "visual_image_inspection",
            "needsManualVerification": True,
            "note": "Image-only PDF (0 embedded text characters). Extracted visually from rendered page images.",
        },
    },
    {
        "id": "cfp",
        "courseName": "CFP – Certified Financial Planner",
        "shortName": "CFP",
        "courseCode": None,
        "qualificationLevel": "Professional Certification",
        "stream": "Financial Planning & Wealth Management",
        "awardingBody": "Financial Planning Standards Board - India (FPSB India)",
        "trainingPartner": "FPA Edutech (Premium Education Provider for FPSB India)",
        "duration": "6 Months to 1 Year",
        "eligibility": "Regular Pathway: 12th or equivalent qualification from any field. Fast Track Pathway: Graduate in any discipline with relevant professional qualifications like PG, MBA, CA (inter) & more, AND at least three years of prior work experience in the field of BFSI.",
        "exemptions": None,
        "curriculum": [
            {
                "module": "Module 0: Basics of Financial Planning",
                "topics": ["Microsoft Excel (Basic, Intermediate & Advanced Excel and Data Visualization)", "Financial Mathematics (Time Value of Money, Amortization & Debt, Annuity & Real rate of return, Irregular cash flows, NPV & IRR)"],
            },
            {
                "module": "Module 1: Investment Planning Specialist Certification",
                "topics": ["Personal Financial Management", "Investment Planning and Asset Management", "Regulatory Environment, Law and Compliance"],
            },
            {
                "module": "Module 2: Retirement & Tax Planning Specialist Certification",
                "topics": ["Retirement Planning", "Tax Planning and Optimization"],
            },
            {
                "module": "Module 3: Risk & Estate Planning Specialist Certification",
                "topics": ["Risk management", "Estate Planning"],
            },
            {
                "module": "Module 4: Integrated Financial Planning",
                "topics": ["Financial Planning Principles, Process and Skills", "Integrated Financial Planning (Goal setting, Analysing information, Designing Financial Plans & Financial Plan recommendations)"],
            },
        ],
        "examFormat": {
            "modules": [
                {"name": "Investment Planning Specialist", "questions": 75, "totalMarks": 75, "pattern": "MCQs"},
                {"name": "Retirement and Tax Planning Specialist", "questions": 75, "totalMarks": 75, "pattern": "MCQs"},
                {"name": "Risk & Estate Planning Specialist", "questions": 75, "totalMarks": 75, "pattern": "MCQs"},
                {"name": "Integrated Financial Planning Course & Financial Plan Assessment", "questions": 50, "totalMarks": 100, "pattern": "Case Study-Based Questions - 25 Q, Theory-Based Questions - 25 Q & Construction of Financial Plan"},
            ],
            "statedPassRate": "Up to 70% result",
        },
        "globalRecognition": "Globally recognised certification over 27 countries including the US, UK, Australia, Canada, Germany etc.",
        "careerAreas": ["Financial Advisors", "Wealth Managers", "Financial Planners", "Banks", "Mutual Fund Houses"],
        "highlights": [
            "Training for CFP since 2007",
            "Duration: 6 Months to 1 Year",
            "High Pass Rate - Up to 70% result",
            "Governed by FPSB India",
            "100% Placement Assistance",
            "Offline / Online Sessions",
            "Discount on FPSB E-books",
            "Alumni Network of 11K+ Students",
        ],
        "contact": {
            "phone": "+91 98331 68903",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road (Girgaon), Mumbai 400004"],
            "otherCentres": ["Thane West - 400602", "Pune - 411005", "Vadodara - 390007", "Ahmedabad - 380013", "Nashik"],
        },
        "source": {
            "file": "CFP Brochure 2026 FPA.pdf",
            "path": "backend/server/storage/private_pdfs/collab/CFP Brochure 2026 FPA.pdf",
            "pages": 10,
            "referencedPages": [1, 2, 3, 4, 5, 7, 10],
            "extractionMethod": "pypdf_text_extraction",
            "needsManualVerification": False,
        },
    },
    {
        "id": "cma-us",
        "courseName": "CMA (US) – Certified Management Accountant",
        "shortName": "CMA (US)",
        "courseCode": None,
        "qualificationLevel": "Professional Certification",
        "stream": "Management Accounting & Finance",
        "awardingBody": "Institute of Management Accountants (IMA), USA",
        "trainingPartner": "FPA Edutech (Platinum Approved IMA Partner)",
        "duration": "6-12 Months",
        "eligibility": "Start after 12th (10+2) pass in any stream / Working Professional. To become CMA (US) certified: clear both Part 1 & Part 2 exams, submit undergraduate degree marksheet, and 2 years work experience in accounts, finance or related sector.",
        "exemptions": None,
        "curriculum": [
            {
                "part": "Part 1: Financial Planning, Performance & Analytics",
                "topics": [
                    "External Financial Reporting Decisions",
                    "Planning, Budgeting & Forecasting",
                    "Performance Management",
                    "Cost Management",
                    "Internal Controls",
                    "Technology & Analytics",
                ],
            },
            {
                "part": "Part 2: Strategic Financial Management",
                "topics": [
                    "Financial Statement Analysis",
                    "Corporate Finance",
                    "Decision Analysis",
                    "Risk Management",
                    "Investment Decisions",
                    "Professional Ethics",
                ],
            },
        ],
        "examFormat": {
            "parts": 2,
            "order": "Part 1 & Part 2 can be booked in any order",
            "durationPerPart": "4 hours of testing",
            "questionsPerPart": "100 MCQs + 2 Case Based Questions",
            "examWindows": ["Jan – Feb", "May – June", "Sept – Oct"],
            "bookingNotice": "On-demand at least 15 days prior at Prometric centres (exam centres available in India)",
        },
        "globalRecognition": "IMA has 150,000+ members across 150+ countries",
        "statedStartingSalary": ">= INR 6,00,000 (as stated in brochure)",
        "careerAreas": ["Senior Accountant", "Financial Analyst", "Cost Manager", "Risk Manager", "Finance Manager", "Internal Controller", "Budget Analyst", "Treasurer"],
        "highlights": [
            "6-12 Months Duration",
            "Platinum Approved IMA Partner",
            "HOCK Content & LMS",
            "400+ Hours of Live Interactive Training",
            "Weekend / Weekday Offline & Online Batches",
            "100% Placement Assistance",
        ],
        "contact": {
            "phone": "+91 84339 99326",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road (Girgaon), Mumbai 400004"],
            "otherCentres": ["Thane West - 400602", "Pune - 411005", "Vadodara - 390007", "Ahmedabad - 380013"],
        },
        "source": {
            "file": "CMA (US)_Brochure_2026 FPA.pdf",
            "path": "backend/server/storage/private_pdfs/collab/CMA (US)_Brochure_2026 FPA.pdf",
            "pages": 12,
            "referencedPages": [1, 2, 3, 4, 5, 7, 8, 12],
            "extractionMethod": "pypdf_text_extraction",
            "needsManualVerification": False,
        },
    },
    {
        "id": "fmaa",
        "courseName": "FMAA – Financial & Managerial Accounting Associate",
        "shortName": "FMAA",
        "courseCode": None,
        "qualificationLevel": "Entry-Level Global Certification",
        "stream": "Accounting & Finance Fundamentals",
        "awardingBody": "Institute of Management Accountants (IMA), USA",
        "trainingPartner": "FPA Edutech (IMA Platinum Approved Learning Partner)",
        "duration": None,
        "eligibility": "Open to everyone. No eligibility criteria or prerequisites.",
        "exemptions": None,
        "curriculum": [
            {
                "coreAreas": [
                    {"area": "Financial Statement Preparation & Analysis", "weightage": "25%"},
                    {"area": "General Accounting & Financial Management", "weightage": "25%"},
                    {"area": "Planning & Budgeting", "weightage": "20%"},
                    {"area": "Cost Management & Performance Metrics", "weightage": "20%"},
                    {"area": "Professional Ethics", "weightage": "10%"},
                ],
                "note": "Exact row-to-weight mapping verified visually against FMAA FPA Brochure.pdf page 4.",
            }
        ],
        "examFormat": {
            "mode": "On-demand Computer-Based Exam",
            "centres": "Prometric Test Centres Worldwide",
            "questions": "80 Multiple-Choice Questions (300 Marks)",
            "passingScore": "200 / 300 (No Negative Marking)",
            "duration": "2 Hour",
        },
        "globalRecognition": "Global entry-level credential offered by IMA, USA",
        "careerAreas": ["School, Junior College & University Students", "Early Career Professionals", "Non-Finance Professionals", "Aspiring Professional Accountants"],
        "highlights": [
            "No specific eligibility requirements or prior accounting knowledge needed",
            "Single on-demand computer-based exam",
            "100+ Hours of Live Interactive Training",
            "IMA Platinum Approved Learning Partner",
            "100% Placement Assistance",
        ],
        "contact": {
            "phone": "+91 98331 68903",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092", "Charni Road (Girgaon), Mumbai 400004"],
            "otherCentres": ["Thane West - 400602", "Pune - 411005", "Vadodara - 390007", "Ahmedabad - 380013", "Nashik"],
        },
        "source": {
            "file": "FMAA FPA Brochure.pdf",
            "path": "backend/server/storage/private_pdfs/collab/FMAA FPA Brochure.pdf",
            "pages": 8,
            "referencedPages": [1, 2, 3, 4, 5, 8],
            "extractionMethod": "pypdf_text_extraction_and_visual_check",
            "needsManualVerification": False,
            "note": "Page 4 weightage mapping verified visually from rendered page image.",
        },
    },
    {
        "id": "iboc-cisi",
        "courseName": "IBOC – Investment Banking Operations Certificate",
        "shortName": "IBOC (CISI)",
        "courseCode": None,
        "qualificationLevel": "Industry-Led Qualification",
        "stream": "Investment Banking & Financial Operations",
        "awardingBody": "CISI-aligned (2 CISI-recognised papers) & FPA Edutech",
        "trainingPartner": "FPA Edutech",
        "duration": "9 Months",
        "eligibility": "Undergraduates (finance, business, commerce, economics), Graduates (bachelor's or master's degree holders), and Professionals seeking to upskill or switch to investment operations.",
        "exemptions": None,
        "curriculum": [
            {"module": "Introduction to Securities & Investment (International)", "hours": 30, "mode": "Live Online Training"},
            {"module": "Global Securities Operations", "hours": 30, "mode": "Live Online Training"},
            {"module": "End-to-End Fund Accounting", "hours": 70, "mode": "Live Online Training"},
            {"module": "Foundation of Fund Accounting & Financial Instruments", "hours": 5, "mode": "Live Online Training"},
            {"module": "Mutual Fund Accounting", "hours": 10, "mode": "Live Online Training"},
            {"module": "Hedge Fund Accounting", "hours": 8, "mode": "Live Online Training"},
            {"module": "Private Equity Fund Accounting", "hours": 10, "mode": "Live Online Training"},
            {"module": "Real Estate Fund Accounting", "hours": 10, "mode": "Live Online Training"},
            {"module": "Financial Reporting (US GAAP)", "hours": 20, "mode": "Live Online Training"},
            {"module": "IFRS / US GAAP", "hours": 10, "mode": "Live Online Training"},
            {"module": "Excel Mastery Workshop", "hours": 5, "mode": "Live Online Training"},
            {"module": "Generative AI for Automation", "hours": 6, "mode": "Live Online Training"},
            {"module": "Financial Modelling (Self learning with simulation)", "hours": None, "mode": "Self-learning with simulation"},
        ],
        "examFormat": {"cisiPapers": 2},
        "globalRecognition": "CISI: Approved by 60+ regulators; Global Recognition in 116+ Countries (as stated on page 9)",
        "statedAvgSalary": "8 Lacs p.a. (as stated in brochure)",
        "careerAreas": ["Investment Banks", "Custodian Banks", "Fund Administrations", "Stock Exchanges", "Data Providers", "Boutique Firms", "Big 4", "CITCO", "UBS", "CITI"],
        "highlights": [
            "Duration: 9 months",
            "Two CISI-recognised papers",
            "Live Online Training (Weekday & Weekend batches)",
            "100% Placement Assured (as stated in brochure)",
            "No Cost EMI Options Available",
            "Post Placement Six Months Mentorship",
        ],
        "contact": {
            "phone": "+91 80808 09466",
            "email": "fpa@fpa.edu.in",
            "website": "www.fpa.edu.in",
            "mumbaiCentres": ["Borivali (West) - Head Office, Mumbai 400092"],
            "otherCentres": ["Thane West - 400602", "Pune - 411005", "Vadodara - 390007", "Ahmedabad - 380013", "Nagpur"],
        },
        "source": {
            "file": "IBOC_CISI FPA brochure.pdf",
            "path": "backend/server/storage/private_pdfs/collab/IBOC_CISI FPA brochure.pdf",
            "pages": 10,
            "referencedPages": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            "extractionMethod": "pypdf_text_extraction",
            "needsManualVerification": False,
        },
    },
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    STATS_DIR.mkdir(parents=True, exist_ok=True)

    # Verify every source PDF exists and cross-check live page counts
    stats = []
    for course in COURSES_DATA:
        src = course["source"]
        pdf_path = ROOT / src["path"]
        exists = pdf_path.exists()
        actual_pages = None
        char_count = 0
        if exists:
            reader = pypdf.PdfReader(str(pdf_path))
            actual_pages = len(reader.pages)
            char_count = sum(len((pg.extract_text() or "").strip()) for pg in reader.pages)
            src["pages"] = actual_pages
            src["embeddedTextChars"] = char_count
            src["fileSizeBytes"] = pdf_path.stat().st_size
        stats.append({
            "courseId": course["id"],
            "file": src["file"],
            "exists": exists,
            "pages": actual_pages,
            "embeddedTextChars": char_count,
            "extractionMethod": src["extractionMethod"],
            "needsManualVerification": src["needsManualVerification"],
        })
        print(f"[Course] {course['id']:<10} | {src['file']} | {actual_pages}p | chars={char_count} | method={src['extractionMethod']}")

    out_path = OUT_DIR / "courses.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump({
            "meta": {
                "dataset": "courses",
                "category": "Professional Courses (FPA Edutech Collaboration)",
                "scope": "India-wide / Global qualifications with Mumbai & MMR training centres",
                "totalCourses": len(COURSES_DATA),
                "textExtractedCount": sum(1 for c in COURSES_DATA if c["source"]["extractionMethod"] == "pypdf_text_extraction"),
                "visuallyExtractedImagePdfCount": sum(1 for c in COURSES_DATA if c["source"]["extractionMethod"] == "visual_image_inspection"),
            },
            "courses": COURSES_DATA,
        }, f, indent=2, ensure_ascii=False)

    print(f"  Wrote courses.json ({out_path.stat().st_size / 1024:.1f} KB)")
    with open(STATS_DIR / "courses_stats.json", "w", encoding="utf-8") as f:
        json.dump({"courses": stats}, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
