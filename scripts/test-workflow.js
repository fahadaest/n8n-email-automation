#!/usr/bin/env node

// Test utilities for email automation workflow
// Usage: node scripts/test-workflow.js [command]

const http = require('http');
const https = require('https');

// Configuration
const N8N_HOST = process.env.N8N_HOST || 'localhost';
const N8N_PORT = process.env.N8N_PORT || 5678;
const N8N_PROTOCOL = process.env.N8N_PROTOCOL || 'http';

// Terminal colors
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m',
};

// Print colored message
function print(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

// Test email samples for different categories
const testEmails = {
    pricing: {
        subject: 'What are your pricing options?',
        textPlain: 'I\'m interested in learning about your pricing and costs. Can you provide information about fees?',
        from: {
            email: 'test.pricing@example.com',
            name: 'Pricing Inquiry User'
        }
    },
    partnership: {
        subject: 'Partnership Opportunity',
        textPlain: 'We would like to discuss a potential partnership and collaboration with your company.',
        from: {
            email: 'test.partnership@example.com',
            name: 'Partnership Inquiry User'
        }
    },
    support: {
        subject: 'I need help',
        textPlain: 'I\'m experiencing an issue and need support. Can you help me resolve this problem?',
        from: {
            email: 'test.support@example.com',
            name: 'Support Request User'
        }
    },
    general: {
        subject: 'General Question',
        textPlain: 'Hello, I have a general question about your services. Can you provide more information?',
        from: {
            email: 'test.general@example.com',
            name: 'General Inquiry User'
        }
    }
};

// Display test email samples
function displayTestSamples() {
    print('\n========================================', 'blue');
    print('Test Email Samples', 'blue');
    print('========================================\n', 'blue');

    Object.entries(testEmails).forEach(([category, email]) => {
        print(`\n📧 ${category.toUpperCase()} Category:`, 'cyan');
        print(`   Subject: ${email.subject}`, 'yellow');
        print(`   From: ${email.from.name} <${email.from.email}>`, 'yellow');
        print(`   Body: ${email.textPlain.substring(0, 60)}...`, 'yellow');
    });

    print('\n💡 Use these samples to test your workflow in n8n:', 'green');
    print('   1. Go to n8n workflow', 'yellow');
    print('   2. Click "Execute Workflow"', 'yellow');
    print('   3. Paste the JSON data above', 'yellow');
    print('   4. Verify correct category is detected\n', 'yellow');
}

// Generate keyword detection test cases
function generateKeywordTests() {
    print('\n========================================', 'blue');
    print('Keyword Detection Test Cases', 'blue');
    print('========================================\n', 'blue');

    const testCases = [
        {
            category: 'pricing',
            keywords: ['pricing', 'cost', 'fee'],
            testPhrases: [
                'What is your pricing?',
                'How much does it cost?',
                'What are the fees?',
                'Pricing information please',
                'I need cost details'
            ]
        },
        {
            category: 'partnership',
            keywords: ['partnership', 'collaboration'],
            testPhrases: [
                'Interested in partnership',
                'Let\'s collaborate',
                'Partnership opportunity',
                'We want to collaborate with you'
            ]
        },
        {
            category: 'support',
            keywords: ['support', 'help', 'issue'],
            testPhrases: [
                'I need support',
                'Can you help me?',
                'I have an issue',
                'Need help with this',
                'Support request'
            ]
        },
        {
            category: 'general',
            keywords: ['(no keywords)'],
            testPhrases: [
                'Hello, how are you?',
                'General inquiry',
                'Just checking in',
                'Thank you for your service'
            ]
        }
    ];

    testCases.forEach(({ category, keywords, testPhrases }) => {
        print(`\n📋 ${category.toUpperCase()} Category:`, 'cyan');
        print(`   Keywords: ${keywords.join(', ')}`, 'yellow');
        print(`   Test Phrases:`, 'yellow');
        testPhrases.forEach(phrase => {
            print(`     - "${phrase}"`, 'green');
        });
    });

    print('\n💡 Expected Behavior:', 'green');
    print('   - Each phrase should route to its category', 'yellow');
    print('   - Case-insensitive matching (Pricing = pricing)', 'yellow');
    print('   - Multiple keywords in one email match first category', 'yellow');
}

// Display workflow setup checklist
function displayChecklist() {
    print('\n========================================', 'blue');
    print('Workflow Setup Checklist', 'blue');
    print('========================================\n', 'blue');

    const checklist = [
        { item: 'n8n running in Docker', command: 'docker ps' },
        { item: 'Email credential configured', note: 'Check n8n Credentials' },
        { item: 'Email trigger node added', note: 'Gmail Trigger or IMAP Email' },
        { item: 'Data extraction node working', note: 'Code node extracts email data' },
        { item: 'Keyword detection configured', note: 'Switch node with rules' },
        { item: 'Templates created for all categories', note: '4 template nodes' },
        { item: 'Email send node configured', note: 'Gmail or SMTP node' },
        { item: 'Error handling added', note: 'Error Trigger node (optional)' },
        { item: 'Workflow activated', note: 'Toggle switch in n8n' },
        { item: 'Test emails sent and verified', note: 'Check executions' }
    ];

    checklist.forEach(({ item, command, note }, index) => {
        const number = `${index + 1}.`.padEnd(3);
        print(`${number} [ ] ${item}`, 'yellow');
        if (command) {
            print(`     → Test: ${command}`, 'cyan');
        }
        if (note) {
            print(`     → ${note}`, 'cyan');
        }
    });

    print('\n💡 Mark items as you complete them!', 'green');
}

// Display help information
function displayHelp() {
    print('\n========================================', 'blue');
    print('n8n Email Automation - Test Utilities', 'blue');
    print('========================================\n', 'blue');

    print('Usage: node scripts/test-workflow.js [command]\n', 'yellow');

    print('Commands:', 'cyan');
    print('  samples     Display test email samples', 'green');
    print('  keywords    Display keyword test cases', 'green');
    print('  checklist   Display workflow setup checklist', 'green');
    print('  help        Show this help message', 'green');
    print('  (no args)   Show all information\n', 'green');

    print('Examples:', 'cyan');
    print('  node scripts/test-workflow.js samples', 'yellow');
    print('  node scripts/test-workflow.js keywords', 'yellow');
    print('  node scripts/test-workflow.js checklist', 'yellow');
}

// Main function
function main() {
    const command = process.argv[2];

    switch (command) {
        case 'samples':
            displayTestSamples();
            break;
        case 'keywords':
            generateKeywordTests();
            break;
        case 'checklist':
            displayChecklist();
            break;
        case 'help':
        case '--help':
        case '-h':
            displayHelp();
            break;
        case undefined:
            // Show all information
            displayHelp();
            print('\n');
            displayTestSamples();
            generateKeywordTests();
            displayChecklist();
            break;
        default:
            print(`\n❌ Unknown command: ${command}`, 'red');
            displayHelp();
            process.exit(1);
    }
}

// Run main function
main();
