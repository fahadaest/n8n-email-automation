#!/usr/bin/env node

// Health check script for n8n service
// Usage: node scripts/health-check.js

const http = require('http');
const https = require('https');

// Configuration from environment or defaults
const N8N_HOST = process.env.N8N_HOST || 'localhost';
const N8N_PORT = process.env.N8N_PORT || 5678;
const N8N_PROTOCOL = process.env.N8N_PROTOCOL || 'http';
const TIMEOUT = 5000; // 5 seconds timeout

// Terminal colors for output
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
};

// Print colored message to console
function print(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

// Check n8n health endpoint
function checkHealth() {
    return new Promise((resolve, reject) => {
        const url = `${N8N_PROTOCOL}://${N8N_HOST}:${N8N_PORT}/healthz`;
        const client = N8N_PROTOCOL === 'https' ? https : http;

        print(`\n🔍 Checking n8n health at: ${url}`, 'cyan');

        const request = client.get(url, (response) => {
            let data = '';

            response.on('data', (chunk) => {
                data += chunk;
            });

            response.on('end', () => {
                if (response.statusCode === 200) {
                    resolve({
                        status: 'healthy',
                        statusCode: response.statusCode,
                        data: data,
                    });
                } else {
                    resolve({
                        status: 'unhealthy',
                        statusCode: response.statusCode,
                        data: data,
                    });
                }
            });
        });

        request.on('error', (error) => {
            reject({
                status: 'error',
                error: error.message,
            });
        });

        request.setTimeout(TIMEOUT, () => {
            request.destroy();
            reject({
                status: 'timeout',
                error: `Request timed out after ${TIMEOUT}ms`,
            });
        });
    });
}

// Check if n8n web interface is accessible
function checkWebInterface() {
    return new Promise((resolve, reject) => {
        const url = `${N8N_PROTOCOL}://${N8N_HOST}:${N8N_PORT}/`;
        const client = N8N_PROTOCOL === 'https' ? https : http;

        print(`🔍 Checking n8n web interface at: ${url}`, 'cyan');

        const request = client.get(url, (response) => {
            resolve({
                status: 'accessible',
                statusCode: response.statusCode,
            });
        });

        request.on('error', (error) => {
            reject({
                status: 'error',
                error: error.message,
            });
        });

        request.setTimeout(TIMEOUT, () => {
            request.destroy();
            reject({
                status: 'timeout',
                error: `Request timed out after ${TIMEOUT}ms`,
            });
        });
    });
}

// Main health check function
async function main() {
    print('\n========================================', 'blue');
    print('n8n Email Automation - Health Check', 'blue');
    print('========================================\n', 'blue');

    const results = {
        health: null,
        webInterface: null,
    };

    // Check health endpoint
    try {
        results.health = await checkHealth();
        if (results.health.status === 'healthy') {
            print('✅ Health endpoint: OK', 'green');
        } else {
            print(`⚠️  Health endpoint: ${results.health.status} (Status: ${results.health.statusCode})`, 'yellow');
        }
    } catch (error) {
        results.health = error;
        print(`❌ Health endpoint: ${error.status} - ${error.error}`, 'red');
    }

    // Check web interface
    try {
        results.webInterface = await checkWebInterface();
        if (results.webInterface.status === 'accessible') {
            print('✅ Web interface: Accessible', 'green');
        } else {
            print(`⚠️  Web interface: ${results.webInterface.status}`, 'yellow');
        }
    } catch (error) {
        results.webInterface = error;
        print(`❌ Web interface: ${error.status} - ${error.error}`, 'red');
    }

    // Summary
    print('\n========================================', 'blue');
    const allHealthy = 
        results.health?.status === 'healthy' && 
        results.webInterface?.status === 'accessible';

    if (allHealthy) {
        print('✅ All checks passed! n8n is running correctly.', 'green');
        print(`\n🌐 Access n8n at: ${N8N_PROTOCOL}://${N8N_HOST}:${N8N_PORT}`, 'cyan');
        process.exit(0);
    } else {
        print('❌ Some checks failed. Please review the errors above.', 'red');
        print('\n💡 Troubleshooting:', 'yellow');
        print('   1. Ensure Docker is running: docker ps', 'yellow');
        print('   2. Check if n8n container is running: docker-compose ps', 'yellow');
        print('   3. View logs: docker-compose logs n8n', 'yellow');
        print('   4. Restart: docker-compose restart', 'yellow');
        process.exit(1);
    }
}

// Run health check
main().catch((error) => {
    print(`\n❌ Unexpected error: ${error.message}`, 'red');
    process.exit(1);
});
