const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 全てのルートで認証が必要
router.use(authenticateToken);

// ランダムなグループコード生成
function generateGroupCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// グループ作成
router.post('/', (req, res) => {
  const userId = req.user.id;
  const { group_name, member_limit } = req.body;

  if (!group_name) {
    return res.status(400).json({ 
      success: false, 
      message: 'グループ名を入力してください' 
    });
  }

  const groupCode = generateGroupCode();
  const limit = member_limit || 10;

  db.run(
    'INSERT INTO groups (group_name, group_code, member_limit, created_by) VALUES (?, ?, ?, ?)',
    [group_name, groupCode, limit, userId],
    function(err) {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'グループの作成に失敗しました' 
        });
      }

      const groupId = this.lastID;

      // 作成者をメンバーに追加
      db.run(
        'INSERT INTO group_members (group_id, user_id) VALUES (?, ?)',
        [groupId, userId],
        (err) => {
          if (err) {
            return res.status(500).json({ 
              success: false, 
              message: 'メンバーの追加に失敗しました' 
            });
          }

          res.status(201).json({ 
            success: true, 
            group_id: groupId,
            group_code: groupCode,
            message: 'グループを作成しました'
          });
        }
      );
    }
  );
});

// グループ参加
router.post('/join', (req, res) => {
  const userId = req.user.id;
  const { group_code } = req.body;

  if (!group_code) {
    return res.status(400).json({ 
      success: false, 
      message: 'グループコードを入力してください' 
    });
  }

  // グループ検索
  db.get(
    'SELECT * FROM groups WHERE group_code = ?',
    [group_code],
    (err, group) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'サーバーエラー' 
        });
      }

      if (!group) {
        return res.status(404).json({ 
          success: false, 
          message: 'グループが見つかりません' 
        });
      }

      // 現在のメンバー数をチェック
      db.get(
        'SELECT COUNT(*) as count FROM group_members WHERE group_id = ?',
        [group.id],
        (err, result) => {
          if (err) {
            return res.status(500).json({ 
              success: false, 
              message: 'サーバーエラー' 
            });
          }

          if (result.count >= group.member_limit) {
            return res.status(400).json({ 
              success: false, 
              message: 'グループが満員です' 
            });
          }

          // メンバーに追加
          db.run(
            'INSERT INTO group_members (group_id, user_id) VALUES (?, ?)',
            [group.id, userId],
            function(err) {
              if (err) {
                if (err.message.includes('UNIQUE')) {
                  return res.status(400).json({ 
                    success: false, 
                    message: '既にこのグループに参加しています' 
                  });
                }
                return res.status(500).json({ 
                  success: false, 
                  message: 'グループへの参加に失敗しました' 
                });
              }

              res.json({ 
                success: true, 
                group_id: group.id,
                message: 'グループに参加しました'
              });
            }
          );
        }
      );
    }
  );
});

// 参加しているグループ一覧
router.get('/my-groups', (req, res) => {
  const userId = req.user.id;

  db.all(
    `SELECT g.* FROM groups g
     INNER JOIN group_members gm ON g.id = gm.group_id
     WHERE gm.user_id = ?`,
    [userId],
    (err, groups) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'データ取得に失敗しました' 
        });
      }

      res.json({ 
        success: true, 
        groups: groups 
      });
    }
  );
});

// グループメンバーの予定取得
router.get('/:id/schedules', (req, res) => {
  const groupId = req.params.id;
  const presetId = req.query.preset_id || 1;

  // グループメンバーの予定を全て取得
  db.all(
    `SELECT 
       u.id as user_id,
       u.display_name,
       u.color,
       s.day_index,
       s.period_index,
       s.subject,
       s.memo
     FROM group_members gm
     INNER JOIN users u ON gm.user_id = u.id
     LEFT JOIN schedules s ON u.id = s.user_id AND s.preset_id = ?
     WHERE gm.group_id = ?`,
    [presetId, groupId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'データ取得に失敗しました' 
        });
      }

      // メンバーごとに整理
      const members = {};
      results.forEach(row => {
        if (!members[row.user_id]) {
          members[row.user_id] = {
            user_id: row.user_id,
            display_name: row.display_name,
            color: row.color,
            schedules: []
          };
        }

        if (row.subject) {
          members[row.user_id].schedules.push({
            day_index: row.day_index,
            period_index: row.period_index,
            subject: row.subject,
            memo: row.memo
          });
        }
      });

      res.json({ 
        success: true, 
        members: Object.values(members)
      });
    }
  );
});

module.exports = router;