# Zenoxi user guide

Zenoxi is an AI assistant you can use on the website and in Instagram DMs, with one shared conversation. In Instagram, send `/web` to get a private link that opens that same chat in Zenoxi; new messages sync between both.

## Getting started

1. Open **https://zenoxi.vercel.app**.
2. Choose **Continue with Google**, or enter your email and tap **Send code**.
3. Type the 6-digit code from your inbox. Not there? Check your **Spam** or **Promotions** folder. Codes expire
   after 10 minutes; tap **Send a new code** for another.

No password is needed. To sign out, use the button next to your name at the bottom of the sidebar.

## Chatting

- Type in the message box and press **Enter** (**Shift + Enter** for a new line).
- Start a new chat with **New chat**, or **⌘K / Ctrl+K**.
- Your chats are in the sidebar, grouped by date. Use **Search chats** to find one, and the trash icon to delete it.
- **Copy** under an answer copies it; code blocks have their own Copy button.
- Switch light/dark mode with the sun/moon button at the top right.

- Write in any language: Zenoxi replies in the language you use, including Telugu, Hindi or Tamil typed in English
  letters (for example *"python ante enti?"*).

> AI answers can be wrong. Check important facts.

## Live web search

Tap the **🌐 Web** button in the message box (it turns orange). Zenoxi searches the web before answering and lists its
**sources** under the answer; the **[1] [2]** marks in the text open the matching page. Use it for news, prices,
versions, and anything recent.

## Asking about documents

- Tap **📎** or drag files onto the chat. Supported: PDF, Word (.docx), TXT, Markdown, CSV, JSON and code files,
  up to 10 MB each and 10 per chat.
- Once a file shows as ready, ask about it: *"Summarize this"*, *"What is the refund policy?"*
- Files stay attached to that chat, so later questions can use them too.
- Scanned PDFs (photos of pages) can't be read. Use a PDF with selectable text.

## Resume ATS Match

1. Open **Resume ATS Match** in the sidebar.
2. Upload your resume (PDF, Word or text) or paste it, then paste the full job description.
3. Tap **Analyze match** to see:
   - a **match score** (keywords and formatting)
   - **matched** and **missing** keywords
   - formatting checks, with tips
4. Tap **Generate tailored ATS resume**. Zenoxi rewrites your resume for the job **without inventing experience**:
   keywords you don't have are listed under **"Add only if true"**.
5. Review **Changes applied**, then **Download PDF** (fitted to one page) or **Word (.docx)**.

The score is an estimate; every company's ATS works a little differently. Your resume isn't stored.

## Guided Resume Builder

Open [Guided Resume Builder](https://zenoxi.vercel.app/guided-resume-builder), or choose it from the landing page.
Sign in to save a draft between sessions. You can import a PDF, DOCX or text resume, or begin with the form and enter
your details manually. Add a target job title and, when available, paste the job description. The target role can be
entered whether or not you uploaded a resume. If you leave it blank, Zenoxi can suggest likely roles from resume
evidence. It uses the target role and optional job description to shape an editable **Professional Summary** around
your goal, what you have built, and how that evidence fits the role. Education remains in its own section rather than
being repeated as filler in the summary; review every suggestion before using it.

Move through contact and education, skills and experience, then review and export. The live preview uses A4 paper
proportions and reports whether the resume fits on one page. Generated resumes put Projects before Skills and use
concise, source-grounded bullets that explain the project problem, your work and the result when those facts are
available. Use PDF or Word export after reviewing the content and links. Avoid adding skills, outcomes, metrics or
responsibilities unless you can verify them.

## Project Coach

Open [Project Coach](https://zenoxi.vercel.app/project-coach) from the landing page or Resume Tools popup. Describe
the problem, what you personally built or fixed, and the outcome. Zenoxi can suggest concise action-led bullets and
ask for details where the evidence is missing. Only include measurements and results you actually recorded; review
and edit the bullets before adding them to a resume.

The landing page displays aggregate visit and successful resume-generation counts. These are anonymous usage totals,
not a count of unique people or a promise of hiring outcomes.

## Website Agents: an AI assistant for your own website

1. Open **Website Agents** in the sidebar → **Create a new agent**. Enter your business name and website (optional).
2. **Setup:** answer Zenoxi's questions about your business, then tap **Build my agent** and review the profile
   (services, prices, hours, FAQs, policies, what never to promise). Save.
3. **Knowledge:** add more website pages, files (brochure, price list) or notes. The agent answers **only** from
   these.
4. **Customize:** name, colour, position, welcome message, suggested questions, and the **inquiry form**: a card or
   one question at a time, with your own fields.
5. **Test:** ask what customers would ask.
6. **Install:** add your website's domain, tap **Go live**, and paste the one-line code before `</body>` on your site
   (tips for WordPress, Wix and Shopify are on that screen). **Preview on a sample page** shows it before you install.
7. **Leads:** every inquiry appears here with an AI summary. Set a status (new → contacted → interested → won/lost),
   add notes, read the visitor's chat, and download **Excel** or **CSV**.
8. **Inbox:** questions your agent couldn't answer. Type the answer once and the agent knows it from then on.
9. **Emails:** choose what gets sent: an alert to you for each inquiry, a confirmation to the visitor (with your
   brochure if they ask for it), a follow-up after a few days, and a daily or weekly leads report. Visitors can always
   unsubscribe.
10. **Analytics:** messages, leads, conversion, top questions, and how many answers were free.

Visitors can ask in their own language; the agent replies the same way. When a visitor leaves their email and your
confirmation email is on, the widget tells them it was sent and to check their Spam folder.

**Customize** also lets you pick an avatar (orb, initials, emoji or your logo), the widget language (English, Hindi,
Telugu, Tamil) and, optionally, add your own OpenRouter key. Each agent handles up to 100 visitor messages a day on
Zenoxi's AI, or 2,000 with your own key. To share a brochure, upload it in **Knowledge** and turn on **Email to
visitors**.

## Admin dashboard (platform admins only)

Open **Admin** in the sidebar, or go straight to `/admin`. Only emails listed in `ADMIN_EMAILS` see it.

| Tab | What you can do |
|---|---|
| **Overview** | Users, chats, agents, leads, visitor messages and free answers, with a 14-day chart. A warning appears when emails failed today. |
| **Users** | Search users, open one to see their chats and agents, **block** (signs them out and pauses their agents) or **delete** the account and all its data (type their email to confirm). |
| **Agents** | Every website agent with owner, domains and usage; filter by live, draft or disabled; disable or enable one. |
| **Emails** | All emails sent by agents; filter failed ones and see why (for example Brevo's IP allow-list). |
| **System** | Which services are configured, when scheduled jobs last ran, and **Run now**. |

Direct links: `/admin`, `/agents` (Website Agents) and `/resume` (Resume ATS Match).

## One chat on the website, Instagram and WhatsApp

**Continue a website chat in Instagram or WhatsApp:**
1. Open the chat and tap the phone icon (**Continue on…**) at the top.
2. Tap **Open WhatsApp** (the code is pre-filled) or **Open Instagram DM**, and send `link CODE`.
3. Zenoxi replies "Linked". Keep chatting there; it remembers everything from the website.

**Continue an Instagram or WhatsApp chat on the website:**
1. Send `/web` to Zenoxi.
2. Open the link it sends, while signed in. The chat is added to your account and appears in your sidebar.

Messages from the apps appear in the open website chat within a few seconds, marked *via Instagram* or
*via WhatsApp*.

| Command (in Instagram or WhatsApp) | What it does |
|---|---|
| `/help` | Show the commands |
| `/new` | Start a new chat |
| `/web` | Get a private link to this chat on the website |
| `/search your question` | Answer with live web results |
| `link CODE` | Continue a website chat |

**Keep `/web` links private:** the first signed-in person to open one gets the chat. After that, only that account
can open it.

> While Zenoxi is in its testing phase, Instagram replies work only for accounts added as testers, and WhatsApp is not
> open yet.

## Your data

- Delete any chat (and its files) from the sidebar.
- To delete your whole account, see **https://zenoxi.vercel.app/data-deletion**.
- Details: **https://zenoxi.vercel.app/privacy**.

## Website agent messages and email

In **Emails Setup**, enter the address for lead alerts and reports, choose **Save** and check **Current recipient**. Clear the address and save to use your sign-in address. The new lead switch controls immediate alerts. Scheduled reports have a separate frequency. Visitor confirmations go to visitors who consent. Changing the alert address leaves account sign-in emails unchanged.

Minimizing an embedded chat keeps your draft on the current page. If a reply is interrupted, check the input before retrying. A newer draft takes precedence. The Test Sandbox keeps earlier messages visible while sending only recent context.

## Custom AI providers

Open **API & Custom Models** for the feature you want to configure. Save a provider, model and key separately for chat, resumes or website agents. Re-enter any key previously saved only in this browser. The old browser settings were shared across logins and cannot be assigned safely to an account. Remove a saved key to return to the managed provider.
