const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-jwt-key-change-in-production-minimum-64-chars';

const payload = {
  userId: '65c8f8b8c5e9b9b9b9b9b9b9', // arbitrary valid objectId string
  email: 'sagar.gullipilli@envisioned.consulting',
  role: 'ADMIN',
  name: 'Sagar Gullipilli'
};

const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
console.log('Generated JWT Token:', token);

// Make the HTTP request to localhost:3000/api/dashboard
const url = 'http://localhost:3000/api/dashboard';
console.log(`Requesting ${url}...`);

fetch(url, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
.then(res => {
  console.log('Response Status:', res.status);
  return res.json();
})
.then(data => {
  console.log('Response Data:', JSON.stringify(data, null, 2));
})
.catch(err => {
  console.error('Fetch Error:', err);
});
