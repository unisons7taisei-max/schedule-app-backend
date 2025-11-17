const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { initDatabase } = require('./database');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authRoutes = require('./routes/auth');
const scheduleRoutes = require('./routes/schedules');
const groupRoutes = require('./routes/groups');
const presetRoutes = require('./routes/presets');

app.use('/api/auth', authRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/presets', presetRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'サーバーは正常に動作しています' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'サーバーエラーが発生しました' 
  });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 サーバーが起動しました: http://localhost:${PORT}`);
      console.log(`📊 API: http://localhost:${PORT}/api`);
    });
  })
  .catch(err => {
    console.error('データベース初期化エラー:', err);
    process.exit(1);
  });