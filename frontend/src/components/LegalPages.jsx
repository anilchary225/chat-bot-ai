import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Bot,
  FileText,
  HelpCircle,
  Instagram,
  Lock,
  Mail,
  Map as MapIcon,
  MessageSquare,
  Scale,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";

const COMPANY_TABS = [
  { href: "/docs", label: "Documentation", key: "docs", Icon: BookOpen },
  { href: "/privacy", label: "Privacy Policy", key: "privacy", Icon: ShieldCheck },
  { href: "/terms", label: "Terms of Service", key: "terms", Icon: Scale },
  { href: "/data-deletion", label: "Data Deletion", key: "deletion", Icon: Trash2 },
  { href: "/sitemap", label: "Sitemap", key: "sitemap", Icon: MapIcon },
];

export const LEGAL_DOCS = {
  privacy: {
    eyebrow: "COMPANY & LEGAL · VERSION 2.0",
    title: "Privacy Policy",
    updated: "Version 2.0 · Effective from 16 December 2026",
    intro:
      "This Privacy Policy explains how Zenoxi (“Zenoxi”, “we”, “us”, “our”) collects, uses, stores, shares, and protects personal data when you access our website, workspace dashboard, AI Chatbot, Website AI Chatbots (embeddable widgets and lead CRM), Resume Builder & ATS Optimizer, Job Tracker, and WhatsApp or Instagram integrations. This Policy forms part of our Terms of Service and is published in accordance with applicable data-protection law, including India’s Digital Personal Data Protection Act, 2023 (DPDP Act).",
    sections: [
      {
        title: "Who This Policy Applies To & Data Roles",
        bullets: [
          { label: "1.1 Personal Users.", text: "When you use Zenoxi directly for your own chats, resumes, or job tracking, Zenoxi acts as the data fiduciary / controller of your account and workspace data." },
          { label: "1.2 Website Chatbot Customers.", text: "When you embed a Zenoxi Website AI Chatbot on your own site and collect visitor conversations or leads, you act as the controller of your visitors’ data and Zenoxi processes that data on your behalf." },
          { label: "1.3 Consent & Notice.", text: "By creating an account or using Zenoxi, you acknowledge this Privacy Policy and consent to the processing described below." },
        ],
      },
      {
        title: "Information We Collect From You",
        bullets: [
          { label: "2.1 Account & Profile Details.", text: "Your email address, display name, workspace handle/role, and—if you use “Continue with Google”—your Google account ID and profile picture. Custom profile photos uploaded in the dashboard are stored locally in your browser." },
          { label: "2.2 Conversations & Prompts.", text: "Messages you send to AI Chatbot and its replies across the web app, WhatsApp, and Instagram (/web continuity)." },
          { label: "2.3 Messaging App Identifiers.", text: "If you message Zenoxi on WhatsApp, your phone number; on Instagram, your Instagram-scoped user ID—used solely to reply and keep threads in sync." },
          { label: "2.4 Uploaded Documents & Knowledge.", text: "Text extracted from PDF, Word, or text files you attach to chats, as well as website URLs, FAQs, and notes added to train your Website AI Chatbots." },
          { label: "2.5 Website Bot Visitor Leads.", text: "Names, emails, phone numbers, and inquiry messages submitted by visitors through your embedded Website AI Chatbot." },
          { label: "2.6 Resume & Job Description Inputs.", text: "Resumes and job descriptions submitted to the ATS Match & Tailoring tool or Guided Resume Builder are processed to generate your tailored output and A4 preview; local drafts remain in your browser unless explicitly saved." },
          { label: "2.7 Technical & Preference Data.", text: "Authentication session tokens, theme selection (light/dark), sidebar preferences, and optional BYOK keys stored in your browser’s local storage. We do not use advertising cookies or cross-site trackers." },
        ],
      },
      {
        title: "How We Use Your Information",
        bullets: [
          { label: "3.1 Authentication & Access.", text: "To sign you in securely via one-time email verification codes or Google Sign-In and protect your workspace." },
          { label: "3.2 Delivering AI & Workspace Features.", text: "To generate AI replies, index your chatbot knowledge base, capture and export leads, score and tailor resumes, and sync chats across web, WhatsApp, and Instagram." },
          { label: "3.3 Reliability & Security.", text: "To monitor uptime, prevent abuse or rate-limit evasion, debug errors, and enforce our Terms of Service." },
          { label: "3.4 Service Communications.", text: "To send essential transactional notices, sign-in codes, security alerts, and product updates." },
        ],
        note: "We never sell your personal data, and we do not use your conversations, resumes, or leads for third-party advertising.",
      },
      {
        title: "Third-Party Infrastructure & Sub-Processors",
        bullets: [
          { label: "4.1 AI Model Providers & BYOK.", text: "Zenoxi Managed routing (via OpenRouter) or your own BYOK providers (OpenAI, Google Gemini, Anthropic, OpenRouter, or custom endpoints) receive your prompt and relevant document context to generate replies." },
          { label: "4.2 Web Search Providers.", text: "Tavily and search providers receive only your query when live web search is enabled." },
          { label: "4.3 Messaging Platforms.", text: "Meta (WhatsApp & Instagram) delivers messages between you and Zenoxi when you interact on those channels." },
          { label: "4.4 Identity, Email & Hosting.", text: "Google (for Google Sign-In), Brevo (for one-time sign-in code emails), and MongoDB Atlas, Render, and Vercel (for encrypted database storage and application hosting)." },
        ],
      },
      {
        title: "How Long We Keep Your Data",
        bullets: [
          { label: "5.1 Chats & Knowledge Bases.", text: "Saved conversations, uploaded document extracts, and Website AI Chatbot configurations are retained until you delete them or close your account." },
          { label: "5.2 Sign-In Codes & Sessions.", text: "One-time email verification codes expire after 10 minutes; session tokens expire after 30 days." },
          { label: "5.3 Account Deletion.", text: "When you request full account deletion, we permanently erase your account, chats, files, and messaging links within 30 days." },
        ],
      },
      {
        title: "Security Safeguards",
        paragraphs: [
          "All traffic is encrypted in transit over HTTPS. Sign-in codes and session tokens are stored only as cryptographic hashes, and incoming Meta webhooks are verified using HMAC signatures. While no online service can guarantee absolute security, we apply industry-standard safeguards and advise against sharing passwords, payment card numbers, or government IDs in chat prompts.",
        ],
      },
      {
        title: "Your Privacy Rights & Choices",
        bullets: [
          { label: "7.1 Access & Portability.", text: "Export your workspace preferences, saved drafts, or captured leads (Excel/JSON) directly from the dashboard, or email us for a copy of your data." },
          { label: "7.2 Correction & Deletion.", text: "Delete individual chats, agents, or resumes anytime in the dashboard, or request full account deletion." },
          { label: "7.3 Channel Opt-Out.", text: "Stop using Zenoxi on WhatsApp or Instagram at any time simply by ceasing to message it." },
        ],
        link: { href: "/data-deletion", label: "See step-by-step Data Deletion instructions" },
      },
      {
        title: "Children’s Privacy",
        paragraphs: [
          "Zenoxi is not directed to children under 18 years of age (or the minimum age required for digital consent in your jurisdiction) without verifiable parental or lawful guardian consent. We do not knowingly track, profile, or serve targeted advertising to minors.",
        ],
      },
      {
        title: "Cross-Border Processing & Policy Updates",
        bullets: [
          { label: "9.1 International Transfers.", text: "Your data may be processed in India and in countries where our cloud and AI infrastructure providers operate, subject to appropriate contractual and security safeguards." },
          { label: "9.2 Updates & Contact.", text: "We may update this Privacy Policy periodically and will update the effective date above. Questions or data-rights requests may be sent to vadlaanilchary225@gmail.com." },
        ],
        link: { href: "/terms", label: "Read the Terms of Service" },
      },
    ],
  },
  terms: {
    eyebrow: "COMPANY & LEGAL · VERSION 2.0",
    title: "Terms of Service",
    updated: "Version 2.0 · Effective from 16 December 2026",
    intro:
      "These Terms of Service (“Terms”) are a legal agreement between you (“You”, “you”, “your”) and Zenoxi (“Zenoxi”, “Company”, “we”, “us”, “our”). They govern your access to and use of our website, dashboards, consoles, and platforms (collectively, the “Website”), together with the Zenoxi AI Chatbot, Website AI Chatbots (1-line embeddable widgets, knowledge sync, and lead CRM), Resume Builder & ATS Optimizer, Job Tracker, WhatsApp/Instagram integrations, and BYOK/custom model API connections (collectively, the “Products”, and together with the Website, the “Offerings”). By accessing or using any of the Offerings, you agree to be bound by these Terms, which are published as an electronic record under the Information Technology Act, 2000 and the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.",
    sections: [
      {
        title: "Scope, Governing Law & Who We Are",
        bullets: [
          { label: "1.1 Governing Law & Jurisdiction.", text: "These Terms are governed by and construed in accordance with the laws of India, without regard to conflict-of-law rules. Subject to Section 16 (Dispute Resolution), the courts in India shall have exclusive jurisdiction, without limiting non-excludable consumer rights under your local law." },
          { label: "1.2 Personal Users and Customers.", text: "The Offerings may be used by an individual for personal or professional use (“Personal User”), or by a company, firm, or organisation (“Customer”) and its Authorised Users. Both Personal Users and Customers may use the Offerings for their own purposes, including commercial websites and workflows, subject to Section 4.1 and any applicable Product-Specific Terms." },
          { label: "1.3 Authorised Users.", text: "Where you accept these Terms on behalf of a Customer, you represent that you have authority to bind that Customer. The Customer is responsible for all acts and omissions of its employees, contractors, and agents (“Authorised Users”) and must promptly revoke access when a person ceases to be entitled to it." },
          { label: "1.4 Product-Specific Terms.", text: "The Offerings are licensed, not sold. Access to specific Products (including Website AI Chatbots, Resume Builder, and messaging integrations) is subject to any in-product guidelines, plan limits, usage policies, and notices we make available. Section 17 (Artificial Intelligence) governs all AI-enabled features." },
          { label: "1.5 Updates to Terms.", text: "We may update these Terms from time to time. Changes take effect upon posting on the Website. Continued use after the effective date constitutes acceptance of the revised Terms." },
        ],
      },
      {
        title: "Who Can Use Zenoxi",
        bullets: [
          { label: "2.1 Legal Capacity.", text: "You represent and warrant that you have the legal capacity and authority to enter into these Terms on behalf of yourself or the entity you represent." },
          { label: "2.2 Minors.", text: "If you are under eighteen (18) years of age, you may access or use the Offerings only where verifiable consent has been provided by your parent or lawful guardian in accordance with applicable law, and only under their guidance and supervision." },
          { label: "2.3 Consent Responsibility.", text: "You are responsible for ensuring all consents required under Section 2.2 are obtained before an account is created for or used by a person under eighteen (18) years of age." },
        ],
      },
      {
        title: "Your Account & Security",
        bullets: [
          { label: "3.1 Registration.", text: "To access certain Offerings, you must create an account using a valid email address (via one-time verification code or Google Sign-In) and provide accurate, complete information." },
          { label: "3.2 Credentials.", text: "You must keep your sign-in credentials, session tokens, widget embed keys, and BYOK API keys confidential and must not share your account or use another person’s account. You are responsible for all activities occurring under your account." },
          { label: "3.3 Account Security.", text: "You must notify us promptly at vadlaanilchary225@gmail.com if you suspect unauthorised access. We may suspend or disable credentials at any time if we reasonably believe these Terms have been breached." },
        ],
      },
      {
        title: "Using the Platform & Preview Features",
        bullets: [
          { label: "4.1 Licence.", text: "Subject to your compliance with these Terms, Zenoxi grants you a non-exclusive, limited, revocable, non-transferable, and non-sublicensable licence to access and use the Offerings, including embedding Website AI Chatbots on your authorised domains and exporting tailored resumes." },
          { label: "4.2 Conditions of Use.", text: "Your use must comply with these Terms, all applicable domestic and foreign laws, and the intended purpose of each Product, without infringing any third party’s intellectual property, privacy, or proprietary rights." },
          { label: "4.3 Availability.", text: "Offerings may be temporarily unavailable during planned maintenance or due to force majeure events, third-party model provider outages, or regional restrictions." },
          { label: "4.4 Beta, Preview and Trial Versions.", text: "Features marked as “Coming Soon”, “Preview”, or “Beta” (including Job Tracker previews) are provided “as-is” without warranty, may contain bugs, and may be modified or discontinued at any time without liability." },
        ],
      },
      {
        title: "Plans, Billing & Bring Your Own Key (BYOK)",
        bullets: [
          { label: "5.1 Plans and Usage Limits.", text: "Zenoxi offers free workspace tiers and may introduce paid, subscription, or consumption-based plans. Access to certain models, daily message quotas, or agent capacities may depend on your active plan." },
          { label: "5.2 Paid Services & Refunds.", text: "Where Paid Services are offered, billing begins on sign-up and renews automatically until cancelled. You may cancel at any time; except where required by applicable law, no refunds are issued for unused periods or pre-paid credits." },
          { label: "5.3 Bring Your Own Key (BYOK).", text: "When you connect your own OpenAI, Google Gemini, Anthropic, OpenRouter, or custom model API key, all token usage and billing incurred on that key are governed directly by your agreement with that third-party provider." },
          { label: "5.4 Free Credits & Changes to Fees.", text: "Free or promotional usage is discretionary and may be modified or discontinued at any time. We will give at least thirty (30) days’ notice before changing fees on active paid plans." },
        ],
      },
      {
        title: "What Zenoxi Includes",
        paragraphs: [
          "The Offerings include: (a) AI Chatbot for multi-model conversations, tagged threads, and PDF/document Q&A; (b) Website AI Chatbots with 1-line <script> embed, domain allow-listing, knowledge training, lead capture, Excel export, and unanswered-question inbox; (c) Resume Builder & ATS Optimizer with ATS scoring, job-description tailoring, guided resume creation, and A4 PDF/JSON export; (d) Job Tracker preview; and (e) WhatsApp and Instagram messaging integrations.",
        ],
      },
      {
        title: "Ownership of Your Files, Chats & Resumes",
        bullets: [
          { label: "7.1 Ownership.", text: "“Content” means any prompts, chats, PDFs, website knowledge URLs, resumes, job descriptions, leads, or media you upload or generate. As between you and Zenoxi, you retain all ownership rights in your Content." },
          { label: "7.2 Licence to Provide the Service.", text: "You grant Zenoxi a non-exclusive, worldwide, royalty-free licence to host, process, transmit, and display your Content solely as necessary to operate, secure, and maintain the Offerings and comply with law. We do not use this licence to market Zenoxi." },
          { label: "7.3 Responsibility for Content.", text: "You are solely responsible for ensuring you hold all necessary rights and consents for any personal data, documents, or website content you process through Zenoxi." },
          { label: "7.4 Feedback.", text: "Any feedback, ideas, or bug reports you submit regarding the Offerings may be used by Zenoxi without restriction or obligation to you." },
        ],
      },
      {
        title: "How We Handle Your Data",
        bullets: [
          { label: "8.1 Privacy Policy.", text: "Our collection, use, and storage of personal data are governed by our Privacy Policy, incorporated into these Terms." },
          { label: "8.2 DPDP Act Compliance.", text: "Personal data is processed in accordance with applicable law, including the Digital Personal Data Protection Act, 2023. We do not sell your personal information or use your conversations for advertising." },
          { label: "8.3 Service Communications.", text: "We may send transactional, security, and product-update notices to your account email while you use the Offerings." },
        ],
        link: { href: "/privacy", label: "Read the Privacy Policy" },
      },
      {
        title: "Platform Rules & Fair Conduct",
        paragraphs: [
          "You must use the Offerings responsibly and lawfully. You must not, and must not enable any third party to:",
        ],
        bullets: [
          { text: "Use the Offerings in violation of these Terms or any applicable law, or resell/sublicense access except as expressly permitted." },
          { text: "Scrape, harvest, or bulk-extract data or user information, or create accounts in bulk by automated means." },
          { text: "Probe, scan, or test system vulnerabilities, bypass authentication/rate limits, or introduce malware, viruses, or disruptive traffic." },
          { text: "Send unsolicited spam, phishing, or fraudulent/defamatory communications, or impersonate any person or entity." },
          { text: "Upload or generate unlawful, harmful, obscene, violent, harassing, or child-endangering content, or content that threatens public order or sovereignty." },
          { text: "Remove any copyright, attribution, or AI-disclosure notice embedded in the Offerings." },
        ],
      },
      {
        title: "Responsible Use of AI, Chatbots & Resume Tools",
        bullets: [
          { label: "10.1 Universal AI Prohibitions.", text: "You must not use any Zenoxi AI feature to endanger safety, promote self-harm or violence, build unauthorised biometric/facial-recognition databases, endanger minors, defraud or phish users, interfere with elections, or automate high-stakes decisions (legal, medical, financial, employment, credit) without meaningful human review and disclosure." },
          { label: "10.2 Website AI Chatbots & Lead Capture.", text: "When deploying a Website AI Chatbot on your site, you are solely responsible for configuring accurate business information, displaying required privacy/AI notices to your visitors, obtaining consent before collecting or emailing visitor leads, and complying with anti-spam and telecom/messaging rules (including TRAI/Meta policies)." },
          { label: "10.3 Resume Builder & ATS Optimizer.", text: "Resume tools are designed to structure and improve your authentic experience. You must not use them to fabricate credentials, falsify employment history, or engage in academic/certification dishonesty." },
          { label: "10.4 Platform & Model Integrity.", text: "You must not use Outputs to train competing models, reverse engineer underlying prompts/weights, or circumvent usage quotas and domain allow-lists." },
        ],
      },
      {
        title: "Zenoxi Software & Brand Rights",
        paragraphs: [
          "Zenoxi and its licensors retain all right, title, and interest in and to the Offerings, including all platform code, user interfaces, resume templates, widget scripts, workflows, trademarks, logos, and documentation (“Zenoxi IP”). No rights are granted to you other than those expressly set out in these Terms.",
        ],
      },
      {
        title: "External Model Providers & Integrations",
        bullets: [
          { label: "12.1 Open-Source & Third-Party Libraries.", text: "The Offerings incorporate third-party and open-source software governed by their respective licences, which prevail in case of conflict." },
          { label: "12.2 Third-Party AI & Messaging Services.", text: "Integrations with external AI model providers (such as OpenAI, Google Gemini, Anthropic, OpenRouter) and messaging platforms (such as Meta WhatsApp and Instagram) are subject to those providers’ own terms and privacy policies. Zenoxi is not responsible for third-party outages or policies." },
        ],
      },
      {
        title: "Your Responsibilities & Indemnity",
        paragraphs: [
          "You warrant that you have all necessary rights and consents for your Content and website deployments. To the fullest extent permitted by law, you agree to indemnify and hold harmless Zenoxi and its affiliates, officers, and contributors from any claims, losses, or liabilities arising out of your Content, your deployed Website AI Chatbots, your violation of these Terms, or your breach of applicable data-protection or messaging laws.",
        ],
      },
      {
        title: "Service Disclaimers & Liability Limits",
        bullets: [
          { label: "14.1 As-Is Disclaimer.", text: "THE OFFERINGS ARE PROVIDED “AS-IS” AND “AS-AVAILABLE” WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, OR NON-INFRINGEMENT." },
          { label: "14.2 Limitation of Liability.", text: "TO THE MAXIMUM EXTENT PERMITTED BY LAW, ZENOXI SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF DATA, REVENUE, OR PROFITS ARISING FROM YOUR USE OF THE OFFERINGS." },
          { label: "14.3 Aggregate Cap.", text: "TO THE MAXIMUM EXTENT PERMITTED BY LAW, ZENOXI’S AGGREGATE LIABILITY UNDER THESE TERMS SHALL NOT EXCEED THE GREATER OF (A) THE FEES YOU PAID TO ZENOXI IN THE TWELVE (12) MONTHS BEFORE THE CLAIM AROSE, OR (B) INR 1,000." },
        ],
        note: "Resume ATS match scores are estimates only; employer applicant tracking systems use varying proprietary criteria.",
      },
      {
        title: "Closing or Suspending Your Account",
        paragraphs: [
          "You may stop using the Offerings and request account deletion at any time. We may suspend or terminate your access immediately if you breach these Terms (especially Sections 9 or 10), create security or legal risk, or if we discontinue a Product. Provisions regarding ownership, disclaimers, indemnification, liability limits, and dispute resolution survive termination.",
        ],
      },
      {
        title: "Resolving Disagreements",
        paragraphs: [
          "If you have any dispute arising from these Terms or the Offerings, please contact us first at vadlaanilchary225@gmail.com to resolve it informally in good faith. If unresolved within sixty (60) days, the dispute shall be referred to and finally resolved by arbitration seated in India in accordance with the Arbitration and Conciliation Act, 1996, conducted in English by a sole arbitrator on an individual (non-class) basis.",
        ],
      },
      {
        title: "AI Output Accuracy & Human Review",
        bullets: [
          { label: "17.1 AI Nature & Oversight.", text: "AI-enabled features use generative AI models that may produce inaccurate, incomplete, or non-unique Outputs. Outputs do not constitute legal, medical, financial, or professional advice, and you must independently verify Outputs with human oversight before relying on them." },
          { label: "17.2 Inputs & Outputs.", text: "You retain rights in your Inputs, and Zenoxi assigns to you (to the extent permitted by law) its rights in Outputs generated for you, noting that similar Outputs may be generated for other users." },
          { label: "17.3 Grievance Redressal.", text: "For any grievance regarding AI features or Outputs, contact vadlaanilchary225@gmail.com." },
        ],
      },
      {
        title: "Other Legal Details",
        bullets: [
          { label: "18.1 Entire Agreement.", text: "These Terms, together with our Privacy Policy and any Product-Specific notices, constitute the entire agreement between you and Zenoxi." },
          { label: "18.2 Severability, No Waiver & Force Majeure.", text: "If any provision is held unenforceable, the remaining provisions remain in effect. Failure to enforce a provision is not a waiver. Neither party is liable for delays caused by force majeure events." },
          { label: "18.3 Notices & Contact.", text: "You consent to electronic communications. Legal notices and questions regarding these Terms may be sent to vadlaanilchary225@gmail.com." },
        ],
      },
    ],
  },
  deletion: {
    eyebrow: "COMPANY & LEGAL",
    title: "Data Deletion",
    updated: "Last updated: 11 November 2026",
    intro: "You can delete your Zenoxi chats, files, and account data at any time.",
    sections: [
      {
        title: "Delete a chat in the app",
        bullets: [
          { label: "Step 1:", text: "Open zenoxi.vercel.app and sign in to your account." },
          { label: "Step 2:", text: "In the sidebar, hover over (or tap) the chat and press the trash icon, then confirm Delete chat." },
        ],
        paragraphs: [
          "This permanently deletes the chat's messages and attached files, including messages sent from WhatsApp or Instagram, and unlinks that chat from those apps.",
        ],
      },
      {
        title: "Delete your whole account",
        paragraphs: [
          "Email vadlaanilchary225@gmail.com from the address you use to sign in, with the subject \"Delete my Zenoxi account\". If you only used WhatsApp or Instagram, include your WhatsApp number or Instagram username.",
        ],
        note: "We delete your account, chats, files, and messaging app links within 30 days and confirm by email.",
        link: {
          href: "mailto:vadlaanilchary225@gmail.com?subject=Delete%20my%20Zenoxi%20account",
          label: "Email account deletion request",
          external: true,
        },
      },
      {
        title: "Facebook, Instagram & WhatsApp",
        paragraphs: [
          "Zenoxi does not use Facebook Login. Data received through WhatsApp or Instagram (your messages, phone number, or Instagram ID) is deleted by the steps above.",
        ],
        note: "You can also remove Zenoxi's access to your Instagram messages in Instagram: Settings → Messages and story replies → Message controls → Connected tools.",
      },
    ],
  },
  docs: {
    eyebrow: "PRODUCT & API DOCUMENTATION",
    title: "Documentation",
    updated: "Version 2.0 · Updated 16 December 2026",
    intro:
      "Complete guide to using Zenoxi across AI Chatbot, Website AI Chatbots, Resume Builder & ATS Optimizer, Instagram/WhatsApp continuity, and Bring Your Own Key (BYOK) model settings.",
    sections: [
      {
        title: "Quickstart & Workspace Navigation",
        bullets: [
          { label: "1.1 Primary Module Rail.", text: "Use the left navigation rail (or bottom navigation bar on mobile) to switch between AI Chatbot, Website AI Chatbot, Resume Builder, and Job Tracker." },
          { label: "1.2 Contextual Sidebar.", text: "Each module opens its own secondary sidebar with module-specific tabs, saved items, and API & Custom Model settings. Collapse or expand it anytime from the top bar." },
          { label: "1.3 Theme & Account.", text: "Toggle between Light and Dark themes in the navbar, update your profile photo or custom instructions under Profile, and manage workspace preferences in Settings." },
        ],
      },
      {
        title: "AI Chatbot",
        bullets: [
          { label: "2.1 Conversations & Tagging.", text: "Start new threads, search past conversations, pin or tag important chats, and filter by Tagged Chats in the sidebar." },
          { label: "2.2 Document & PDF Grounding.", text: "Attach PDF, Word, or text files directly in the composer to ask grounded questions with inline source citations." },
          { label: "2.3 Live Web Search.", text: "Enable web search to fetch up-to-date answers with cited references." },
        ],
        link: { href: "/ai-chat", label: "Explore AI Chat overview" },
      },
      {
        title: "Website AI Chatbot & 1-Line Embed",
        bullets: [
          { label: "3.1 Create & Train.", text: "Create a website agent in minutes, upload business docs or website URLs in Knowledge, and test responses in the Sandbox." },
          { label: "3.2 Domain Allow-List & Go Live.", text: "Add your authorized domains (e.g. yourbusiness.com), switch the agent from Draft to Live, and paste the 1-line <script> tag before </body> on WordPress, Wix, Shopify, or React." },
          { label: "3.3 Leads CRM, Inbox & Analytics.", text: "Capture visitor inquiries automatically, export leads to Excel, answer unresolved questions in the Unanswered Inbox, and track daily replies and conversion rates." },
        ],
        note: "Embed snippet format: <script src=\"https://zenoxi.ai/widget.js\" data-agent=\"YOUR_AGENT_ID\" async></script>",
        link: { href: "/website-agent", label: "Explore Website AI Chatbot" },
      },
      {
        title: "Resume Builder & ATS Optimizer",
        bullets: [
          { label: "4.1 ATS Match & Tailoring.", text: "Upload your PDF resume, choose Fresher or Experienced, and optionally paste a job description to see keyword match analysis, missing skills, and step-by-step AI tailoring." },
          { label: "4.2 Guided Resume Builder.", text: "Build a structured resume section by section with AI-assisted summary and bullet refinements." },
          { label: "4.3 A4 PDF Preview & Export.", text: "Preview exact A4 pagination in a blank tab and export print-ready PDF or structured JSON." },
        ],
        link: { href: "/resume-tools", label: "Explore Resume Tools" },
      },
      {
        title: "Instagram & WhatsApp Continuity (/web)",
        paragraphs: [
          "Chat with Zenoxi directly in Instagram DMs (and WhatsApp), then send /web to receive a private link that opens and continues the exact same conversation inside the Zenoxi web workspace.",
        ],
        link: { href: "/messaging", label: "Explore Messaging Continuity" },
      },
      {
        title: "BYOK & Custom Model API Settings",
        bullets: [
          { label: "6.1 Supported Providers.", text: "Use Zenoxi Managed (included) or connect your own key for OpenAI, Google Gemini, Anthropic, OpenRouter, or custom OpenAI-compatible endpoints." },
          { label: "6.2 Scoped Per Module.", text: "Configure separate keys or models for AI Chatbot, Website AI Chatbot, and Resume Builder inside each module’s API & Custom Model tab." },
          { label: "6.3 Local Storage.", text: "BYOK keys are saved locally in your browser and sent only with your authorized requests." },
        ],
        link: { href: "/terms", label: "Read Terms of Service" },
      },
    ],
  },
};

const SITEMAP_GROUPS = [
  {
    heading: "Product",
    items: [
      { href: "/", label: "Home", desc: "Zenoxi overview, live stats, and interactive workspace showcase.", Icon: Lock },
      { href: "/ai-chat", label: "AI Chat", desc: "Ask questions, search the web with sources, and chat with documents.", Icon: MessageSquare },
      { href: "/website-agent", label: "Website AI Chatbot", desc: "Embed a grounded AI chatbot on your website with 1-line code.", Icon: Bot },
      { href: "/messaging", label: "Instagram & WhatsApp", desc: "Start in DMs and send /web to continue in the Zenoxi workspace.", Icon: Instagram },
      { href: "/resume-tools", label: "Resume Tools", desc: "ATS match analysis, AI bullet tailoring, and clean A4 PDF export.", Icon: FileText },
    ],
  },
  {
    heading: "Company & Legal",
    items: [
      { href: "/privacy", label: "Privacy Policy", desc: "How Zenoxi collects, processes, and protects your information.", Icon: ShieldCheck },
      { href: "/terms", label: "Terms of Service", desc: "Terms, usage limits, and guidelines for using Zenoxi.", Icon: Scale },
      { href: "/data-deletion", label: "Data Deletion", desc: "Step-by-step instructions to delete chats or your full account.", Icon: Trash2 },
      { href: "/sitemap.xml", label: "XML Sitemap", desc: "Machine-readable sitemap for search engines and crawlers.", Icon: MapIcon },
    ],
  },
  {
    heading: "Support",
    items: [
      { href: "/faq", label: "FAQ", desc: "Answers to common questions across chat, chatbots, and resumes.", Icon: HelpCircle },
      { href: "mailto:vadlaanilchary225@gmail.com", label: "Contact Support", desc: "Email vadlaanilchary225@gmail.com for questions or requests.", Icon: Mail },
    ],
  },
];

export default function LegalPage({ kind = "privacy", onNavigate }) {
  const reduce = useReducedMotion();
  const doc = LEGAL_DOCS[kind];

  const handleLinkClick = (e, href) => {
    if (onNavigate && href.startsWith("/") && !href.endsWith(".xml")) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <div className="legal-page">
      {/* Header */}
      <section className="legal-hero" aria-labelledby="legal-title">
        <div className="legal-hero-inner">
          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={[doc ? doc.eyebrow : "SITE DIRECTORY"]}
          />
          <LuminousType
            as="h1"
            id="legal-title"
            delay={0.08}
            stagger={0.08}
            className="legal-title"
            lines={[doc ? doc.title : "Sitemap"]}
          />
          <motion.p
            className="legal-intro"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {doc
              ? doc.intro
              : "Explore every Zenoxi product page, messaging integration, company policy, and support resource in one place."}
          </motion.p>

          {doc && <span className="legal-updated-pill">{doc.updated}</span>}

          {/* Quick Company Page Switcher */}
          <nav className="legal-tabs" aria-label="Company and legal pages">
            {COMPANY_TABS.map(({ href, label, key, Icon }) => (
              <a
                key={key}
                href={href}
                className={`legal-tab${kind === key ? " is-active" : ""}`}
                aria-current={kind === key ? "page" : undefined}
                onClick={(e) => handleLinkClick(e, href)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Main Content */}
      {kind === "sitemap" ? (
        <section className="legal-body" aria-label="All Zenoxi pages">
          <div className="sitemap-groups">
            {SITEMAP_GROUPS.map((group) => (
              <div key={group.heading} className="sitemap-group">
                <h2 className="sitemap-group-title">{group.heading}</h2>
                <div className="sitemap-grid">
                  {group.items.map(({ href, label, desc, Icon }) => (
                    <a key={href} href={href} className="sitemap-card">
                      <div className="sitemap-card-top">
                        <span className="sitemap-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <ArrowRight className="sitemap-arrow" size={15} aria-hidden="true" />
                      </div>
                      <strong>{label}</strong>
                      <p>{desc}</p>
                      <span className="sitemap-path">{href.startsWith("mailto:") ? "Email" : href}</span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="legal-body" aria-label={`${doc.title} sections`}>
          <div className="legal-layout">
            {/* Sticky Table of Contents */}
            <aside className="legal-toc" aria-label="On this page">
              <div className="legal-toc-box">
                <span className="legal-toc-label">On this page</span>
                <ol className="legal-toc-list">
                  {doc.sections.map((sec, idx) => (
                    <li key={sec.title}>
                      <a href={`#legal-sec-${idx}`}>
                        <span>0{idx + 1}</span>
                        <span>{sec.title}</span>
                      </a>
                    </li>
                  ))}
                </ol>
                <div className="legal-toc-contact">
                  <span>Questions or requests?</span>
                  <a href="mailto:vadlaanilchary225@gmail.com">
                    <Mail size={13} aria-hidden="true" />
                    <span>vadlaanilchary225@gmail.com</span>
                  </a>
                </div>
              </div>
            </aside>

            {/* Legal Sections */}
            <div className="legal-sections">
              {doc.sections.map((sec, idx) => (
                <article
                  key={sec.title}
                  id={`legal-sec-${idx}`}
                  className="legal-card"
                >
                  <div className="legal-card-head">
                    <span className="legal-card-num">0{idx + 1}</span>
                    <h2>{sec.title}</h2>
                  </div>

                  {sec.paragraphs?.map((p, pIdx) => (
                    <p key={pIdx} className="legal-p">
                      {p}
                    </p>
                  ))}

                  {sec.bullets && (
                    <ul className="legal-list">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx}>
                          {b.label && <strong>{b.label} </strong>}
                          <span>{b.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.note && <div className="legal-note">{sec.note}</div>}

                  {sec.link && (
                    <a
                      href={sec.link.href}
                      className="legal-inline-link"
                      onClick={(e) => handleLinkClick(e, sec.link.href)}
                    >
                      <span>{sec.link.label}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
