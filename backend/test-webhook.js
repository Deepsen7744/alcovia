// Test script to verify n8n webhook is working
require('dotenv').config();
const axios = require('axios');

const webhookUrl = process.env.N8N_WEBHOOK_URL;

console.log('='.repeat(50));
console.log('n8n Webhook Test');
console.log('='.repeat(50));

if (!webhookUrl) {
  console.error('❌ ERROR: N8N_WEBHOOK_URL is not set in .env file!');
  console.log('\nPlease add this to your backend/.env file:');
  console.log('N8N_WEBHOOK_URL=https://your-instance.n8n.io/webhook/intervention');
  process.exit(1);
}

if (webhookUrl === 'https://your-n8n-instance.com/webhook/intervention') {
  console.error('❌ ERROR: N8N_WEBHOOK_URL is still set to the default placeholder!');
  console.log('\nPlease update it in your backend/.env file with your actual n8n webhook URL.');
  process.exit(1);
}

console.log('✓ Webhook URL found:', webhookUrl);
console.log('\nSending test data...\n');

const testData = {
  student_id: 'test_student_' + Date.now(),
  quiz_score: 4,
  focus_minutes: 30,
  status: 'Needs Intervention',
  timestamp: new Date().toISOString()
};

console.log('Test Data:', JSON.stringify(testData, null, 2));
console.log('\nSending POST request...\n');

axios.post(webhookUrl, testData, {
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})
.then(response => {
  console.log('✅ SUCCESS! Webhook sent successfully!');
  console.log('Response Status:', response.status);
  console.log('Response Data:', response.data);
  console.log('\n✓ Check your n8n workflow executions to verify it was received.');
  process.exit(0);
})
.catch(error => {
  console.error('❌ FAILED! Webhook could not be sent.');
  console.error('\nError Details:');
  console.error('  Message:', error.message);
  
  if (error.response) {
    console.error('  Status Code:', error.response.status);
    console.error('  Response Data:', error.response.data);
    console.error('\nPossible issues:');
    console.error('  - n8n workflow is not active');
    console.error('  - Webhook URL is incorrect');
    console.error('  - n8n instance is not accessible');
  } else if (error.request) {
    console.error('  No response received from server');
    console.error('\nPossible issues:');
    console.error('  - n8n instance is not accessible');
    console.error('  - Network/firewall blocking the request');
    console.error('  - Webhook URL is incorrect');
    console.error('\nTry accessing the webhook URL in your browser to verify it exists.');
  } else {
    console.error('  Request setup error:', error.message);
  }
  
  console.error('\nTroubleshooting:');
  console.error('1. Verify webhook URL is correct in n8n');
  console.error('2. Make sure n8n workflow is ACTIVE');
  console.error('3. Check if you can access n8n from your network');
  console.error('4. See N8N_TROUBLESHOOTING.md for more help');
  
  process.exit(1);
});

