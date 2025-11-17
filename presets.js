const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 全てのルートで認証が必要
router.use(authenticateToken);

// プリセット一覧取得
router.get('/', (req, res) => {
  const userId = req.user.id;

  db.all(
    'SELECT * FROM presets WHERE user_id = ? ORDER BY created_at ASC',
    [userId],
    (err, presets) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'データ取得に失敗しました' 
        });
      }

      res.json({ 
        success: true, 
        presets: presets 
      });
    }
  );
});

// プリセット作成
router.post('/', (req, res) => {
  const userId = req.user.id;
  const { preset_name } = req.body;

  if (!preset_name) {
    return res.status(400).json({ 
      success: false, 
      message: 'プリセット名を入力してください' 
    });
  }

  db.run(
    'INSERT INTO presets (user_id, preset_name, is_active) VALUES (?, ?, ?)',
    [userId, preset_name, 0],
    function(err) {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'プリセットの作成に失敗しました' 
        });
      }

      res.status(201).json({ 
        success: true, 
        preset_id: this.lastID,
        message: 'プリセットを作成しました'
      });
    }
  );
});

// アクティブなプリセットを変更
router.put('/:id/activate', (req, res) => {
  const userId = req.user.id;
  const presetId = req.params.id;

  db.serialize(() => {
    // 全てのプリセットを非アクティブに
    db.run('UPDATE presets SET is_active = 0 WHERE user_id = ?', [userId]);

    // 指定したプリセットをアクティブに
    db.run(
      'UPDATE presets SET is_active = 1 WHERE id = ? AND user_id = ?',
      [presetId, userId],
      function(err) {
        if (err) {
          return res.status(500).json({ 
            success: false, 
            message: 'プリセットの変更に失敗しました' 
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({ 
            success: false, 
            message: 'プリセットが見つかりません' 
          });
        }

        res.json({ 
          success: true, 
          message: 'プリセットを変更しました' 
        });
      }
    );
  });
});

// プリセット削除
router.delete('/:id', (req, res) => {
  const userId = req.user.id;
  const presetId = req.params.id;

  db.serialize(() => {
    // プリセットに紐づく予定も削除
    db.run('DELETE FROM schedules WHERE preset_id = ? AND user_id = ?', [presetId, userId]);

    // プリセット削除
    db.run(
      'DELETE FROM presets WHERE id = ? AND user_id = ?',
      [presetId, userId],
      function(err) {
        if (err) {
          return res.status(500).json({ 
            success: false, 
            message: 'プリセットの削除に失敗しました' 
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({ 
            success: false, 
            message: 'プリセットが見つかりません' 
          });
        }

        res.json({ 
          success: true, 
          message: 'プリセットを削除しました' 
        });
      }
    );
  });
});

module.exports = router;