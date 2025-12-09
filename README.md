# n8n Email Automation

An intelligent email automation system that automatically reads incoming emails, detects keywords, and sends appropriate responses. Built with n8n and Docker.

## What This Does

When someone sends you an email, this system:

- Monitors your inbox for new emails
- Analyzes the email content for keywords
- Categorizes it into: Pricing, Partnership, Support, or General
- Automatically sends a professional reply based on the category

It's like having an assistant that never sleeps, handling routine email inquiries so you can focus on important stuff.

## What You Need

Before starting, make sure you have:

- **Docker Desktop** installed and running (get it from [docker.com](https://www.docker.com/products/docker-desktop))
- An **email account** (Gmail works best, but Outlook or any IMAP email works too)
- About **10-15 minutes** for the initial setup

## Quick Start

### Step 1: Start Docker

Open Docker Desktop and wait until it's fully running. You'll know it's ready when you see the Docker icon in your menu bar (Mac) or system tray (Windows).

Verify it's running:

```bash
docker ps
```

If this doesn't give an error, you're good to go.

### Step 2: Run the Setup Script

Open your terminal, navigate to this project folder, and run:

```bash
cd /Users/fahad/Desktop/n8n-email-automation
chmod +x scripts/setup.sh
./scripts/setup.sh
```

This script will:

- Check if Docker is installed and running
- Create a `.env` file with default settings
- Generate a secure encryption key
- Create necessary folders

**Important:** After setup, edit the `.env` file and change the default password from `changeme` to something secure.

### Step 3: Start n8n

Start the n8n service:

```bash
docker-compose up -d
```

The `-d` flag runs it in the background. Wait about 30 seconds for it to start up.

### Step 4: Check if It's Working

Run the health check:

```bash
npm run health
```

Or manually:

```bash
node scripts/health-check.js
```

You should see green checkmarks. If everything is good, you'll see:

```
✅ Health endpoint: OK
✅ Web interface: Accessible
✅ All checks passed! n8n is running correctly.
```

### Step 5: Open n8n in Your Browser

Go to: **http://localhost:5678**

You'll see the n8n login screen. Use these credentials:

- **Username:** `admin` (or whatever you set in `.env`)
- **Password:** `changeme` (or whatever you set in `.env`)

**First time?** You might see a welcome screen - just click "Skip" or "Get started".

## Setting Up Your Email

Before creating the workflow, you need to connect your email account to n8n.

### For Gmail Users (Recommended)

1. **Get Gmail API Credentials:**

   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project (or use an existing one)
   - Enable the "Gmail API" (search for it in the API library)
   - Go to "Credentials" → "Create Credentials" → "OAuth client ID"
   - Choose "Web application"
   - Add this redirect URI: `http://localhost:5678/rest/oauth2-credential/callback`
   - Save your Client ID and Client Secret

2. **Add Credential in n8n:**
   - In n8n, click "Credentials" (top right, looks like a key icon)
   - Click "Add Credential"
   - Search for "Gmail OAuth2"
   - Enter your Client ID and Client Secret
   - For Scope, use: `https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send`
   - Click "Connect my account" and authorize in the popup
   - Save it with a name like "My Gmail"

### For Other Email Providers

If you're using Outlook or another email service:

- Use "IMAP Email" credential type
- Enter your email, password, and server settings
- For Gmail IMAP: host is `imap.gmail.com`, port `993`, use SSL

## Creating the Workflow

Now for the fun part - building the automation workflow.

### 1. Create a New Workflow

- Click "Workflows" in the left sidebar
- Click "Add Workflow"
- Name it something like "Email Auto-Reply"

### 2. Add Email Trigger

- Click the "+" button to add a node
- Search for "Gmail Trigger" (or "IMAP Email" if using IMAP)
- Select your email credential
- Set "Trigger On" to "New Email"
- In Options, set Format to "Resolved Data" and turn off "Simple"
- Save the node

This node will watch your inbox and trigger the workflow when a new email arrives.

### 3. Extract Email Data

- Add a "Code" node
- Name it "Extract Email Data"
- Connect it to the email trigger
- Copy and paste this code:

```javascript
const emailData = $input.item.json;

// Get email fields
const subject = emailData.subject || emailData.headers?.subject || "";
const body = emailData.textPlain || emailData.textHtml || emailData.body || "";
const senderName = emailData.from?.name || emailData.from?.email || "";
const senderEmail = emailData.from?.email || emailData.from || "";
const messageId = emailData.messageId || emailData.id || "";

// Clean up HTML and combine text for searching
const plainTextBody = body
  .replace(/<[^>]*>/g, " ")
  .replace(/\s+/g, " ")
  .trim();
const searchText = `${subject} ${plainTextBody}`.toLowerCase();

return {
  json: {
    subject: subject,
    body: body,
    plainTextBody: plainTextBody,
    senderName: senderName,
    senderEmail: senderEmail,
    messageId: messageId,
    searchText: searchText,
    originalData: emailData,
  },
};
```

This extracts all the important info from the email and prepares it for keyword detection.

### 4. Detect Keywords

- Add a "Switch" node
- Name it "Keyword Detector"
- Connect it to the Extract node
- Set Mode to "Rules"

Now add these rules (in order - first match wins):

**Rule 1 - Pricing:**

- Condition: `{{ $json.searchText }}` Contains `pricing` OR `cost` OR `fee`
- Output: `pricing`

**Rule 2 - Partnership:**

- Condition: `{{ $json.searchText }}` Contains `partnership` OR `collaboration`
- Output: `partnership`

**Rule 3 - Support:**

- Condition: `{{ $json.searchText }}` Contains `support` OR `help` OR `issue`
- Output: `support`

**Rule 4 - Default:**

- Condition: Default (fallback)
- Output: `general`

This routes emails to different paths based on what keywords they contain.

### 5. Create Email Templates

You need 4 template nodes, one for each category. Each is a "Code" node that generates the reply email.

**Pricing Template:**

- Add "Code" node, name it "Pricing Template"
- Connect from Switch node's `pricing` output
- Paste this code:

```javascript
const data = $input.item.json;

const recipientName =
  data.senderName || data.senderEmail.split("@")[0] || "Valued Customer";
const originalSubject = data.subject || "Your Inquiry";
const replySubject = originalSubject.startsWith("Re:")
  ? originalSubject
  : `Re: ${originalSubject}`;

const emailBody = `Dear ${recipientName},

Thank you for your interest in our services.

Our pricing structure is flexible and tailored to meet your specific needs. The cost varies depending on:

- Scale of implementation
- Features required
- Support level
- Contract duration

I'd be happy to schedule a brief call to understand your requirements and provide a customized quote. Our solutions typically range from $X to $Y per month.

Would you be available for a 15-minute discussion this week?

Best regards,
[Your Company]
Sales Team`;

return {
  json: {
    to: data.senderEmail,
    subject: replySubject,
    body: emailBody,
    category: "pricing",
    originalSubject: data.subject,
    originalMessageId: data.messageId,
    recipientName: recipientName,
  },
};
```

**Partnership Template:**

- Add "Code" node, name it "Partnership Template"
- Connect from Switch node's `partnership` output
- Paste this code:

```javascript
const data = $input.item.json;

const recipientName =
  data.senderName || data.senderEmail.split("@")[0] || "Valued Partner";
const originalSubject = data.subject || "Partnership Inquiry";
const replySubject = originalSubject.startsWith("Re:")
  ? originalSubject
  : `Re: Partnership Opportunity`;

const emailBody = `Dear ${recipientName},

Thank you for reaching out about potential collaboration opportunities.

We're always interested in exploring strategic partnerships that create mutual value. Our partnerships team carefully reviews each inquiry to ensure alignment with our mission and capabilities.

To help us evaluate this opportunity, could you please share:

- Your company background
- Proposed partnership model
- Expected outcomes
- Timeline considerations

We typically respond to partnership inquiries within 2-3 business days.

Looking forward to learning more about your proposal.

Best regards,
[Your Company]
Partnerships Team`;

return {
  json: {
    to: data.senderEmail,
    subject: replySubject,
    body: emailBody,
    category: "partnership",
    originalSubject: data.subject,
    originalMessageId: data.messageId,
    recipientName: recipientName,
  },
};
```

**Support Template:**

- Add "Code" node, name it "Support Template"
- Connect from Switch node's `support` output
- Paste this code:

```javascript
const data = $input.item.json;

const recipientName =
  data.senderName || data.senderEmail.split("@")[0] || "Valued Customer";
const originalSubject = data.subject || "Support Request";
const replySubject = originalSubject.startsWith("Re:")
  ? originalSubject
  : `Re: Support Request`;

const emailBody = `Dear ${recipientName},

Thank you for contacting our support team.

We've received your inquiry and want to help resolve your issue as quickly as possible.

Here are some resources that might help immediately:

- Help Center: [URL]
- Documentation: [URL]
- Video Tutorials: [URL]
- Community Forum: [URL]

If you need direct assistance, please reply to this email with:

1. Detailed description of the issue
2. Screenshots (if applicable)
3. Your account information
4. Any error messages you received

Our support team typically responds within 4 hours during business hours (Mon-Fri, 9 AM - 6 PM EST).

For urgent issues, please include "URGENT" in your subject line.

Best regards,
[Your Company]
Support Team`;

return {
  json: {
    to: data.senderEmail,
    subject: replySubject,
    body: emailBody,
    category: "support",
    originalSubject: data.subject,
    originalMessageId: data.messageId,
    recipientName: recipientName,
  },
};
```

**General Template:**

- Add "Code" node, name it "General Template"
- Connect from Switch node's `general` output
- Paste this code:

```javascript
const data = $input.item.json;

const recipientName =
  data.senderName || data.senderEmail.split("@")[0] || "Valued Customer";
const originalSubject = data.subject || "Your Inquiry";
const replySubject = originalSubject.startsWith("Re:")
  ? originalSubject
  : `Re: Your Inquiry`;

const emailBody = `Dear ${recipientName},

Thank you for reaching out to us.

We've received your message and our team will review it carefully. A member of our team will respond within 24-48 hours.

In the meantime, you might find these resources helpful:

- Website: [URL]
- FAQ: [URL]
- Blog: [URL]

If your matter is time-sensitive, please reply with "URGENT" in the subject line and we'll prioritize your request.

We appreciate your patience and look forward to assisting you.

Best regards,
[Your Company]
Team`;

return {
  json: {
    to: data.senderEmail,
    subject: replySubject,
    body: emailBody,
    category: "general",
    originalSubject: data.subject,
    originalMessageId: data.messageId,
    recipientName: recipientName,
  },
};
```

**Important:** Replace `[Your Company]` and `[URL]` placeholders with your actual information in all templates.

### 6. Send the Reply

- Add a "Gmail" node (or "SMTP" if using IMAP)
- Name it "Send Reply"
- Connect ALL four template nodes to this one node
- Configure it:
  - Operation: "Send Email"
  - Credential: Your email credential
  - To: `{{ $json.to }}`
  - Subject: `{{ $json.subject }}`
  - Email Format: "Text"
  - Message: `{{ $json.body }}`
- Save

### 7. Activate the Workflow

Click the toggle switch at the top right of the workflow to activate it. When it's green, the workflow is running and monitoring your inbox.

## Testing Your Workflow

### Test Method 1: Manual Test in n8n

1. In your workflow, click "Execute Workflow" button
2. Paste this test data:

```json
{
  "subject": "What are your pricing options?",
  "textPlain": "I'm interested in learning about your pricing and costs.",
  "from": {
    "email": "test@example.com",
    "name": "Test User"
  }
}
```

3. Click "Execute"
4. Watch it flow through: Extract → Keyword Detector → Pricing Template → Send Reply
5. Check that it detected "pricing" correctly

### Test Method 2: Send Real Emails

Send test emails to your monitored inbox:

- **Pricing test:** "What are your pricing options? I need to know the cost."
- **Partnership test:** "I'm interested in a partnership and collaboration."
- **Support test:** "I have an issue and need support. Can you help?"
- **General test:** "Hello, I have a general question."

Then check:

- The "Executions" tab in n8n to see if workflows triggered
- Your Sent folder to see if replies were sent
- That the correct template was used for each category

### Test Utilities

You can also use the test script:

```bash
node scripts/test-workflow.js samples    # See test email samples
node scripts/test-workflow.js keywords  # See keyword test cases
node scripts/test-workflow.js checklist # See setup checklist
```

## Common Issues and Fixes

**n8n not accessible?**

- Make sure Docker is running: `docker ps`
- Check if port 5678 is already in use
- View logs: `docker-compose logs n8n`
- Restart: `docker-compose restart`

**Emails not triggering?**

- Check the workflow is activated (toggle switch is green)
- Verify your email credential is working
- Make sure OAuth scope includes `gmail.readonly` for Gmail
- Check the "Executions" tab for any errors

**Wrong category detected?**

- Review the keyword rules in the Switch node
- Check that rules are in the right priority order
- Test with actual email content to see what's being detected

**Replies not sending?**

- Verify send permission in your credential
- For Gmail, make sure OAuth scope includes `gmail.send`
- Check execution logs for error messages
- Verify the "To" field is populated correctly

## Useful Commands

```bash
# Start n8n
docker-compose up -d
npm start

# Stop n8n
docker-compose down
npm stop

# View logs
docker-compose logs -f
npm run logs

# Health check
npm run health
node scripts/health-check.js

# Restart
docker-compose restart
npm run restart
```

## Exporting Your Workflow

When you're ready to submit or backup your workflow:

1. In n8n, open your workflow
2. Click the "Download" button (top right, looks like a download icon)
3. Save it as `email-workflow.json`

This JSON file contains your entire workflow configuration.

## How It Works (The Simple Version)

1. **Email arrives** → Gmail Trigger detects it
2. **Extract data** → Code node pulls out subject, body, sender info
3. **Find keywords** → Switch node checks for pricing/partnership/support words
4. **Pick template** → Routes to the right template based on keywords
5. **Generate reply** → Template node creates personalized email
6. **Send email** → Gmail node sends the reply automatically

The whole process happens in seconds, and you don't have to do anything.

## Customization Tips

**Add more keywords:**

- Edit the Switch node rules to include more keywords
- You can add variations like "price", "prices", "pricing" for better matching

**Change email templates:**

- Edit the Code nodes for each template
- Customize the message, add your company name, update URLs
- Make it sound like your brand voice

**Add new categories:**

- Add a new rule in the Switch node
- Create a new template Code node
- Connect it to the Send Reply node

**Use AI instead of keywords:**

- Replace the Switch node with an HTTP Request node
- Call OpenAI or Claude API to classify emails intelligently
- See the example in `workflows/workflow-code-examples.js` for how to do this

## Project Structure

```
n8n-email-automation/
├── docker-compose.yml          # Docker configuration
├── .env.example                # Environment template (copy to .env)
├── package.json                # NPM scripts
├── README.md                   # This file
├── scripts/
│   ├── setup.sh               # Setup script
│   ├── health-check.js        # Health monitoring
│   └── test-workflow.js       # Testing utilities
└── workflows/
    └── workflow-code-examples.js  # Code for n8n nodes
```

## Security Notes

- Change the default password in `.env` file
- Generate a secure encryption key (setup script does this automatically)
- Don't commit `.env` file to git (it's already in `.gitignore`)
- For production, use HTTPS and proper domain configuration

## What's Next?

Once everything is working:

1. Customize the email templates with your company info
2. Test with real emails to make sure it works correctly
3. Add more keywords or categories as needed
4. Export your workflow JSON for backup
5. Consider adding error handling (optional but recommended)

## Getting Help

If something's not working:

1. Check the n8n execution logs (Executions tab)
2. View Docker logs: `docker-compose logs n8n`
3. Run health check: `npm run health`
4. Verify your email credential is working
5. Make sure the workflow is activated

## License

MIT License - feel free to use this however you want.

---

That's it! You now have an automated email response system. It might seem like a lot of steps at first, but once it's set up, it runs automatically. Just remember to activate the workflow and keep Docker running.

Good luck! 🚀
