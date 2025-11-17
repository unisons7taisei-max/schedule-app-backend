const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 全てのルートで認証が必要
router.use(authenticateToken);

// 予定一覧取得
router.get('/', (req, res) => {
  const userId = req.user.id;
  const presetId = req.query.preset_id;

  if (!presetId) {
    return res.status(400).json({ 
      success: false, 
      message: 'プリセットIDが必要です' 
    });
  }

  db.all(
    'SELECT * FROM schedules WHERE user_id = ? AND preset_id = ?',
    [userId, presetId],
    (err, schedules) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'データ取得に失敗しました' 
        });
      }

      res.json({ 
        success: true, 
        schedules: schedules 
      });
    }
  );
});

// 予定作成
router.post('/', (req, res) => {
  const userId = req.user.id;
  const { preset_id, day_index, period_index, subject, memo } = req.body;

  if (preset_id === undefined || day_index === undefined || 
      period_index === undefined || !subject) {
    return res.status(400).json({ 
      success: false, 
      message: '必要な項目が不足しています' 
    });
  }

  // 既存の予定を削除してから追加（重複防止）
  db.run(
    'DELETE FROM schedules WHERE user_id = ? AND preset_id = ? AND day_index = ? AND period_index = ?',
    [userId, preset_id, day_index, period_index],
    (err) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: '予定の更新に失敗しました' 
        });
      }

      // 新しい予定を追加
      db.run(
        'INSERT INTO schedules (user_id, preset_id, day_index, period_index, subject, memo) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, preset_id, day_index, period_index, subject, memo || ''],
        function(err) {
          if (err) {
            return res.status(500).json({ 
              success: false, 
              message: '予定の作成に失敗しました' 
            });
          }

          res.status(201).json({ 
            success: true, 
            schedule_id: this.lastID 
          });
        }
      );
    }
  );
});

// 予定更新
router.put('/:id', (req, res) => {
  const userId = req.user.id;
  const scheduleId = req.params.id;
  const { subject, memo } = req.body;

  if (!subject) {
    return res.status(400).json({ 
      success: false, 
      message: '科目名は必須です' 
    });
  }

  db.run(
    'UPDATE schedules SET subject = ?, memo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
    [subject, memo || '', scheduleId, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: '予定の更新に失敗しました' 
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '予定が見つかりません' 
        });
      }

      res.json({ 
        success: true, 
        message: '予定を更新しました' 
      });
    }
  );
});

// 予定削除
router.delete('/:id', (req, res) => {
  const userId = req.user.id;
  const scheduleId = req.params.id;

  db.run(
    'DELETE FROM schedules WHERE id = ? AND user_id = ?',
    [scheduleId, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: '予定の削除に失敗しました' 
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '予定が見つかりません' 
        });
      }

      res.json({ 
        success: true, 
        message: '予定を削除しました' 
      });
    }
  );
});

module.exports = router;