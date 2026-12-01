const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'NutriScan Express Gateway' });
});

app.listen(PORT, () => {
  console.log(`ExpressJS gateway running on port ${PORT}`);
});
