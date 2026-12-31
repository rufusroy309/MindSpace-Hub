# PRD: Personal Knowledge Hub Website
**Date:** Dec 31, 2026  
**Author:** Rufus

## Overview
The site is one private place to save every useful link and PDF, sorted by topic, so any of them can be found again in under 10 seconds.

- **Problem:** Instagram reels, YouTube videos, PDFs and articles are scattered across apps. Finding one again wastes hours.
- **User:** One person, the owner, on laptop and phone. There are no other users.
- **Structure:** Everything fits three levels, and new entries at any level are created from the site itself, never by editing code:
  1. **Main topic:** Learning, Innovation, Cooking, Communication, plus any added later
  2. **Subtopic:** AI or 3D Design inside Learning. A subtopic can hold its own subtopics, so AI contains ML, DL, LLM and RAG
  3. **Resource:** One saved link, PDF or note

**Example:** `Learning -> AI -> LLM -> a YouTube video, two reels and a PDF.`

### Success Criteria
- Saving a link takes under 15 seconds
- Finding a saved item takes under 10 seconds
- A new topic page takes one button and one form

---

## Features to Keep, Add and Leave Out
The original idea is sound. The biggest gaps are search, a fast way to save, and a private login.

### Keep from the Original Idea
- Separate pages for each main topic
- A Create new button for topics and subtopics
- Links and PDFs saved inside each subtopic
- A clean, attractive interface

### Add to Version 1
| Feature | Why it matters |
| --- | --- |
| Search across everything | This is what actually saves the hours; pages alone still mean clicking around |
| Quick add from any page | If saving is slow, links go back to being scattered |
| Inbox | Holds links saved in a hurry, to be sorted later |
| Tags and type filters | One reel can be about both RAG and LLM; filters show only PDFs or only videos |
| Short note on each item | A reel link says nothing about its content, so a note makes it searchable |
| Private login | PDFs and notes should not be open to the public |
| Edit, move, delete and restore | Topics will be reorganised as the collection grows |
| Duplicate warning | Stops the same link being saved twice |
| Export | A backup copy of every link and note |

### Add Later
- AI help: suggested tags and topic, PDF summaries, and questions answered from saved PDFs
- Phone sharing: send a link to the site from the phone's Share menu
- Status: To watch, In progress, Done, plus favourites
- Broken link check

### Leave Out
- Hand-built pages for each topic. One template should serve every topic, otherwise each new topic needs new code
- Downloading reels or videos. Save the link instead; copies use storage and may break the platform's rules
- Comments, followers and multiple user roles. There is one user
- An AI chatbot in version 1. It adds cost and is useful only once there is content to ask about

---

## Pages and User Flows
Six screens cover everything, because every topic and subtopic uses the same page template.

**Hierarchy:**
- Main topics: Learning, Innovation, Cooking, Communication, + Create new
- Subtopics under Learning: AI, 3D Design
- Nested subtopics under AI: ML, DL, LLM, RAG
- Resources under any topic/subtopic: YouTube link, Instagram reel, PDF, Article or note

| Page | What it shows |
| --- | --- |
| Login | Sign in for the owner; new sign-ups are closed |
| Home | Search bar, main topic cards, recently added items, Inbox count, Create new button |
| Topic page | Breadcrumb, subtopic cards, resources, filters, Add resource and Create subtopic buttons |
| Resource view | Video or PDF preview, note, tags, topic, Open original button |
| Search results | Matching items from every topic, with filters |
| Settings | Theme, tags, Trash, export |

### Save a Link
1. Press Add from any page
2. Paste the link; the site detects YouTube, Instagram, Google Drive PDF or website
3. Check the title, choose a topic, add a note or tags
4. Press Save. With no topic chosen, it goes to the Inbox

### Create a Topic
1. Press Create new
2. Enter a name, icon and colour, and choose a parent topic or none
3. The page opens immediately, ready for resources

### Find Something
1. Type a word in the search bar
2. Narrow by type, topic or tag
3. Open the item

---

## Requirements
Version 1 is finished when every check below passes on both laptop and phone.

| ID | Requirement | Done when |
| --- | --- | --- |
| R1 | Private login | A signed-out visitor sees only the login page and cannot open any PDF by its address |
| R2 | Create, rename, reorder and delete topics | A new main topic appears in the menu without a code change |
| R3 | Nested subtopics | Learning -> AI -> LLM works, with a breadcrumb on each page |
| R4 | Add a link | YouTube, Instagram and website links save with the right type |
| R5 | Automatic title and thumbnail | YouTube fills in by itself; if any site gives no preview, the title can be typed and the item still saves |
| R6 | Save a PDF | A private Google Drive PDF link saves and previews inside the site, with Open original as the fallback; files up to 10 MB can also be uploaded directly |
| R7 | Notes and tags | Both can be added, edited and removed |
| R8 | Search | A word from a title, note, tag or topic name returns the item in under 1 second with 1,000 items saved |
| R9 | Filters | Results narrow by type, topic and tag together |
| R10 | Move and edit | An item moves to another topic without being saved again |
| R11 | Trash | Deleted topics and items can be restored for 30 days |
| R12 | Duplicate warning | Pasting a saved link shows where it already lives |
| R13 | Inbox | Items without a topic are listed together and can be sorted |
| R14 | Export | One click downloads all links and notes as a CSV file; PDFs can be downloaded individually |

**Instagram limit:** Instagram often blocks automatic previews. Treat the reel's title and note as something typed by hand, and always keep the Open original button.

---

## Data Model and Tech Stack
Use Next.js with Supabase: one codebase, and one service for login, database, PDF storage and search.

| Part | Choice |
| --- | --- |
| Website | Next.js, TypeScript, Tailwind CSS, shadcn/ui components |
| Database, login, PDFs up to 10 MB | Supabase |
| Search | Postgres full-text search inside Supabase |
| Hosting | Vercel |
| Code backup | GitHub, private repository |

### Tables
| Table | Main fields |
| --- | --- |
| `topics` | `id`, `owner_id`, `parent_id`, `name`, `slug`, `icon`, `colour`, `position`, `deleted_at` |
| `resources` | `id`, `owner_id`, `topic_id`, `type`, `title`, `url`, `file_path`, `thumbnail_url`, `note`, `created_at`, `deleted_at` |
| `tags` | `id`, `owner_id`, `name` |
| `resource_tags` | `resource_id`, `tag_id` |

The `parent_id` field makes unlimited nesting possible. A main topic has an empty `parent_id`; LLM has AI as its parent. An empty `topic_id` puts a resource in the Inbox.

### Where the PDFs Live
PDFs over 10 MB stay in Google Drive, and the site saves their links. The collection is up to 100 PDFs of more than 10 MB each, so about 1 GB or more, which would fill Supabase's free storage.
- **Space:** A Google account includes up to 15 GB free, shared with Gmail and Google Photos
- **Privacy:** Keep the Drive files restricted to the owner. Previews then work only while signed in to that Google account
- **Setup:** Put the PDFs in one Drive folder, then paste each file's link into its topic

### Limits of the Free Supabase Plan
- Storage is 1 GB, used only for PDFs up to 10 MB and thumbnails
- The project pauses after a week without use. Reopen it from the Supabase dashboard; the paid plan starts at $25 a month and does not pause
- There are no automatic backups, which is why export (R14) is in version 1

---

## UI/UX Direction
The design should feel like a calm personal library: search first, content second, decoration last.
- **Layout:** Topic menu on the left on a laptop; bottom bar with Home, Search, Add and Inbox on a phone
- **Colour:** Neutral background, with one accent colour per main topic so each area is recognisable
- **Cards:** Thumbnail, title, type icon, first line of the note, tags. Same size for every type
- **Search:** Always visible at the top, opened with `Ctrl+K`
- **Empty pages:** A new topic shows one clear button, "Add your first resource"
- **Modes:** Light and dark
- **Accessibility:** Readable contrast, large tap targets, full keyboard use

---

## Build Plan and Prompts
Build in five steps and test each one before starting the next.

### Step 1: Foundation (R1)
Read PRD.md fully. Set up a Next.js project with TypeScript, Tailwind and shadcn/ui, connected to Supabase. Create the tables in the PRD with row-level security so only the owner can read or change data. Add login for one owner and keep sign-ups closed. Keep secret keys in .env.local and never commit them. Show me your plan before writing code, then tell me how to test it.

### Step 2: Topics (R2, R3)
Build requirements R2 and R3 from PRD.md. Use one reusable page template for every topic and subtopic. Start with Learning, Innovation, Cooking and Communication. Under Learning add AI and 3D Design; under AI add ML, DL, LLM and RAG. Add the Create new button and breadcrumbs.

### Step 3: Resources (R4 to R7, R10, R12, R13)
Build R4, R5, R6, R7, R10, R12 and R13 from PRD.md. For PDFs over 10 MB, I paste a private Google Drive link: preview it inside the site and always show an Open original button. Allow direct upload only up to 10 MB, into a private Supabase bucket opened with short-lived signed links. If a link preview fails, let me type the title and still save.

### Step 4: Search and safety (R8, R9, R11, R14)
Build R8, R9, R11 and R14 from PRD.md. Search titles, notes, tags and topic names. Add 1,000 sample items to test speed, then remove only those sample items.

### Step 5: Polish and launch
Apply the UI/UX direction in PRD.md to every page. Check phone and laptop sizes, dark mode and empty pages. Go through R1 to R14 one by one, report pass or fail, fix the failures, then guide me through deploying to Vercel.

**After launch:** Save 20 real links and use the site for two weeks before adding AI features. Suggested tags and topic is the best first one, because it speeds up saving.