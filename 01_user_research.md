# User research

**Author:** Aqifa

I asked three people who do repetitive operations, support or admin work how they check it, what goes wrong, and when they trust a tool. **Two of them use AI, and neither stopped using it after it made a mistake.** What they do instead depends on what a mistake would cost.

All three agreed to be quoted without their names, so names and business names are left out. Text in quotation marks is word for word. Claude transcribed the recording and helped organise these notes.

## 1. Who I spoke to

| | Who they are | Work they repeat | Format | Uses AI for it? |
|---|---|---|---|---|
| **P1** | Admin coordinator of a college society, covering HR and operations | Event approvals, deadlines, spreadsheets and documents | Recorded answers, about 7 minutes | Yes: mostly Claude, also Gemini and GPT |
| **P2** | Runs a systems and automation consultancy, and also handles event operations | Client invoices, payment tracking, documentation, follow-ups | Call. Notes only, so P2 is not quoted | Yes: Notion AI and ChatGPT |
| **P3** | Sole owner of a business, handles customer service | Sorting queries and resolving tickets | Short written answers | No |

## 2. Interview notes

### P1: admin coordinator of a college society

**How they work.** Each event's invoices, expenses and approvals go into one Google Doc, linked from the society's Notion page. A shared plan, the "central itinerary", lists every task, approver and deadline. It takes 3 to 4 days to make, because the whole society contributes.

**What they check.** Whether deadlines are being met. A missed one delays the approval, and then the event.

**The last mistake.** P1 described a repeated problem, not one incident: the team makes the plan, then forgets to follow it.

> "we miss the deadlines as there's no such you know Google Calendar alarm system or anything"

A person is assigned to remind everyone the day before.

> "but sometimes even they miss it"

**When they trust AI.** They use it for formatting, rephrasing, design and social media scripts, and recheck only the format. They don't rely on it for decisions.

**When AI gets it wrong.** It has sometimes got columns and rows wrong. They kept using it.

> "We just need to give one prompt to correct it"

**Who is blamed.**

> "I am the only one who gets blamed because people who are in the higher position, everything falls down on them."

**How they show their reasons.** Decisions are written into the approval proposal.

> "this is what we decided and this is why we decided"

**Pain points**

- Deadlines that are planned, then forgotten.
- Approvals that hold up everything after them.
- Coordination, their most annoying part: "Coordination is where you lose it all."

### P2: runs a consultancy and sends client invoices

These are notes from a call, not exact quotes.

- **How they check:** An AI workflow creates each client invoice from records in Notion. P2 then checks the scope, charges, billing period, client details, payment information and due dates. Most of the remaining work is verifying, not creating.
- **The last mistake:** An invoice draft had an invalid invoice number and missing dates. Event expenses were also hard to reconcile when several sponsors contributed and the breakdown wasn't documented.
- **When they trust AI:** For formatting, summaries, spotting discrepancies and creating documents from existing records. They check by hand anything involving money, contracts, client deliverables or messages sent outside.
- **When AI gets it wrong:** Its output can look perfect while using incomplete or outdated information. P2 keeps using AI and improves the system around it, with clear sources, validation rules and human review.
- **Who is blamed:** P2, as the owner. A client doesn't care whether a person or an AI made the error.
- **How they show their reasons:** A record in Notion of the original information, documents and decisions.

**Pain points**

- Gathering context and updating records in several places.
- Making sure an invoice has the right information and reflects the latest agreement.

**What they want:** to step in only for an exception or a decision that needs their judgement.

### P3: sole owner who handles customer service

P3's answers were brief, so these notes are too.

- **The task:** "Classification of queries and ticket resolution, 2hrs/day"
- **The last mistake:** "Overlooked tickets, fix was automated gsheets to track"
- **AI or apps:** No, although the fix they describe is an automated Google Sheet.
- **Most annoying part:** "Repetitive tasks such as customer service and admin"

P3 answered "N/A" on who is blamed for a mistake and how they show their reasons, so I draw nothing from them on either.

**Pain points**

- Tickets that get overlooked.
- About two hours a day of repetitive sorting and replying.

## 3. What I learned

| Finding | Evidence | What it means for SecondLook |
|---|---|---|
| One AI mistake didn't end its use | P1, P2 | Supports containing a mistake and fixing it. It doesn't show that people leave after one error, which is the brief's claim |
| How much people check depends on the stakes | P1 rechecks only format. P2 checks everything involving money | Challenges Spot-check, which folds away trusted matches. On money, someone like P2 may still open every one |
| Missing or outdated information is a bigger problem than arithmetic | P2 | Supports "Couldn't verify", the missing-details check and showing two order versions side by side |
| The person who approves carries the blame, and keeps a written reason | P1, P2 | Supports the decision log |
| Work is missed, not only done wrongly | P1 misses deadlines. P3 overlooked tickets | A gap. SecondLook checks an invoice it is given, but doesn't remind anyone that one is waiting |

## 4. Assumptions invalidated

These are two things the project assumed before the interviews, with where each was written down.

| What the project assumed | What I heard | How it changed the direction |
|---|---|---|
| **One AI mistake makes people give up on the tool.** The brief says so: "One confident AI mistake", and "the team gives up on automation" | P1 and P2 both kept using AI after mistakes. P1 corrects it with one prompt. P2 improves the system around it and keeps human review | The PRD's first risk now records this. Containing a mistake to one check stays in the sprint. A bigger recovery flow stays out unless people do give up on the whole tool |
| **People will let trusted checks be folded away, even for money.** The first PRD let any check reach Spot-check | P2 checks anything involving money by hand, even though they trust AI with formatting and summaries | Added to the PRD as a new risk. The planned change is to keep money checks open and measure the time saved on the others. It is not in the prototype yet |

## 5. What this research can't tell us

- **Nobody described checking a vendor's invoice against an order before paying it.** P1 collects event invoices and P2 checks invoices they send. Both are close to SecondLook's user, but neither is that user.
- **Three people is a small group.** These are leads to test, not proof of how common a problem is.
- **The interviews were short.** The brief suggests about 15 minutes each. P1's recording is about 7 minutes, and P3's written answers couldn't be followed up.
- **Nobody tried the prototype** as part of these interviews.
